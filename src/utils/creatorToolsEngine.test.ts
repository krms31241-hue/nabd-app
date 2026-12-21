import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  appendActivityEntry,
  buildProfileShareUrl,
  buildPromoteCampaign,
  calculatePromoteQuote,
  clearActivityByCategory,
  createDefaultPromoteState,
  filterActivityEntries,
  isValidLandingUrl,
  maskEtisalatPhone,
} from './creatorToolsEngine';

describe('Activity Center engine helpers', () => {
  it('appends, filters, and clears activity records cleanly by category', () => {
    let log = appendActivityEntry([], {
      category: 'watch',
      title: 'رحلة العلا',
      detail: '#سفر',
      targetId: 'post-1',
    });
    log = appendActivityEntry(log, {
      category: 'search',
      title: 'بحث عن طبخ سريع',
    });
    assert.equal(filterActivityEntries(log, 'watch').length, 1);
    assert.equal(filterActivityEntries(log, 'watch', 'العلا').length, 1);
    assert.equal(filterActivityEntries(log, 'watch', 'غير موجود').length, 0);

    const afterWatchClear = clearActivityByCategory(log, 'watch');
    assert.equal(filterActivityEntries(afterWatchClear, 'watch').length, 0);
    assert.equal(filterActivityEntries(afterWatchClear, 'search').length, 1);

    assert.equal(clearActivityByCategory(afterWatchClear, 'all').length, 0);
  });
});

describe('QR Profile URL helper', () => {
  it('builds a clean profile share URL with encoded handle', () => {
    assert.equal(
      buildProfileShareUrl('@karim_studio', 'https://nabd.example.com/'),
      'https://nabd.example.com/?u=karim_studio'
    );
  });
});

describe('Promote quote, validation, and safe payment rules', () => {
  it('computes 14% VAT and voucher discount accurately', () => {
    const state = createDefaultPromoteState();
    const voucher = state.vouchers[0]; // 20% off min 100
    const quote = calculatePromoteQuote({
      goal: 'account_boost',
      budgetEgp: 200,
      durationDays: 5,
      voucher,
    });
    assert.equal(quote.subtotalEgp, 200);
    assert.equal(quote.discountEgp, 40);
    assert.equal(quote.vatEgp, 22.4);
    assert.equal(quote.totalEgp, 182.4);
    assert.ok(quote.estimatedReachMax > quote.estimatedReachMin);
  });

  it('rejects unsafe landing URLs and invalid Etisalat Cash phones', () => {
    assert.equal(isValidLandingUrl('javascript:alert(1)'), false);
    assert.equal(isValidLandingUrl('https://nabd.app/shop'), true);
    assert.equal(maskEtisalatPhone('01012345678').ok, false);
    const ok = maskEtisalatPhone('01112345678');
    assert.equal(ok.ok, true);
    if (ok.ok) assert.equal(ok.masked, '011****5678');
  });

  it('creates manual Etisalat Cash orders as under_review and demo card/Fawry orders without card data', () => {
    const manual = buildPromoteCampaign({
      goal: 'sales',
      creativeKind: 'video',
      creativeId: 'post-1',
      creativeTitle: 'عرض خاص',
      landingUrl: 'https://nabd.app/deal',
      ctaLabel: 'تسوق الآن',
      budgetEgp: 300,
      durationDays: 4,
      paymentMethod: 'etisalat_cash_manual',
      etisalatWallet: '01198765432',
      receiptRef: 'TRX-55112',
    });
    assert.equal(manual.ok, true);
    if (manual.ok) {
      assert.equal(manual.campaign.status, 'under_review');
      assert.equal(manual.campaign.invoice.status, 'pending_review');
      assert.equal(manual.campaign.maskedPaymentRef, 'اتصالات كاش 011****5432');
      assert.equal(manual.campaign.invoice.totalEgp, 342);
    }

    const demo = buildPromoteCampaign({
      goal: 'live_boost',
      creativeKind: 'live',
      creativeId: 'live-1',
      creativeTitle: 'بث تحدي PK',
      ctaLabel: 'دخول البث',
      budgetEgp: 200,
      durationDays: 2,
      paymentMethod: 'card_fawry_demo',
    });
    assert.equal(demo.ok, true);
    if (demo.ok) {
      assert.equal(demo.campaign.status, 'active');
      assert.equal(demo.campaign.invoice.status, 'demo_paid');
      assert.equal(demo.campaign.maskedPaymentRef, 'وضع تجريبي (فوري/بطاقة)');
    }
  });
});
