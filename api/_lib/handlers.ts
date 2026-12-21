import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  COIN_PACKAGES,
  EGP_PER_COIN_PAYOUT,
  MIN_PAYOUT_COINS,
  PAYMENT_METHODS,
  isValidPaymentMethod,
  validateCheckoutInput,
  validatePayoutAmount,
  validatePayoutInput,
  type ServerPayoutStatus,
} from '../../src/utils/paymentEngine';
import {
  allowMethod,
  getMissingPaymobKeys,
  getPaymentsMode,
  getQueryParam,
  hasPaymobCredentials,
  hasPaymobWebhookSecret,
  isAdminUser,
  isLivePaymobConfigured,
  isServerlessProductionEnv,
  readJsonBody,
  readRawBody,
  sendJson,
  verifyBearerUser,
  type ApiRequest,
  type ApiResponse,
} from './http';
import { applyCorsHeaders } from './cors';
import { getLedgerStore, type ManualReviewOrder } from './ledgerStore';
import { applyRateLimit } from './rateLimit';

const MAX_MEDIA_BYTES = 20 * 1024 * 1024;
const MAX_AUDIO_BYTES = 5 * 1024 * 1024;
const MEDIA_EXT_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/aac': 'aac',
  'audio/webm': 'weba',
};

function getLocalMediaDir(): string {
  return path.resolve(process.cwd(), '.nabd-media');
}

function isLocalMediaAllowed(): boolean {
  const explicit = (process.env.MEDIA_STORAGE_MODE ?? '').trim().toLowerCase();
  if (explicit === 'cloud') return false;
  return !isServerlessProductionEnv(process.env);
}

async function createPaymobCheckoutSession(params: {
  method: 'meeza' | 'etisalat_cash' | 'visa_card';
  amountEgp: number;
  normalizedTarget: string;
  merchantOrderId: string;
  userEmail?: string;
}): Promise<{ redirectUrl: string; providerOrderId: string } | null> {
  const apiKey = (process.env.PAYMOB_API_KEY ?? '').trim();
  if (!apiKey) return null;

  const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: apiKey }),
  });
  if (!authRes.ok) {
    throw new Error('Paymob auth token failed');
  }
  const authData = (await authRes.json()) as { token: string };
  const amountCents = Math.round(params.amountEgp * 100);

  const orderRes = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_token: authData.token,
      delivery_needed: false,
      amount_cents: amountCents,
      currency: 'EGP',
      merchant_order_id: params.merchantOrderId,
      items: [],
    }),
  });
  if (!orderRes.ok) {
    throw new Error('Paymob order creation failed');
  }
  const orderData = (await orderRes.json()) as { id: number };

  const integrationId =
    params.method === 'etisalat_cash'
      ? Number(process.env.PAYMOB_WALLET_INTEGRATION_ID || process.env.PAYMOB_CARD_INTEGRATION_ID)
      : Number(process.env.PAYMOB_CARD_INTEGRATION_ID);

  const keyRes = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      auth_token: authData.token,
      amount_cents: amountCents,
      expiration: 3600,
      order_id: orderData.id,
      currency: 'EGP',
      integration_id: integrationId,
      billing_data: {
        apartment: 'NA',
        email: params.userEmail || 'creator@nabd.app',
        floor: 'NA',
        first_name: 'Nabd',
        street: 'NA',
        building: 'NA',
        phone_number:
          params.method === 'etisalat_cash' ? `+2${params.normalizedTarget}` : '+201000000000',
        shipping_method: 'NA',
        postal_code: 'NA',
        city: 'Cairo',
        country: 'EG',
        last_name: 'Creator',
        state: 'Cairo',
      },
    }),
  });
  if (!keyRes.ok) {
    throw new Error('Paymob payment key failed');
  }
  const keyData = (await keyRes.json()) as { token: string };

  if (params.method === 'etisalat_cash') {
    const payRes = await fetch('https://accept.paymob.com/api/acceptance/payments/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source: {
          identifier: params.normalizedTarget,
          subtype: 'WALLET',
        },
        payment_token: keyData.token,
      }),
    });
    if (!payRes.ok) {
      throw new Error('Paymob wallet payment initiation failed');
    }
    const payData = (await payRes.json()) as {
      redirect_url?: string;
      iframe_redirection_url?: string;
    };
    return {
      redirectUrl: payData.redirect_url || payData.iframe_redirection_url || '',
      providerOrderId: String(orderData.id),
    };
  }

  const iframeId = (process.env.PAYMOB_IFRAME_ID ?? '').trim();
  return {
    redirectUrl: `https://accept.paymob.com/api/acceptance/iframes/${encodeURIComponent(iframeId)}?payment_token=${encodeURIComponent(keyData.token)}`,
    providerOrderId: String(orderData.id),
  };
}

