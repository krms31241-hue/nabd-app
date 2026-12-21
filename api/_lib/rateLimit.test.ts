import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { checkRateLimit, resetRateLimitsForTest } from './rateLimit.ts';

describe('rateLimit', () => {
  beforeEach(() => {
    resetRateLimitsForTest();
  });

  it('allows requests up to the limit and blocks excess requests within the window', () => {
    const t0 = 1_000_000;
    const r1 = checkRateLimit('checkout:1.2.3.4', 2, 60_000, t0);
    const r2 = checkRateLimit('checkout:1.2.3.4', 2, 60_000, t0 + 100);
    const r3 = checkRateLimit('checkout:1.2.3.4', 2, 60_000, t0 + 200);

    assert.equal(r1.allowed, true);
    assert.equal(r1.remaining, 1);
    assert.equal(r2.allowed, true);
    assert.equal(r2.remaining, 0);
    assert.equal(r3.allowed, false);
    assert.equal(r3.remaining, 0);
    assert.ok(r3.retryAfterSec >= 59);
  });

  it('resets the sliding window after expiry and isolates different keys', () => {
    const t0 = 2_000_000;
    checkRateLimit('payout:1.1.1.1', 1, 10_000, t0);
    const blocked = checkRateLimit('payout:1.1.1.1', 1, 10_000, t0 + 5_000);
    assert.equal(blocked.allowed, false);

    const otherIp = checkRateLimit('payout:2.2.2.2', 1, 10_000, t0 + 5_000);
    assert.equal(otherIp.allowed, true);

    const reset = checkRateLimit('payout:1.1.1.1', 1, 10_000, t0 + 10_001);
    assert.equal(reset.allowed, true);
    assert.equal(reset.remaining, 0);
  });
});
