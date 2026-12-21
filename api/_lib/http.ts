import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolvePaymentsMode, type PaymentsMode } from '../../src/utils/paymentEngine';

export interface ApiRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>;
  params?: Record<string, string | undefined>;
  body?: unknown;
}

export interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse;
  json?: (payload: unknown) => void;
  sendFile?: (filePath: string) => void;
}

export interface VerifiedUser {
  uid: string;
  email?: string;
  emailVerified?: boolean;
}

export const ADMIN_EMAIL =
  (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase() || 'krms31241@gmail.com';

export function isServerlessProductionEnv(
  env: Record<string, string | undefined> = process.env
): boolean {
  return Boolean(
    env.VERCEL ||
      env.VERCEL_ENV === 'production' ||
      env.VERCEL_ENV === 'preview' ||
      env.NODE_ENV === 'production'
  );
}

export function getPaymentsMode(
  env: Record<string, string | undefined> = process.env
): PaymentsMode {
  return resolvePaymentsMode(env.PAYMENTS_MODE);
}

export function getMissingPaymobKeys(
  env: Record<string, string | undefined> = process.env
): string[] {
  const required = [
    'PAYMOB_API_KEY',
    'PAYMOB_CARD_INTEGRATION_ID',
    'PAYMOB_IFRAME_ID',
  ];
  return required.filter((key) => !(env[key] ?? '').trim());
}

export function hasPaymobCredentials(
  env: Record<string, string | undefined> = process.env
): boolean {
  return getMissingPaymobKeys(env).length === 0;
}

export function hasPaymobWebhookSecret(
  env: Record<string, string | undefined> = process.env
): boolean {
  return Boolean((env.PAYMOB_HMAC_SECRET ?? '').trim());
}

export function isLivePaymobConfigured(
  env: Record<string, string | undefined> = process.env
): boolean {
  return (
    getPaymentsMode(env) === 'live' &&
    hasPaymobCredentials(env) &&
    hasPaymobWebhookSecret(env)
  );
}

export function sendJson(res: ApiResponse, statusCode: number, payload: unknown): void {
  res.setHeader('Cache-Control', 'no-store');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    const chain = res.status(statusCode);
    if (typeof chain.json === 'function') {
      chain.json(payload);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export function allowMethod(req: ApiRequest, res: ApiResponse, allowed: string[]): boolean {
  const method = (req.method ?? 'GET').toUpperCase();
  if (!allowed.includes(method)) {
    res.setHeader('Allow', allowed.join(', '));
    sendJson(res, 405, { error: `Method ${method} not allowed` });
    return false;
  }
  return true;
}

export function getQueryParam(req: ApiRequest, key: string): string {
  const paramVal = req.params?.[key];
  if (typeof paramVal === 'string') return paramVal.trim();
  const qVal = req.query?.[key];
  if (typeof qVal === 'string') return qVal.trim();
  if (Array.isArray(qVal) && typeof qVal[0] === 'string') return qVal[0].trim();
  try {
    const url = new URL(req.url ?? '/', 'http://localhost');
    return (url.searchParams.get(key) ?? '').trim();
  } catch {
    return '';
  }
}

export async function readRawBody(req: ApiRequest, maxBytes: number): Promise<Buffer | 'too_large'> {
  if (Buffer.isBuffer(req.body)) {
    return req.body.length > maxBytes ? 'too_large' : req.body;
  }
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const cleanup = () => {
      req.removeListener('data', onData);
      req.removeListener('end', onEnd);
      req.removeListener('error', onError);
    };

    const onData = (chunk: Buffer | string) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > maxBytes) {
        settled = true;
        cleanup();
        resolve('too_large');
        return;
      }
      chunks.push(buf);
    };

    const onEnd = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(Buffer.concat(chunks));
    };

    const onError = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', onError);
  });
}

export async function readJsonBody<T = Record<string, unknown>>(
  req: ApiRequest,
  maxBytes = 1024 * 1024
): Promise<T | null | 'too_large' | 'invalid_json'> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as T;
  }
  if (typeof req.body === 'string') {
    if (Buffer.byteLength(req.body, 'utf8') > maxBytes) return 'too_large';
    try {
      return JSON.parse(req.body) as T;
    } catch {
      return 'invalid_json';
    }
  }
  const raw = await readRawBody(req, maxBytes);
  if (raw === 'too_large') return 'too_large';
  if (raw.length === 0) return {} as T;
  try {
    return JSON.parse(raw.toString('utf8')) as T;
  } catch {
    return 'invalid_json';
  }
}

let cachedFirebaseApiKey: string | null = null;

function resolveFirebaseApiKey(): string {
  const fromEnv = (
    process.env.FIREBASE_WEB_API_KEY ||
    process.env.VITE_FIREBASE_API_KEY ||
    ''
  ).trim();
  if (fromEnv) return fromEnv;
  if (cachedFirebaseApiKey !== null) return cachedFirebaseApiKey;
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
      cachedFirebaseApiKey = (parsed.apiKey ?? '').trim();
      return cachedFirebaseApiKey;
    }
  } catch {
    // Ignore read failure in constrained runtimes
  }
  cachedFirebaseApiKey = '';
  return '';
}

export async function verifyBearerUser(req: ApiRequest): Promise<VerifiedUser | null | 'invalid'> {
  const headerVal = req.headers.authorization;
  const authHeader = Array.isArray(headerVal) ? headerVal[0] : headerVal;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  const apiKey = resolveFirebaseApiKey();
  if (!idToken || !apiKey) {
    return 'invalid';
  }
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return 'invalid';
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.localId) return 'invalid';
    return {
      uid: user.localId,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return 'invalid';
  }
}

export function isAdminUser(user: VerifiedUser | null): boolean {
  if (!user?.email || user.emailVerified !== true) return false;
  return user.email.trim().toLowerCase() === ADMIN_EMAIL;
}