export async function handleHealth(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!applyCorsHeaders(req, res)) return;
  if (!allowMethod(req, res, ['GET'])) return;
  const paymentsMode = getPaymentsMode();
  const ledger = getLedgerStore();
  sendJson(res, 200, {
    ok: true,
    paymentsMode,
    liveGatewayConfigured: isLivePaymobConfigured(),
    ledgerStore: ledger.mode,
    ledgerPersistent: ledger.isPersistent,
    localMediaEnabled: isLocalMediaAllowed(),
  });
}

export async function handlePaymentsConfig(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!applyCorsHeaders(req, res)) return;
  if (!allowMethod(req, res, ['GET'])) return;
  const paymentsMode = getPaymentsMode();
  const ledger = getLedgerStore();
  sendJson(res, 200, {
    paymentsMode,
    liveGatewayConfigured: isLivePaymobConfigured(),
    ledgerStore: ledger.mode,
    currency: 'EGP',
    payoutRateEgpPerCoin: EGP_PER_COIN_PAYOUT,
    minPayoutCoins: MIN_PAYOUT_COINS,
    instapayMerchantIpa:
      paymentsMode === 'live' && process.env.PAYMOB_INSTAPAY_ACCOUNT
        ? process.env.PAYMOB_INSTAPAY_ACCOUNT
        : 'nabd.pay@instapay',
    etisalatCashDemoWallet:
      paymentsMode === 'demo'
        ? process.env.ETISALAT_CASH_DEMO_WALLET || '01100000000'
        : undefined,
    methods: PAYMENT_METHODS,
    packages: COIN_PACKAGES,
  });
}

