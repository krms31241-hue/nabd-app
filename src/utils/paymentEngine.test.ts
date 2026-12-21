import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COIN_PACKAGES,
  EGP_PER_COIN_PAYOUT,
  canTransitionPayoutStatus,
  coinsToPayoutEgp,
  resolvePaymentsMode,
  validateCheckoutInput,
  validatePayoutAmount,
  validatePayoutInput,
} from './paymentEngine';

test('validates Meeza card checkout and masks digits', () => {
  const ok = validateCheckoutInput({
    method: 'meeza',
    accountOrCard: '5078 1234 5678 9012',
    expiry: '08/28',
    cvv: '123',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.maskedTarget, 'ميزة •••• 9012');

  const bad = validateCheckoutInput({
    method: 'meeza',
    accountOrCard: '1234',
    expiry: '08/28',
    cvv: '123',
  });
  assert.equal(bad.valid, false);
});

test('validates Etisalat Cash checkout & payout strictly for 011 numbers', () => {
  const ok = validateCheckoutInput({
    method: 'etisalat_cash',
    accountOrCard: '01123456789',
  });
  assert.equal(ok.valid, true);
  assert.match(ok.maskedTarget, /011••••789/);

  const wrongPrefix = validatePayoutInput({
    method: 'etisalat_cash',
    destination: '01023456789',
  });
  assert.equal(wrongPrefix.valid, false);
});

test('validates InstaPay IPA and Egyptian phone numbers', () => {
  const ipa = validatePayoutInput({
    method: 'instapay',
    destination: 'Karim.Studio@instapay',
  });
  assert.equal(ipa.valid, true);
  assert.equal(ipa.maskedTarget, 'InstaPay (karim.studio@instapay)');

  const phone = validateCheckoutInput({
    method: 'instapay',
    accountOrCard: '٠١٠٩٨٧٦٥٤٣٢',
  });
  assert.equal(phone.valid, true);
});

test('validates Visa/Mastercard payout requires cardholder name and 16 digits', () => {
  const missingHolder = validatePayoutInput({
    method: 'visa_card',
    destination: '4111111111114242',
    holderName: '',
  });
  assert.equal(missingHolder.valid, false);

  const ok = validatePayoutInput({
    method: 'visa_card',
    destination: '4111 1111 1111 4242',
    holderName: 'Karim Salem',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.maskedTarget, 'فيزا/ماستركارد •••• 4242');
  assert.equal(coinsToPayoutEgp(200), 100);
});

test('resolvePaymentsMode defaults to demo/mock and only enables live explicitly', () => {
  assert.equal(resolvePaymentsMode(undefined), 'demo');
  assert.equal(resolvePaymentsMode(''), 'demo');
  assert.equal(resolvePaymentsMode('demo'), 'demo');
  assert.equal(resolvePaymentsMode('mock'), 'demo');
  assert.equal(resolvePaymentsMode('MOCK'), 'demo');
  assert.equal(resolvePaymentsMode('live'), 'live');
  assert.equal(resolvePaymentsMode(' LIVE '), 'live');
});

test('validates Etisalat Cash manual transfer receipt when required', () => {
  const missingReceipt = validateCheckoutInput({
    method: 'etisalat_cash',
    accountOrCard: '01123456789',
    requireReceipt: true,
    transferReceipt: '',
  });
  assert.equal(missingReceipt.valid, false);

  const ok = validateCheckoutInput({
    method: 'etisalat_cash',
    accountOrCard: '01123456789',
    requireReceipt: true,
    transferReceipt: 'ec-٩٤٨٢٠١',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.normalizedReceipt, 'EC-948201');
});

test('validatePayoutAmount rejects negative, zero, decimal, under-min, and over-balance amounts', () => {
  assert.equal(validatePayoutAmount(-50, 300).valid, false);
  assert.equal(validatePayoutAmount(0, 300).valid, false);
  assert.equal(validatePayoutAmount(75.5, 300).valid, false);
  assert.equal(validatePayoutAmount(20, 300).valid, false);
  assert.equal(validatePayoutAmount(500, 300).valid, false);

  const ok = validatePayoutAmount(150, 300);
  assert.equal(ok.valid, true);
  assert.equal(ok.amountCoins, 150);
});

test('canTransitionPayoutStatus enforces strict backend payout lifecycle', () => {
  assert.equal(canTransitionPayoutStatus('pending', 'approved'), true);
  assert.equal(canTransitionPayoutStatus('pending_payout', 'rejected'), true);
  assert.equal(canTransitionPayoutStatus('pending', 'paid'), false);
  assert.equal(canTransitionPayoutStatus('approved', 'paid'), true);
  assert.equal(canTransitionPayoutStatus('approved', 'rejected'), true);
  assert.equal(canTransitionPayoutStatus('paid', 'rejected'), false);
  assert.equal(canTransitionPayoutStatus('rejected', 'approved'), false);
});

test('COIN_PACKAGES spans from 10 EGP to 50,000 EGP matching payout parity', () => {
  assert.equal(COIN_PACKAGES[0].egpPrice, 10);
  assert.equal(COIN_PACKAGES[0].coins, 20);
  const last = COIN_PACKAGES[COIN_PACKAGES.length - 1];
  assert.equal(last.egpPrice, 50000);
  assert.equal(last.coins, 100000);
  for (const pkg of COIN_PACKAGES) {
    assert.equal(pkg.coins * EGP_PER_COIN_PAYOUT, pkg.egpPrice);
  }
});
