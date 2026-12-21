import type { ApiRequest, ApiResponse } from './http';

function parseAllowedOrigins(): string[] {
  const raw = (process.env.ALLOWED_ORIGINS ?? '').trim();
  const fromEnv = raw
    ? raw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.startsWith('https://') || s.startsWith('http://'))
    : [];
  const defaults = [
    process.env.APP_URL?.trim(),
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL.trim()}` : '',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ].filter((s): s is string => Boolean(s));
  return Array.from(new Set([...fromEnv, ...defaults]));
}

export function isOriginAllowed(
  origin: string | undefined,
  allowedList = parseAllowedOrigins(),
  requestHost?: string
): boolean {
  if (!origin) return true; // Same-origin or server-to-server requests without Origin header
  if (allowedList.includes(origin)) return true;
  if (requestHost) {
    try {
      const parsed = new URL(origin);
      const normalizedHost = requestHost.split(',')[0].trim().toLowerCase();
      if (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        parsed.host.toLowerCase() === normalizedHost
      ) {
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export function applyCorsHeaders(req: ApiRequest, res: ApiResponse): boolean {
  const rawOrigin = req.headers.origin;
  const origin = Array.isArray(rawOrigin) ? rawOrigin[0] : rawOrigin;
  const rawHost = req.headers['x-forwarded-host'] ?? req.headers.host;
  const requestHost = Array.isArray(rawHost) ? rawHost[0] : rawHost;
  if (origin && isOriginAllowed(origin, undefined, requestHost)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '600');
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');

  if ((req.method ?? '').toUpperCase() === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return false;
  }
  return true;
}