export async function handleCheckout(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!applyCorsHeaders(req, res)) return;
  if (!allowMethod(req, res, ['POST'])) return;
  if (!applyRateLimit(req, res, 'checkout', 20, 60_000)) return;
  const paymentsMode = getPaymentsMode();
  const ledger = getLedgerStore();

  const authUser = await verifyBearerUser(req);
  if (authUser === 'invalid') {
    sendJson(res, 401, { error: 'جلسة الدخول غير صالحة. أعد تسجيل الدخول.' });
    return;
  }
  if (paymentsMode === 'live' && !authUser) {
    sendJson(res, 401, { error: 'يرجى تسجيل الدخول بحسابك لإتمام الدفع المباشر.' });
    return;
  }

  const body = await readJsonBody<{
    packageId?: unknown;
    method?: unknown;
    accountOrCard?: unknown;
    expiry?: unknown;
    cvv?: unknown;
    transferReceipt?: unknown;
  }>(req);
  if (body === 'too_large') {
    sendJson(res, 413, { error: 'حجم الطلب يتجاوز الحد المسموح.' });
    return;
  }
  if (body === 'invalid_json' || !body) {
    sendJson(res, 400, { error: 'بيانات الطلب غير صالحة.' });
    return;
  }

  if (!isValidPaymentMethod(body.method)) {
    sendJson(res, 400, {
      error: 'اختر وسيلة دفع مدعومة (ميزة، اتصالات كاش، إنستا باي، أو فيزا).',
    });
    return;
  }

  const pkg = COIN_PACKAGES.find((p) => p.id === body.packageId);
  if (!pkg) {
    sendJson(res, 400, { error: 'باقة العملات غير موجودة.' });
    return;
  }

  const isDemoManualEtisalat =
    paymentsMode === 'demo' && body.method === 'etisalat_cash';

  const validation = validateCheckoutInput({
    method: body.method,
    accountOrCard: typeof body.accountOrCard === 'string' ? body.accountOrCard : '',
    expiry: typeof body.expiry === 'string' ? body.expiry : undefined,
    cvv: typeof body.cvv === 'string' ? body.cvv : undefined,
    transferReceipt:
      typeof body.transferReceipt === 'string' ? body.transferReceipt : undefined,
    requireReceipt: isDemoManualEtisalat,
  });

  if (!validation.valid) {
    sendJson(res, 400, { error: validation.error });
    return;
  }

  const referenceCode = `${isDemoManualEtisalat ? 'NBD-EC' : 'NBD-TX'}-${crypto
    .randomBytes(4)
    .toString('hex')
    .toUpperCase()}`;

  if (isDemoManualEtisalat) {
    const normalizedReceipt = validation.normalizedReceipt?.trim().toUpperCase();
    if (normalizedReceipt) {
      const existingOrders = await ledger.listAdminOrders();
      const duplicate = existingOrders.topUpOrders.some(
        (o) => (o.receiptRef ?? '').trim().toUpperCase() === normalizedReceipt
      );
      if (duplicate) {
        sendJson(res, 409, {
          error: 'رقم الإيصال/العملية مسجل مسبقاً. يرجى إدخال رقم عملية مختلف.',
        });
        return;
      }
    }
    const demoWallet = process.env.ETISALAT_CASH_DEMO_WALLET || '01100000000';
    const pendingOrder: ManualReviewOrder = {
      referenceCode,
      method: 'etisalat_cash',
      amountCoins: pkg.coins,
      amountEgp: pkg.egpPrice,
      maskedTarget: validation.maskedTarget,
      receiptRef: validation.normalizedReceipt,
      ownerUid: authUser?.uid,
      status: 'pending_review',
      createdAtIso: new Date().toISOString(),
    };
    await ledger.saveManualTopUpOrder(pendingOrder);
    sendJson(res, 200, {
      ok: true,
      mode: 'demo_manual_review',
      status: 'pending_review',
      etisalatCashDemoWallet: demoWallet,
      order: {
        kind: 'topup',
        method: 'etisalat_cash',
        amountCoins: pkg.coins,
        amountEgp: pkg.egpPrice,
        maskedTarget: validation.maskedTarget,
        receiptRef: validation.normalizedReceipt,
        referenceCode,
        status: 'pending_review',
      },
    });
    return;
  }

  if (paymentsMode === 'live' && body.method !== 'instapay') {
    if (!hasPaymobCredentials() || !hasPaymobWebhookSecret()) {
      const missing = [
        ...getMissingPaymobKeys(),
        ...(hasPaymobWebhookSecret() ? [] : ['PAYMOB_HMAC_SECRET']),
      ];
      sendJson(res, 503, {
        error: `وضع الدفع الحقيقي مفعّل لكن مفاتيح Paymob ناقصة (${missing.join(', ')}).`,
      });
      return;
    }
    if (ledger.mode === 'unconfigured') {
      sendJson(res, 503, {
        error: 'قاعدة بيانات دفتر القيود السحابية غير مهيأة لتشغيل الدفع الحقيقي.',
      });
      return;
    }

    try {
      const paymob = await createPaymobCheckoutSession({
        method: body.method,
        amountEgp: pkg.egpPrice,
        normalizedTarget: validation.normalizedTarget,
        merchantOrderId: referenceCode,
        userEmail: authUser?.email,
      });
      if (!paymob?.redirectUrl) {
        sendJson(res, 502, { error: 'تعذر إنشاء جلسة الدفع عبر Paymob.' });
        return;
      }

      await ledger.saveCheckoutOrder({
        referenceCode,
        providerOrderId: paymob.providerOrderId,
        method: body.method,
        amountCoins: pkg.coins,
        amountEgp: pkg.egpPrice,
        maskedTarget: validation.maskedTarget,
        ownerUid: authUser?.uid,
        status: 'pending_redirect',
        createdAtIso: new Date().toISOString(),
      });

      sendJson(res, 200, {
        ok: true,
        mode: 'live',
        status: 'pending_redirect',
        redirectUrl: paymob.redirectUrl,
        order: {
          kind: 'topup',
          method: body.method,
          amountCoins: pkg.coins,
          amountEgp: pkg.egpPrice,
          maskedTarget: validation.maskedTarget,
          referenceCode,
        },
      });
      return;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذر الاتصال ببوابة الدفع.';
      sendJson(res, 502, { error: message });
      return;
    }
  }

  sendJson(res, 200, {
    ok: true,
    mode: paymentsMode === 'live' && body.method === 'instapay' ? 'instapay_manual' : 'demo',
    status: 'completed',
    instapayTargetIpa:
      body.method === 'instapay'
        ? paymentsMode === 'live' && process.env.PAYMOB_INSTAPAY_ACCOUNT
          ? process.env.PAYMOB_INSTAPAY_ACCOUNT
          : 'nabd.pay@instapay'
        : undefined,
    order: {
      kind: 'topup',
      method: body.method,
      amountCoins: pkg.coins,
      amountEgp: pkg.egpPrice,
      maskedTarget: validation.maskedTarget,
      referenceCode,
      status: 'completed',
    },
  });
}

