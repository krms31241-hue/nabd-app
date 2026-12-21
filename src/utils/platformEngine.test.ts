import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { PromoteCampaign } from '../types/creatorTools.ts';
import type { WalletState } from '../types/social.ts';
import {
  DEFAULT_GAZA_WHITELIST,
  INITIAL_PLATFORM_STATE,
  buildWalletHistoryRows,
  canReceiveDmFrom,
  createReliefOrg,
  createSupportTicket,
  deleteReliefOrg,
  filterWalletHistory,
  generateSupportReference,
  getPostInteractionFlags,
  sanitizeErrorMessage,
  toggleReliefOrgActive,
  transitionSupportTicketStatus,
  updateReliefOrg,
  validateReliefOrgUrl,
} from './platformEngine.ts';

describe('platformEngine', () => {
  it('generates NBD-SUP reference codes in expected format', () => {
    const ref = generateSupportReference(new Date('2026-12-20T10:00:00Z'));
    assert.match(ref, /^NBD-SUP-261220-[A-Z0-9]{4}$/);
  });

  it('validates support ticket inputs and creates open tickets', () => {
    const badSub = createSupportTicket({
      category: 'technical',
      subject: 'hi',
      message: 'This is a valid detailed description of the issue.',
      userName: 'أحمد',
      userHandle: 'ahmed',
    });
    assert.equal(badSub.ticket, null);
    assert.equal(badSub.error, 'SUBJECT_TOO_SHORT');

    const badMsg = createSupportTicket({
      category: 'etisalat_cash',
      subject: 'مشكلة شحن',
      message: 'قصير',
      userName: 'أحمد',
      userHandle: 'ahmed',
    });
    assert.equal(badMsg.ticket, null);
    assert.equal(badMsg.error, 'MESSAGE_TOO_SHORT');

    const ok = createSupportTicket(
      {
        category: 'ban_appeal',
        subject: 'طلب مراجعة قرار إيقاف',
        message: 'أرجو مراجعة الحظر لأن المقطع لا يحتوي على أي مخالفة.',
        orderRef: '  REF-991  ',
        userName: 'كريم',
        userHandle: 'kareem',
        userEmail: 'kareem@example.com',
      },
      new Date('2026-12-20T12:00:00Z')
    );
    assert.ok(ok.ticket);
    assert.equal(ok.ticket.status, 'open');
    assert.equal(ok.ticket.orderRef, 'REF-991');
    assert.match(ok.ticket.referenceCode, /^NBD-SUP-261220-/);
  });

  it('transitions support ticket status and records admin note', () => {
    const created = createSupportTicket({
      category: 'payout',
      subject: 'استفسار عن السحب',
      message: 'متى يصل تحويل اتصالات كاش لحسابي؟',
      userName: 'سلمى',
      userHandle: 'salma',
    }).ticket!;

    const updated = transitionSupportTicketStatus(
      [created],
      created.id,
      'resolved',
      'تم تأكيد التحويل بنجاح',
      new Date('2026-12-21T08:00:00Z')
    );
    assert.equal(updated[0].status, 'resolved');
    assert.equal(updated[0].adminNote, 'تم تأكيد التحويل بنجاح');
    assert.equal(updated[0].updatedAtIso, '2026-12-21T08:00:00.000Z');
  });

  it('defaults post interaction flags to true and respects explicit false', () => {
    assert.deepEqual(getPostInteractionFlags({}), {
      allowDuet: true,
      allowDownload: true,
      allowRepost: true,
    });
    assert.deepEqual(
      getPostInteractionFlags({
        allowDuet: false,
        allowDownload: true,
        allowRepost: false,
      }),
      {
        allowDuet: false,
        allowDownload: true,
        allowRepost: false,
      }
    );
  });

  it('enforces DM permission, private account, and block rules', () => {
    assert.deepEqual(
      canReceiveDmFrom({ isPrivateAccount: false, dmPermission: 'everyone' }, false, true),
      { allowed: false, reason: 'blocked' }
    );
    assert.deepEqual(
      canReceiveDmFrom({ isPrivateAccount: false, dmPermission: 'none' }, true, false),
      { allowed: false, reason: 'disabled' }
    );
    assert.deepEqual(
      canReceiveDmFrom({ isPrivateAccount: false, dmPermission: 'followers' }, false, false),
      { allowed: false, reason: 'followers_only' }
    );
    assert.deepEqual(
      canReceiveDmFrom({ isPrivateAccount: true, dmPermission: 'everyone' }, false, false),
      { allowed: false, reason: 'followers_only' }
    );
    assert.deepEqual(
      canReceiveDmFrom({ isPrivateAccount: true, dmPermission: 'followers' }, true, false),
      { allowed: true }
    );
  });

  it('builds and filters unified wallet transaction history rows', () => {
    const wallet: WalletState = {
      viewerCoins: 500,
      creatorEarningsCoins: 400,
      creatorWithdrawnCoins: 100,
      platformFeesCoins: 100,
      lastDailyClaimDate: null,
      transactions: [
        {
          id: 'tx_1',
          giftName: 'وردة',
          senderName: 'أحمد',
          recipientName: 'منى',
          contextLabel: 'لايف',
          totalCoins: 50,
          creatorShare: 40,
          platformFee: 10,
          createdAtLabel: 'الآن',
        },
      ],
      topUpOrders: [
        {
          id: 'top_1',
          method: 'etisalat_cash',
          amountCoins: 200,
          amountEgp: 100,
          maskedTarget: '011****123',
          referenceCode: 'NBD-EC-1111',
          status: 'pending_review',
          createdAtLabel: 'اليوم',
        },
      ],
      payouts: [
        {
          id: 'pay_1',
          amountCoins: 100,
          amountEgp: 50,
          methodLabel: '011****999',
          statusLabel: 'pending_payout',
          status: 'pending_payout',
          referenceCode: 'NBD-PAY-2222',
          createdAtLabel: 'اليوم',
        },
      ],
    };
    const campaigns = [
      {
        id: 'cmp_1',
        creativeTitle: 'حملة إطلاق',
        paymentMethod: 'etisalat_cash_demo',
        status: 'active',
        createdAtIso: '2026-12-19T12:00:00Z',
        invoice: { invoiceNumber: 'INV-001', totalEgp: 250 },
      },
    ] as unknown as PromoteCampaign[];

    const all = buildWalletHistoryRows(wallet, campaigns);
    assert.equal(all.length, 4);
    assert.equal(filterWalletHistory(all, 'all').length, 4);
    assert.equal(filterWalletHistory(all, 'gifts').length, 1);
    assert.equal(filterWalletHistory(all, 'topup').length, 1);
    assert.equal(filterWalletHistory(all, 'payout').length, 1);
    assert.equal(filterWalletHistory(all, 'promote').length, 1);
  });

  it('sanitizes tokens, emails, card numbers, and query secrets from error messages', () => {
    const raw =
      'Failed Bearer eyJhbGciOiJIUzI1NiJ9.abc.xyz for user@example.com card 4111 1111 1111 1111 ?token=secret123&hmac=abc999';
    const clean = sanitizeErrorMessage(raw);
    assert.ok(!clean.includes('eyJhbGci'));
    assert.ok(!clean.includes('user@example.com'));
    assert.ok(!clean.includes('4111 1111'));
    assert.ok(!clean.includes('secret123'));
    assert.ok(!clean.includes('abc999'));
    assert.ok(clean.includes('Bearer [REDACTED]'));
    assert.ok(clean.includes('[EMAIL]'));
    assert.ok(clean.includes('[NUMBER]'));
  });

  it('defaults freeLaunchMode to false and seeds official Palestine Red Crescent whitelist', () => {
    assert.equal(INITIAL_PLATFORM_STATE.freeLaunchMode, false);
    assert.ok(DEFAULT_GAZA_WHITELIST.length >= 1);
    assert.equal(DEFAULT_GAZA_WHITELIST[0].officialUrl, 'https://www.palestinercs.org');
    assert.equal(DEFAULT_GAZA_WHITELIST[0].enabled, true);
    assert.equal(DEFAULT_GAZA_WHITELIST[0].verifiedByAdmin, true);
  });

  it('strictly validates relief org URLs to block http, shorteners, personal wallets, and raw IPs', () => {
    assert.equal(validateReliefOrgUrl('https://www.palestinercs.org').valid, true);
    assert.equal(validateReliefOrgUrl('http://www.palestinercs.org').error, 'HTTPS_REQUIRED');
    assert.equal(validateReliefOrgUrl('javascript:alert(1)').error, 'HTTPS_REQUIRED');
    assert.equal(validateReliefOrgUrl('https://bit.ly/donate').error, 'URL_PERSONAL_OR_SHORTENER_BLOCKED');
    assert.equal(validateReliefOrgUrl('https://paypal.me/someone').error, 'URL_PERSONAL_OR_SHORTENER_BLOCKED');
    assert.equal(validateReliefOrgUrl('https://wa.me/201000000000').error, 'URL_PERSONAL_OR_SHORTENER_BLOCKED');
    assert.equal(validateReliefOrgUrl('https://192.168.1.1/donate').error, 'URL_HOST_INVALID');
    assert.equal(validateReliefOrgUrl('https://user:pass@example.org').error, 'URL_CREDENTIALS_BLOCKED');
    assert.equal(validateReliefOrgUrl('').error, 'URL_REQUIRED');
  });

  it('supports validated admin CRUD on Gaza relief whitelist without duplicate URLs', () => {
    const start = [...DEFAULT_GAZA_WHITELIST];
    const dup = createReliefOrg(start, {
      name: 'مكرر',
      description: 'جهة مكررة لاختبار منع التكرار',
      officialUrl: 'https://www.palestinercs.org/',
    });
    assert.equal(dup.error, 'DUPLICATE_URL');

    const bad = createReliefOrg(start, {
      name: 'رابط شخصي',
      description: 'محاولة غير مسموحة لإضافة رابط مختصر',
      officialUrl: 'https://gofundme.com/private',
    });
    assert.equal(bad.error, 'URL_PERSONAL_OR_SHORTENER_BLOCKED');

    const created = createReliefOrg(
      start,
      {
        name: 'هيئة الإغاثة الفلسطينية الرسمية',
        description: 'جهة رسمية معتمدة للتدخل الطبي والإغاثي العاجل.',
        officialUrl: 'https://relief.example.org',
      },
      new Date('2026-12-20T12:00:00Z')
    );
    assert.ok(created.item);
    assert.equal(created.list.length, start.length + 1);

    const edited = updateReliefOrg(created.list, created.item!.id, {
      name: 'هيئة الإغاثة الفلسطينية المحدّثة',
      description: 'وصف محدّث للجهة الرسمية المعتمدة داخل فلسطين.',
      officialUrl: 'https://relief.example.org/donate',
    });
    assert.equal(edited.error, undefined);
    assert.equal(
      edited.list.find((o) => o.id === created.item!.id)?.name,
      'هيئة الإغاثة الفلسطينية المحدّثة'
    );

    const toggled = toggleReliefOrgActive(edited.list, created.item!.id);
    assert.equal(toggled.find((o) => o.id === created.item!.id)?.enabled, false);

    const removed = deleteReliefOrg(toggled, created.item!.id);
    assert.equal(removed.length, start.length);
  });
});
