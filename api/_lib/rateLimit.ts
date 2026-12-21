import type { ApiRequest, ApiResponse } from './http';

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();
const MAX_BUCKETS = 5000;

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
}

export function getClientIp(req: ApiRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  const firstFwd = Array.isArray(fwd) ? fwd[0] : fwd;
  if (typeof firstFwd === 'string' && firstFwd.trim().length > 0) {
    return firstFwd.split(',')[0].trim().slice(0, 64);
  }
  const realIp = req.headers['x-real-ip'];
  const realIpStr = Array.isArray(realIp) ? realIp[0] : realIp;
  if (typeof realIpStr === 'string' && realIpStr.trim().length > 0) {
    return realIpStr.trim().slice(0, 64);
  }
  return req.socket?.remoteAddress?.slice(0, 64) || 'unknown';
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  nowMs: number = Date.now()
): RateLimitResult {
  if (buckets.size > MAX_BUCKETS) {
    for (const [k, v] of buckets.entries()) {
      if (v.resetAt <= nowMs) buckets.delete(k);
    }
    if (buckets.size > MAX_BUCKETS) {
      buckets.clear();
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= nowMs) {
    buckets.set(key, { count: 1, resetAt: nowMs + windowMs });
    return {
      allowed: true,
      limit: maxRequests,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSec: Math.ceil(windowMs / 1000),
    };
  }

  existing.count += 1;
  const remaining = Math.max(0, maxRequests - existing.count);
  const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000));
  return {
    allowed: existing.count <= maxRequests,
    limit: maxRequests,
    remaining,
    retryAfterSec,
  };
}

export function resetRateLimitsForTest(): void {
  buckets.clear();
}

export function applyRateLimit(
  req: ApiRequest,
  res: ApiResponse,
  bucketName: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const ip = getClientIp(req);
  const result = checkRateLimit(`${bucketName}:${ip}`, maxRequests, windowMs);
  res.setHeader('X-RateLimit-Limit', String(result.limit));
  res.setHeader('X-RateLimit-Remaining', String(result.remaining));
  if (!result.allowed) {
    res.setHeader('Retry-After', String(result.retryAfterSec));
    res.statusCode = 429;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        error: 'تم تجاوز الحد المسموح للطلبات. يرجى المحاولة بعد قليل.',
        retryAfterSec: result.retryAfterSec,
      })
    );
    return false;
  }
  return true;
}