export async function handleReviewOrder(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!applyCorsHeaders(req, res)) return;
  if (!allowMethod(req, res, ['POST'])) return;
  if (!applyRateLimit(req, res, 'review_order', 30, 60_000)) return;
  const paymentsMode = getPaymentsMode();
  const ledger = getLedgerStore();

  const authUser = await verifyBearerUser(req);
  if (authUser === 'invalid') {
    sendJson(res, 401, { error: 'جلسة الدخول غير صالحة.' });
    return;
  }
  if (paymentsMode === 'live' && (!authUser || !isAdminUser(authUser))) {
    sendJson(res, 403, {
      error: 'مراجعة طلبات الشحن متاحة للمشرف فقط في الوضع الحقيقي.',
    });
    return;
  }

  const referenceCode = getQueryParam(req, 'referenceCode');
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(referenceCode)) {
    sendJson(res, 400, { error: 'الرقم المرجعي للطلب غير صالح.' });
    return;
  }

  const body = await readJsonBody<{ decision?: unknown }>(req);
  if (body === 'too_large' || body === 'invalid_json' || !body) {
    sendJson(res, 400, { error: 'بيانات القرار غير صالحة.' });
    return;
  }

  const decision = body.decision;
  if (decision !== 'approved' && decision !== 'rejected') {
    sendJson(res, 400, {
      error: 'القرار يجب أن يكون اعتماد (approved) أو رفض (rejected).',
    });
    return;
  }

  const result = await ledger.reviewManualTopUpOrder(
    referenceCode,
    decision,
    authUser?.email || 'demo_admin'
  );
  if (!result.ok) {
    const errRes = result as { status?: number; error?: string };
    sendJson(res, errRes.status ?? 400, { error: errRes.error ?? "Request failed" });
    return;
  }

  sendJson(res, 200, {
    ok: true,
    status: decision,
    order: result.order ?? { referenceCode, status: decision },
    ...(result.wallet ? { serverBalance: result.wallet } : {}),
  });
}

