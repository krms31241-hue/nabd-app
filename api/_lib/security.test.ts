import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { afterEach, describe, it } from 'node:test';
import { applyCorsHeaders, isOriginAllowed } from './cors';
import { handleCheckout } from './handlers';
import { ADMIN_EMAIL, isAdminUser, type ApiRequest, type ApiResponse } from './http';
import { resetLedgerStoreForTests } from './ledgerStore';

function createMockReq(options: {
  method?: string;
  url?: string;
  headers?: Record<string, string>;
  body?: unknown;
}): ApiRequest {
  const req = Readable.from([]) as unknown as ApiRequest;
  req.method = options.method ?? 'GET';
  req.url = options.url ?? '/';
  req.headers = options.headers ?? {};
  req.body = options.body;
  return req;
}

function createMockRes() {
  const headers = new Map<string, string>();
  let statusCode = 200;
  let body: unknown = null;

  const res = {
    get statusCode() {
      return statusCode;
    },
    set statusCode(code: number) {
      statusCode = code;
    },
    setHeader(name: string, val: string) {
      headers.set(name.toLowerCase(), val);
    },
    getHeader(name: string) {
      return headers.get(name.toLowerCase());
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(payload: unknown) {
      body = payload;
    },
    end(raw?: string) {
      if (raw) {
        try {
          body = JSON.parse(raw);
        } catch {
          body = raw;
        }
      }
    },
  } as unknown as ApiResponse;

  return {
    res,
    getStatus: () => statusCode,
    getHeader: (name: string) => headers.get(name.toLowerCase()),
    getBody: () => body as Record<string, unknown>,
  };
}

const originalEnv = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in originalEnv)) delete process.env[key];
  }
  Object.assign(process.env, originalEnv);
  resetLedgerStoreForTests();
});

describe('CORS origin allowlist hardening', () => {
  it('rejects arbitrary .vercel.app and .run.app origins and malformed schemes', () => {
    const allowed = ['http://localhost:3000', 'http://127.0.0.1:3000'];
    assert.equal(isOriginAllowed('https://evil.vercel.app', allowed, 'nabd.vercel.app'), false);
    assert.equal(isOriginAllowed('https://evil.run.app', allowed, 'nabd.run.app'), false);
    assert.equal(isOriginAllowed('https://evil.example', allowed, 'my-nabd-host.example'), false);
    assert.equal(isOriginAllowed('javascript:alert(1)', allowed, 'my-nabd-host.example'), false);
    assert.equal(isOriginAllowed('not-a-valid-origin', allowed, 'my-nabd-host.example'), false);
  });

  it('allows explicit allowlist entries, missing Origin, and exact same-host matches', () => {
    const allowed = ['http://localhost:3000'];
    assert.equal(isOriginAllowed(undefined, allowed), true);
    assert.equal(isOriginAllowed('http://localhost:3000', allowed), true);
    assert.equal(
      isOriginAllowed('https://my-nabd-host.example', allowed, 'my-nabd-host.example'),
      true
    );
    assert.equal(
      isOriginAllowed(
        'https://my-nabd-host.example',
        allowed,
        'my-nabd-host.example, proxy.internal'
      ),
      true
    );
  });

  it('omits Access-Control-Allow-Origin for spoofed origins and sets it for exact host match', () => {
    const blocked = createMockRes();
    const shouldContinue = applyCorsHeaders(
      createMockReq({
        method: 'GET',
        headers: {
          origin: 'https://evil.vercel.app',
          host: 'nabd-prod.vercel.app',
        },
      }),
      blocked.res
    );
    assert.equal(shouldContinue, true);
    assert.equal(blocked.getHeader('access-control-allow-origin'), undefined);
    assert.equal(blocked.getHeader('x-content-type-options'), 'nosniff');

    const sameHost = createMockRes();
    const preflightContinue = applyCorsHeaders(
      createMockReq({
        method: 'OPTIONS',
        headers: {
          origin: 'https://nabd-prod.vercel.app',
          'x-forwarded-host': 'nabd-prod.vercel.app',
        },
      }),
      sameHost.res
    );
    assert.equal(preflightContinue, false);
    assert.equal(sameHost.getStatus(), 204);
    assert.equal(sameHost.getHeader('access-control-allow-origin'), 'https://nabd-prod.vercel.app');
  });
});

describe('Admin verified-email gate', () => {
  it('requires emailVerified === true for admin authorization', () => {
    assert.equal(isAdminUser(null), false);
    assert.equal(isAdminUser({ uid: 'u1' }), false);
    assert.equal(isAdminUser({ uid: 'u1', email: ADMIN_EMAIL }), false);
    assert.equal(isAdminUser({ uid: 'u1', email: ADMIN_EMAIL, emailVerified: false }), false);
    assert.equal(
      isAdminUser({ uid: 'u2', email: 'other@example.com', emailVerified: true }),
      false
    );
    assert.equal(
      isAdminUser({ uid: 'u1', email: ` ${ADMIN_EMAIL.toUpperCase()} `, emailVerified: true }),
      true
    );
  });
});

describe('Checkout duplicate receipt protection', () => {
  it('rejects duplicate Etisalat Cash transfer receipts case-insensitively with HTTP 409', async () => {
    process.env.VERCEL = '1';
    process.env.PAYMENTS_MODE = 'demo';
    delete process.env.SUPABASE_URL;
    delete process.env.UPSTASH_REDIS_REST_URL;
    resetLedgerStoreForTests();

    const first = createMockRes();
    await handleCheckout(
      createMockReq({
        method: 'POST',
        body: {
          packageId: 'pkg_10egp',
          method: 'etisalat_cash',
          accountOrCard: '01112345678',
          transferReceipt: 'nabd-rcpt-001',
        },
      }),
      first.res
    );
    assert.equal(first.getStatus(), 200);
    assert.equal(first.getBody().status, 'pending_review');

    const duplicate = createMockRes();
    await handleCheckout(
      createMockReq({
        method: 'POST',
        body: {
          packageId: 'pkg_10egp',
          method: 'etisalat_cash',
          accountOrCard: '01112345678',
          transferReceipt: '  NABD-RCPT-001  ',
        },
      }),
      duplicate.res
    );
    assert.equal(duplicate.getStatus(), 409);
    assert.match(String(duplicate.getBody().error ?? ''), /مسجل مسبقاً/);
  });
});
