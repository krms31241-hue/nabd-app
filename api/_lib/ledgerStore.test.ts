import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { afterEach, describe, it } from 'node:test';
import {
  handleCheckout,
  handleCreatePayout,
  handleHealth,
  handleMediaUpload,
  handlePaymobWebhook,
} from './handlers';
import type { ApiRequest, ApiResponse } from './http';
import {
  createSnapshotLedgerStore,
  resetLedgerStoreForTests,
  resolveLedgerStoreMode,
} from './ledgerStore';

function createMockReq(options: {
  method?: string;
  url?: string;
  headers?: Record<string, string>;
  query?: Record<string, string>;
  body?: unknown;
  rawBody?: Buffer;
}): ApiRequest {
  const stream = Readable.from(options.rawBody ? [options.rawBody] : []);
  const req = stream as unknown as ApiRequest;
  req.method = options.method ?? 'GET';
  req.url = options.url ?? '/';
  req.headers = options.headers ?? {};
  req.query = options.query ?? {};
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

describe('resolveLedgerStoreMode', () => {
  it('uses local_file in local development when no cloud DB is configured', () => {
    assert.equal(resolveLedgerStoreMode({ PAYMENTS_MODE: 'demo' }), 'local_file');
  });

  it('uses memory_demo on Vercel in demo mode without local disk writes', () => {
    assert.equal(
      resolveLedgerStoreMode({ VERCEL: '1', PAYMENTS_MODE: 'demo' }),
      'memory_demo'
    );
  });

  it('fails closed (unconfigured) on Vercel in live mode without cloud DB', () => {
    assert.equal(
      resolveLedgerStoreMode({ VERCEL: '1', PAYMENTS_MODE: 'live' }),
      'unconfigured'
    );
    assert.equal(
      resolveLedgerStoreMode({
        VERCEL: '1',
        PAYMENTS_MODE: 'live',
        LEDGER_STORE: 'local_file',
      }),
      'unconfigured'
    );
  });

  it('selects supabase or upstash_redis when credentials are present', () => {
    assert.equal(
      resolveLedgerStoreMode({
        VERCEL: '1',
        PAYMENTS_MODE: 'live',
        SUPABASE_URL: 'https://example.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 'srv-key',
      }),
      'supabase'
    );
    assert.equal(
      resolveLedgerStoreMode({
        VERCEL: '1',
        PAYMENTS_MODE: 'live',
        UPSTASH_REDIS_REST_URL: 'https://redis.example.com',
        UPSTASH_REDIS_REST_TOKEN: 'redis-token',
      }),
      'upstash_redis'
    );
  });
});

describe('createSnapshotLedgerStore', () => {
  it('persists local_file snapshot safely, blocks duplicate idempotency keys, and verifies live balance', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nabd-ledger-test-'));
    const ledgerFile = path.join(tmpDir, 'payments-ledger.json');
    try {
      const store = createSnapshotLedgerStore({ mode: 'local_file', filePath: ledgerFile });

      // Credit viewer coins via manual Etisalat Cash approval
      await store.saveManualTopUpOrder({
        referenceCode: 'NBD-EC-1111',
        method: 'etisalat_cash',
        amountCoins: 100,
        amountEgp: 50,
        maskedTarget: '011****1234',
        receiptRef: 'TRX-9988',
        ownerUid: 'user-1',
        status: 'pending_review',
        createdAtIso: new Date().toISOString(),
      });
      const rev = await store.reviewManualTopUpOrder('NBD-EC-1111', 'approved', 'admin@example.com');
      assert.equal(rev.ok, true);
      if (rev.ok) assert.equal(rev.wallet?.viewerCoins, 100);

      // Live balance check rejects payout when creatorAvailableCoins is missing/insufficient
      const rejected = await store.reservePayout({
        referenceCode: 'NBD-PAY-NOFUNDS',
        method: 'etisalat_cash',
        amountCoins: 50,
        maskedTarget: '011****1234',
        idempotencyKey: 'idem-001',
        ownerUid: 'user-1',
        actor: 'user-1',
        enforceServerBalance: true,
      });
      assert.equal(rejected.ok, false);
      if (!rejected.ok) assert.equal(rejected.status, 400);

      // Demo payout succeeds and blocks idempotency replay + duplicate pending payout
      const p1 = await store.reservePayout({
        referenceCode: 'NBD-PAY-1001',
        method: 'etisalat_cash',
        amountCoins: 100,
        maskedTarget: '011****1234',
        idempotencyKey: 'idem-demo-1',
        ownerUid: 'user-1',
        actor: 'user-1',
        enforceServerBalance: false,
      });
      assert.equal(p1.ok, true);

      const dupKey = await store.reservePayout({
        referenceCode: 'NBD-PAY-1002',
        method: 'etisalat_cash',
        amountCoins: 200,
        maskedTarget: '011****5555',
        idempotencyKey: 'idem-demo-1',
        ownerUid: 'user-1',
        actor: 'user-1',
        enforceServerBalance: false,
      });
      assert.equal(dupKey.ok, false);
      if (!dupKey.ok) assert.equal(dupKey.status, 409);

      // Verify persisted across new store instance
      const reloaded = createSnapshotLedgerStore({ mode: 'local_file', filePath: ledgerFile });
      const list = await reloaded.listPayouts({ ownerUid: 'user-1' });
      assert.equal(list.length, 1);
      assert.equal(list[0].referenceCode, 'NBD-PAY-1001');

      // Enforce checkout webhook amount match + idempotent completion
      await reloaded.saveCheckoutOrder({
        referenceCode: 'NBD-TX-7777',
        method: 'visa_card',
        amountCoins: 500,
        amountEgp: 250,
        maskedTarget: '**** 4242',
        ownerUid: 'user-1',
        status: 'pending_redirect',
        createdAtIso: new Date().toISOString(),
      });
      const mismatch = await reloaded.completeCheckoutOrderByWebhook({
        merchantOrderId: 'NBD-TX-7777',
        providerTxId: 'pm-1',
        paidAmountCents: 100,
        success: true,
      });
      assert.equal(mismatch.ok, false);
      if (!mismatch.ok) assert.equal(mismatch.status, 400);

      const paid = await reloaded.completeCheckoutOrderByWebhook({
        merchantOrderId: 'NBD-TX-7777',
        providerTxId: 'pm-1',
        paidAmountCents: 25000,
        success: true,
      });
      assert.equal(paid.ok, true);
      if (paid.ok) {
        assert.equal(paid.alreadyProcessed, false);
        assert.equal(paid.wallet?.viewerCoins, 600);
      }

      const replay = await reloaded.completeCheckoutOrderByWebhook({
        merchantOrderId: 'NBD-TX-7777',
        providerTxId: 'pm-1',
        paidAmountCents: 25000,
        success: true,
      });
      assert.equal(replay.ok, true);
      if (replay.ok) {
        assert.equal(replay.alreadyProcessed, true);
        assert.equal(replay.wallet?.viewerCoins, 600);
      }

      // Transition payout pending -> approved -> paid
      const appRes = await reloaded.transitionPayout({
        referenceCode: 'NBD-PAY-1001',
        nextStatus: 'approved',
        actor: 'admin@example.com',
      });
      assert.equal(appRes.ok, true);
      const paidRes = await reloaded.transitionPayout({
        referenceCode: 'NBD-PAY-1001',
        nextStatus: 'paid',
        actor: 'admin@example.com',
      });
      assert.equal(paidRes.ok, true);
      if (paidRes.ok) assert.match(paidRes.disbursementRef ?? '', /^SRV-DISB-/);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('API handlers Vercel production guards', () => {
  it('respects PAYMENTS_MODE="demo" on Vercel with zero Paymob keys and no local disk', async () => {
    process.env.VERCEL = '1';
    process.env.PAYMENTS_MODE = 'demo';
    delete process.env.PAYMOB_API_KEY;
    delete process.env.SUPABASE_URL;
    delete process.env.UPSTASH_REDIS_REST_URL;
    resetLedgerStoreForTests();

    const health = createMockRes();
    await handleHealth(createMockReq({ method: 'GET' }), health.res);
    assert.equal(health.getStatus(), 200);
    assert.equal(health.getBody().paymentsMode, 'demo');
    assert.equal(health.getBody().ledgerStore, 'memory_demo');
    assert.equal(health.getBody().localMediaEnabled, false);

    // Media upload refuses local disk writes in Vercel/production
    const upload = createMockRes();
    await handleMediaUpload(
      createMockReq({
        method: 'POST',
        headers: { 'content-type': 'image/jpeg' },
        rawBody: Buffer.from([1, 2, 3]),
      }),
      upload.res
    );
    assert.equal(upload.getStatus(), 503);

    // Demo checkout still works cleanly for Etisalat Cash manual review
    const checkout = createMockRes();
    await handleCheckout(
      createMockReq({
        method: 'POST',
        body: {
          packageId: 'pkg_10egp',
          method: 'etisalat_cash',
          accountOrCard: '01112345678',
          transferReceipt: 'TRX-123456',
        },
      }),
      checkout.res
    );
    assert.equal(checkout.getStatus(), 200);
    assert.equal(checkout.getBody().status, 'pending_review');
  });

  it('rejects live webhook and live payout when Paymob secrets are missing', async () => {
    process.env.VERCEL = '1';
    process.env.PAYMENTS_MODE = 'live';
    delete process.env.PAYMOB_API_KEY;
    delete process.env.PAYMOB_CARD_INTEGRATION_ID;
    delete process.env.PAYMOB_IFRAME_ID;
    delete process.env.PAYMOB_HMAC_SECRET;
    resetLedgerStoreForTests();

    const webhook = createMockRes();
    await handlePaymobWebhook(
      createMockReq({
        method: 'POST',
        query: { hmac: 'abc' },
        body: { obj: { id: 1 } },
      }),
      webhook.res
    );
    assert.equal(webhook.getStatus(), 503);

    const payout = createMockRes();
    await handleCreatePayout(
      createMockReq({
        method: 'POST',
        body: { amountCoins: 100, method: 'etisalat_cash', destination: '01112345678' },
      }),
      payout.res
    );
    // Unauthenticated live payout returns 401 first
    assert.equal(payout.getStatus(), 401);
  });

  it('verifies HMAC signature properly on live webhook and rejects invalid signatures', async () => {
    const tmpSecret = crypto.randomBytes(16).toString('hex');
    process.env.VERCEL = '1';
    process.env.PAYMENTS_MODE = 'live';
    process.env.PAYMOB_API_KEY = 'test-key';
    process.env.PAYMOB_CARD_INTEGRATION_ID = '123';
    process.env.PAYMOB_IFRAME_ID = '456';
    process.env.PAYMOB_HMAC_SECRET = tmpSecret;
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'srv-test';
    resetLedgerStoreForTests();

    const webhook = createMockRes();
    await handlePaymobWebhook(
      createMockReq({
        method: 'POST',
        query: { hmac: 'invalid-hmac' },
        body: { obj: { id: 99, amount_cents: 1000, success: true, order: { id: 1 } } },
      }),
      webhook.res
    );
    assert.equal(webhook.getStatus(), 403);
  });
});