export async function handleCreatePayout(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!applyCorsHeaders(req, res)) return;
  if (!allowMethod(req, res, ['POST'])) return;
  if (!applyRateLimit(req, res, 'create_payout', 10, 60_000)) return;
  const paymentsMode = getPaymentsMode();
  const ledger = getLedgerStore();

  const authUser = await verifyBearerUser(req);
  if (authUser === 'invalid') {
    sendJson(res, 401, { error: 'جلسة الدخول غير صالحة.' });
    return;
  }
  if (paymentsMode === 'live' && !authUser) {
    sendJson(res, 401, { error: 'يرجى تسجيل الدخول لطلب سحب الأرباح.' });
    return;
  }
  if (paymentsMode === 'live' && !hasPaymobCredentials()) {
    sendJson(res, 503, {
      error: 'وضع السحب الحقيقي مفعّل لكن مفاتيح Paymob غير مضافة في إعدادات الخادم بعد.',
    });
    return;
  }
  if (paymentsMode === 'live' && ledger.mode === 'unconfigured') {
    sendJson(res, 503, {
      error: 'قاعدة بيانات دفتر القيود السحابية غير مهيأة لمعالجة السحب الحقيقي.',
    });
    return;
  }

  const body = await readJsonBody<{
    amountCoins?: unknown;
    availableCoins?: unknown;
    method?: unknown;
    destination?: unknown;
    holderName?: unknown;
    idempotencyKey?: unknown;
  }>(req);
  if (body === 'too_large' || body === 'invalid_json' || !body) {
    sendJson(res, 400, { error: 'بيانات طلب السحب غير صالحة.' });
    return;
  }

  if (!isValidPaymentMethod(body.method)) {
    sendJson(res, 400, {
      error: 'اختر وسيلة سحب صالحة (ميزة، اتصالات كاش، إنستا باي، أو فيزا).',
    });
    return;
  }

  // In live mode, never trust client-supplied availableCoins; the server LedgerStore is authoritative.
  const availableCoinsFallback =
    paymentsMode !== 'live' &&
    typeof body.availableCoins === 'number' &&
    Number.isFinite(body.availableCoins)
      ? Math.max(0, Math.floor(body.availableCoins))
      : undefined;

  const amountCheck = validatePayoutAmount(body.amountCoins, availableCoinsFallback);
  if (!amountCheck.valid) {
    sendJson(res, 400, { error: amountCheck.error });
    return;
  }
  const amountCoins = amountCheck.amountCoins;

  const rawIdempotencyKey =
    typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : '';
  if (rawIdempotencyKey && !/^[a-zA-Z0-9_-]{4,80}$/.test(rawIdempotencyKey)) {
    sendJson(res, 400, { error: 'مفتاح منع التكرار غير صالح.' });
    return;
  }

  const validation = validatePayoutInput({
    method: body.method,
    destination: typeof body.destination === 'string' ? body.destination : '',
    holderName: typeof body.holderName === 'string' ? body.holderName : undefined,
  });
  if (!validation.valid) {
    sendJson(res, 400, { error: validation.error });
    return;
  }

  const referenceCode = `NBD-PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const actor = authUser?.email || authUser?.uid || 'creator_demo';

  const result = await ledger.reservePayout({
    referenceCode,
    method: body.method,
    amountCoins,
    maskedTarget: validation.maskedTarget,
    idempotencyKey: rawIdempotencyKey || undefined,
    ownerUid: authUser?.uid,
    actor,
    enforceServerBalance: paymentsMode === 'live',
    clientAvailableCoinsFallback: availableCoinsFallback,
  });

  if (!result.ok) {
    const errRes = result as { status?: number; error?: string };
    sendJson(res, errRes.status ?? 400, { error: errRes.error ?? "Request failed" });
    return;
  }

  sendJson(res, 200, {
    ok: true,
    mode: paymentsMode,
    order: {
      kind: 'payout',
      method: result.order.method,
      amountCoins: result.order.amountCoins,
      amountEgp: result.order.amountEgp,
      maskedTarget: result.order.maskedTarget,
      referenceCode: result.order.referenceCode,
      idempotencyKey: result.order.idempotencyKey,
      status: result.order.status,
      clientStatus: result.order.clientStatus,
      auditLog: result.order.auditLog,
    },
    auditLog: result.order.auditLog,
    ...(result.wallet ? { serverBalance: result.wallet } : {}),
  });
}

export async function handleListPayouts(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!applyCorsHeaders(req, res)) return;
  if (!allowMethod(req, res, ['GET'])) return;
  const paymentsMode = getPaymentsMode();
  const ledger = getLedgerStore();

  const authUser = await verifyBearerUser(req);
  if (authUser === 'invalid') {
    sendJson(res, 401, { error: 'جلسة الدخول غير صالحة.' });
    return;
  }
  if (paymentsMode === 'live' && !authUser) {
    sendJson(res, 401, { error: 'يرجى تسجيل الدخول لعرض طلبات السحب.' });
    return;
  }

  const filterOwner =
    paymentsMode === 'live' && !isAdminUser(authUser) ? authUser?.uid : undefined;
  const payouts = await ledger.listPayouts({ ownerUid: filterOwner });
  sendJson(res, 200, {
    ok: true,
    mode: paymentsMode,
    ledgerStore: ledger.mode,
    payouts,
  });
}

export async function handleAdminOrders(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!applyCorsHeaders(req, res)) return;
  if (!allowMethod(req, res, ['GET'])) return;
  const paymentsMode = getPaymentsMode();
  const ledger = getLedgerStore();

  const authUser = await verifyBearerUser(req);
  if (authUser === 'invalid') {
    sendJson(res, 401, { error: 'جلسة الدخول غير صالحة.' });
    return;
  }
  if (paymentsMode === 'live' && (!authUser || !isAdminUser(authUser))) {
    sendJson(res, 403, { error: 'لوحة مراجعة المدفوعات متاحة للمشرف فقط.' });
    return;
  }

  const { topUpOrders, payouts, checkoutOrders } = await ledger.listAdminOrders();
  sendJson(res, 200, {
    ok: true,
    mode: paymentsMode,
    ledgerStore: ledger.mode,
    persisted: ledger.isPersistent,
    isAdmin: isAdminUser(authUser) || paymentsMode !== 'live',
    topUpOrders,
    payouts,
    checkoutOrders,
  });
}

export async function handleTransitionPayout(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!applyCorsHeaders(req, res)) return;
  if (!allowMethod(req, res, ['POST'])) return;
  if (!applyRateLimit(req, res, 'transition_payout', 30, 60_000)) return;
  const paymentsMode = getPaymentsMode();
  const ledger = getLedgerStore();

  const authUser = await verifyBearerUser(req);
  if (authUser === 'invalid') {
    sendJson(res, 401, { error: 'جلسة الدخول غير صالحة.' });
    return;
  }
  if (paymentsMode === 'live' && (!authUser || !isAdminUser(authUser))) {
    sendJson(res, 403, {
      error: 'اعتماد وصرف طلبات السحب يتم من خادم الإدارة فقط في الوضع الحقيقي.',
    });
    return;
  }

  const referenceCode = getQueryParam(req, 'referenceCode');
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(referenceCode)) {
    sendJson(res, 400, { error: 'الرقم المرجعي لطلب السحب غير صالح.' });
    return;
  }

  const body = await readJsonBody<{
    nextStatus?: unknown;
    currentStatus?: unknown;
    note?: unknown;
  }>(req);
  if (body === 'too_large' || body === 'invalid_json' || !body) {
    sendJson(res, 400, { error: 'بيانات تحديث الطلب غير صالحة.' });
    return;
  }

  const nextStatus = body.nextStatus;
  if (nextStatus !== 'approved' && nextStatus !== 'paid' && nextStatus !== 'rejected') {
    sendJson(res, 400, {
      error: 'الحالة المستهدفة يجب أن تكون approved أو paid أو rejected.',
    });
    return;
  }

  if (nextStatus === 'paid' && paymentsMode === 'live' && !hasPaymobCredentials()) {
    sendJson(res, 503, {
      error: 'تعذر تنفيذ الصرف الحقيقي: مفاتيح البوابة غير مهيأة على السيرفر.',
    });
    return;
  }

  const clientCurrentStatus: ServerPayoutStatus =
    body.currentStatus === 'approved'
      ? 'approved'
      : body.currentStatus === 'paid'
      ? 'paid'
      : body.currentStatus === 'rejected'
      ? 'rejected'
      : 'pending';

  const actor =
    authUser?.email || (nextStatus === 'paid' ? 'server_disbursement' : 'demo_admin');

  const result = await ledger.transitionPayout({
    referenceCode,
    nextStatus,
    clientCurrentStatus,
    actor,
    note: typeof body.note === 'string' ? body.note : undefined,
  });

  if (!result.ok) {
    const errRes = result as { status?: number; error?: string };
    sendJson(res, errRes.status ?? 400, { error: errRes.error ?? "Request failed" });
    return;
  }

  sendJson(res, 200, {
    ok: true,
    order: result.order ?? {
      referenceCode,
      status: nextStatus,
      clientStatus: nextStatus,
      disbursementRef: result.disbursementRef,
    },
    auditEntry: result.auditEntry,
    disbursementRef: result.disbursementRef,
    ...(result.wallet ? { serverBalance: result.wallet } : {}),
  });
}

export async function handlePaymobWebhook(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!applyCorsHeaders(req, res)) return;
  if (!allowMethod(req, res, ['POST'])) return;
  if (!applyRateLimit(req, res, 'paymob_webhook', 60, 60_000)) return;
  const paymentsMode = getPaymentsMode();
  if (paymentsMode !== 'live') {
    sendJson(res, 400, { error: 'Webhook disabled in demo mode' });
    return;
  }
  if (!hasPaymobCredentials() || !hasPaymobWebhookSecret()) {
    sendJson(res, 503, {
      error: 'Paymob credentials or HMAC secret missing in live mode',
    });
    return;
  }
  const ledger = getLedgerStore();
  if (ledger.mode === 'unconfigured') {
    sendJson(res, 503, { error: 'Cloud ledger store not configured for live webhook' });
    return;
  }

  const hmacSecret = (process.env.PAYMOB_HMAC_SECRET ?? '').trim();
  const receivedHmac = getQueryParam(req, 'hmac');
  const body = await readJsonBody<{ obj?: Record<string, unknown> }>(req);
  if (body === 'too_large' || body === 'invalid_json' || !body?.obj || !receivedHmac) {
    sendJson(res, 400, { error: 'Invalid webhook payload' });
    return;
  }

  const obj = body.obj;
  const orderObj = (obj.order ?? {}) as { id?: unknown; merchant_order_id?: unknown };
  const sourceData = (obj.source_data ?? {}) as {
    pan?: unknown;
    sub_type?: unknown;
    type?: unknown;
  };
  const concatenated = [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    orderObj.id,
    obj.owner,
    obj.pending,
    sourceData.pan,
    sourceData.sub_type,
    sourceData.type,
    obj.success,
  ]
    .map((v) => String(v ?? ''))
    .join('');

  const expectedHmac = crypto
    .createHmac('sha512', hmacSecret)
    .update(concatenated)
    .digest('hex');

  const receivedBuf = Buffer.from(receivedHmac, 'utf8');
  const expectedBuf = Buffer.from(expectedHmac, 'utf8');
  if (
    receivedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(receivedBuf, expectedBuf)
  ) {
    sendJson(res, 403, { error: 'Invalid HMAC signature' });
    return;
  }

  const merchantOrderId = String(orderObj.merchant_order_id ?? '').trim();
  const paidAmountCents = Number(obj.amount_cents ?? 0);
  const success = obj.success === true || String(obj.success) === 'true';

  if (merchantOrderId) {
    const result = await ledger.completeCheckoutOrderByWebhook({
      merchantOrderId,
      providerTxId: String(obj.id ?? ''),
      paidAmountCents,
      success,
    });
    if (!result.ok) {
      const errRes = result as { status?: number; error?: string };
    sendJson(res, errRes.status ?? 400, { error: errRes.error ?? "Request failed" });
      return;
    }
    sendJson(res, 200, {
      ok: true,
      alreadyProcessed: result.alreadyProcessed,
      status: result.order.status,
    });
    return;
  }

  sendJson(res, 200, { ok: true });
}

async function uploadBufferToCloudinary(
  buffer: Buffer,
  fileName: string,
  isAudioOrVideo: boolean
): Promise<string | null> {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME ?? '').trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY ?? '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET ?? '').trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'nabd-media';
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)]);
  formData.append('file', blob, fileName);
  formData.append('api_key', apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('signature', signature);
  formData.append('folder', folder);

  const resourceType = isAudioOrVideo ? 'auto' : 'image';
  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Cloudinary upload failed (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as { secure_url?: string };
  return data.secure_url ?? null;
}

export async function handleMediaUpload(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!applyCorsHeaders(req, res)) return;
  if (!allowMethod(req, res, ['POST'])) return;
  if (!applyRateLimit(req, res, 'media_upload', 15, 60_000)) return;
  const authUser = await verifyBearerUser(req);
  if (authUser === 'invalid') {
    sendJson(res, 401, { error: 'جلسة الدخول غير صالحة لرفع الملف.' });
    return;
  }

  const hasCloudinary =
    Boolean((process.env.CLOUDINARY_CLOUD_NAME ?? '').trim()) &&
    Boolean((process.env.CLOUDINARY_API_KEY ?? '').trim()) &&
    Boolean((process.env.CLOUDINARY_API_SECRET ?? '').trim());

  if (!hasCloudinary && !isLocalMediaAllowed()) {
    sendJson(res, 503, {
      error:
        'الرفع على القرص المحلي معطّل في بيئة الإنتاج. فعّل Cloudinary عبر متغيرات البيئة.',
    });
    return;
  }

  const rawContentType = req.headers['content-type'];
  const contentType = String(Array.isArray(rawContentType) ? rawContentType[0] : rawContentType ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  const ext = MEDIA_EXT_MAP[contentType];
  if (!ext) {
    sendJson(res, 400, {
      error: 'صيغة الملف غير مدعومة. المسموح: JPG, PNG, WebP, MP4, WebM, MP3, WAV, OGG, M4A, AAC.',
    });
    return;
  }

  const isAudioUpload = contentType.startsWith('audio/');
  const maxBytes = isAudioUpload ? MAX_AUDIO_BYTES : MAX_MEDIA_BYTES;
  const rawBody = await readRawBody(req, maxBytes);
  if (rawBody === 'too_large') {
    sendJson(res, 413, {
      error: isAudioUpload
        ? 'حجم المقطع الصوتي يتجاوز الحد الأقصى المسموح (5MB).'
        : 'حجم الملف يتجاوز الحد الأقصى المسموح (20MB).',
    });
    return;
  }
  if (!rawBody || rawBody.length === 0) {
    sendJson(res, 400, { error: 'الملف المرفوع فارغ.' });
    return;
  }

  const fileName = `${crypto.randomUUID()}.${ext}`;
  const isVideoOrAudio = contentType.startsWith('video/') || isAudioUpload;

  if (hasCloudinary) {
    try {
      const cloudUrl = await uploadBufferToCloudinary(rawBody, fileName, isVideoOrAudio);
      if (cloudUrl) {
        sendJson(res, 200, {
          ok: true,
          mediaUrl: cloudUrl,
        });
        return;
      }
    } catch (err) {
      console.error('Cloudinary upload error:', err);
      sendJson(res, 502, { error: 'تعذر رفع الملف إلى Cloudinary.' });
      return;
    }
  }

  const mediaDir = getLocalMediaDir();
  fs.mkdirSync(mediaDir, { recursive: true });
  const targetPath = path.resolve(mediaDir, fileName);
  if (!targetPath.startsWith(mediaDir + path.sep)) {
    sendJson(res, 400, { error: 'مسار غير صالح.' });
    return;
  }

  await fs.promises.writeFile(targetPath, rawBody);
  sendJson(res, 200, {
    ok: true,
    mediaUrl: `/api/media/${fileName}`,
  });
}

export async function handleMediaRead(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!allowMethod(req, res, ['GET'])) return;
  if (!isLocalMediaAllowed()) {
    sendJson(res, 404, {
      error: 'تخزين الميديا المحلي غير متاح في بيئة الإنتاج. استخدم روابط Cloudinary أو Cloudflare R2.',
    });
    return;
  }

  const fileName = getQueryParam(req, 'fileName');
  if (!/^[a-f0-9-]+\.(jpg|png|webp|mp4|webm|mp3|wav|ogg|m4a|aac|weba)$/.test(fileName)) {
    sendJson(res, 400, { error: 'اسم ملف غير صالح.' });
    return;
  }
  const mediaDir = getLocalMediaDir();
  const targetPath = path.resolve(mediaDir, fileName);
  if (!targetPath.startsWith(mediaDir + path.sep) || !fs.existsSync(targetPath)) {
    sendJson(res, 404, { error: 'الملف غير موجود.' });
    return;
  }

  if (typeof res.sendFile === 'function') {
    res.sendFile(targetPath);
    return;
  }

  const ext = path.extname(fileName).toLowerCase();
  const mimeByExt: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.m4a': 'audio/mp4',
    '.aac': 'audio/aac',
    '.weba': 'audio/webm',
  };
  res.statusCode = 200;
  res.setHeader('Content-Type', mimeByExt[ext] ?? 'application/octet-stream');
  fs.createReadStream(targetPath).pipe(res);
}

export async function handleAudioCatalog(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (!applyCorsHeaders(req, res)) return;
  if (!allowMethod(req, res, ['GET'])) return;

  const remoteUrl = (process.env.AUDIO_CATALOG_URL ?? '').trim();
  if (remoteUrl) {
    try {
      const parsed = new URL(remoteUrl);
      if (parsed.protocol === 'https:') {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        try {
          const remoteRes = await fetch(parsed.toString(), {
            signal: controller.signal,
            headers: { Accept: 'application/json' },
          });
          if (remoteRes.ok) {
            const payload = (await remoteRes.json()) as {
              updatedAt?: string;
              tracks?: unknown[];
            };
            if (Array.isArray(payload.tracks) && payload.tracks.length > 0) {
              sendJson(res, 200, {
                ok: true,
                mode: 'remote',
                updatedAt:
                  typeof payload.updatedAt === 'string'
                    ? payload.updatedAt
                    : new Date().toISOString(),
                tracks: payload.tracks,
              });
              return;
            }
          }
        } finally {
          clearTimeout(timer);
        }
      }
    } catch {
      // Fall back gracefully to bundled demo JSON catalog
    }
  }

  try {
    const catalogPath = path.resolve(process.cwd(), 'public', 'audio', 'catalog.json');
    const raw = await fs.promises.readFile(catalogPath, 'utf8');
    const parsed = JSON.parse(raw) as { updatedAt?: string; tracks?: unknown[] };
    sendJson(res, 200, {
      ok: true,
      mode: 'demo',
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      tracks: Array.isArray(parsed.tracks) ? parsed.tracks : [],
    });
  } catch {
    sendJson(res, 200, {
      ok: true,
      mode: 'demo',
      updatedAt: new Date().toISOString(),
      tracks: [],
    });
  }
}
