import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TEN_YEARS_DAYS,
  applyPenaltyToRecord,
  computePenaltyOutcome,
  createSafetyReport,
  isUserCurrentlyBanned,
  liftBanFromRecord,
  toggleMutedUser,
} from './safetyEngine.ts';

test('prohibited content escalates strictly: 7d -> 7d -> 10 years', () => {
  const s1 = computePenaltyOutcome('profanity_abuse', 0);
  assert.equal(s1.penaltyApplied, true);
  assert.equal(s1.durationDays, 7);
  assert.equal(s1.nextStrikeCount, 1);
  assert.equal(s1.freezeBalance, false);

  const s2 = computePenaltyOutcome('nudity_sexual', 1);
  assert.equal(s2.penaltyApplied, true);
  assert.equal(s2.durationDays, 7);
  assert.equal(s2.nextStrikeCount, 2);
  assert.equal(s2.freezeBalance, false);

  const s3 = computePenaltyOutcome('weapons_drugs', 2);
  assert.equal(s3.penaltyApplied, true);
  assert.equal(s3.durationDays, TEN_YEARS_DAYS);
  assert.equal(s3.nextStrikeCount, 3);
  assert.equal(s3.freezeBalance, true);
});

test('insulting Islam triggers immediate 10-year ban and balance freeze on first offense', () => {
  const now = Date.UTC(2026, 11, 19, 12, 0, 0);
  const res = computePenaltyOutcome('islam_insult', 0);
  assert.equal(res.penaltyApplied, true);
  assert.equal(res.durationDays, TEN_YEARS_DAYS);
  assert.equal(res.freezeBalance, true);

  const applied = applyPenaltyToRecord(
    undefined,
    { userId: 'u_islam', userName: 'User', handle: 'usr' },
    'islam_insult',
    'admin@nabd',
    'red line',
    now
  );
  assert.equal(applied.record.violationCount, 1);
  assert.equal(applied.record.isIslamicInsultBan, true);
  assert.ok(applied.record.banUntil);
  assert.ok(applied.record.banReason);
});

test('respectful political, religious, or Palestine opinion is allowed with zero penalty', () => {
  const res = computePenaltyOutcome('respectful_opinion', 1);
  assert.equal(res.allowed, true);
  assert.equal(res.penaltyApplied, false);
  assert.equal(res.durationDays, 0);
  assert.equal(res.nextStrikeCount, 1);
  assert.equal(res.freezeBalance, false);
});

test('applyPenaltyToRecord tracks violationCount, banUntil, banReason, expiry checks, and liftBanFromRecord', () => {
  const now = Date.UTC(2026, 11, 19, 12, 0, 0);
  const user = { userId: 'u_test', userName: 'Test User', handle: 'tester' };

  const first = applyPenaltyToRecord(undefined, user, 'profanity_abuse', 'admin@nabd', 'first', now);
  assert.equal(first.record.strikeCount, 1);
  assert.equal(first.record.violationCount, 1);
  assert.equal(first.record.isIslamicInsultBan, false);
  assert.ok(first.record.banUntil);
  assert.ok(first.record.banReason);
  assert.equal(isUserCurrentlyBanned(first.record, now + 1000), true);
  assert.equal(isUserCurrentlyBanned(first.record, now + 8 * 86_400_000), false);

  const unbanned = liftBanFromRecord(first.record, 'admin@nabd', now + 5000);
  assert.equal(isUserCurrentlyBanned(unbanned, now + 6000), false);
  assert.equal(unbanned.strikeCount, 1);
  assert.equal(unbanned.violationCount, 1);
  assert.equal(unbanned.banUntil, null);
  assert.equal(unbanned.banReason, null);
  assert.equal(unbanned.isIslamicInsultBan, false);
});

test('createSafetyReport supports message target, auto-dismisses respectful_opinion, and toggleMutedUser works', () => {
  const allowed = createSafetyReport({
    targetType: 'post',
    targetId: 'p1',
    targetLabel: 'مناقشة سياسية مهذبة',
    targetUserId: 'u1',
    targetUserName: 'أحمد',
    category: 'respectful_opinion',
    note: '',
    reporterId: 'u2',
  });
  assert.equal(allowed.status, 'dismissed');

  const msgViolation = createSafetyReport({
    targetType: 'message',
    targetId: 'm1',
    targetLabel: 'رسالة مسيئة',
    targetUserId: 'u3',
    targetUserName: 'سالم',
    category: 'weapons_drugs',
    note: 'ترويج أسلحة',
    reporterId: 'u2',
  });
  assert.equal(msgViolation.status, 'pending');
  assert.equal(msgViolation.targetType, 'message');

  const muted1 = toggleMutedUser([], 'u3');
  assert.deepEqual(muted1, ['u3']);
  const muted2 = toggleMutedUser(muted1, 'u3');
  assert.deepEqual(muted2, []);
});
