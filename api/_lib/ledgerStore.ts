import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  canTransitionPayoutStatus,
  coinsToPayoutEgp,
  type PaymentMethodId,
  type ServerPayoutStatus,
} from '../../src/utils/paymentEngine';
import { getPaymentsMode, isServerlessProductionEnv } from './http';

export type LedgerStoreMode =
  | 'local_file'
  | 'supabase'
  | 'upstash_redis'
  | 'memory_demo'
  | 'unconfigured';

export interface ManualReviewOrder {
  referenceCode: string;
  method: 'etisalat_cash';
  amountCoins: number;
  amountEgp: number;
  maskedTarget: string;
  receiptRef?: string;
  ownerUid?: string;
  status: 'pending_review' | 'approved' | 'rejected';
  createdAtIso: string;
  reviewedBy?: string;
  reviewedAtIso?: string;
}

export interface ServerPayoutAuditEntry {
  id: string;
  payoutId: string;
  fromStatus: string;
  toStatus: string;
  actor: string;
  note: string;
  timestampIso: string;
}

export interface ServerPayoutOrder {
  referenceCode: string;
  kind: 'payout';
  method: PaymentMethodId;
  amountCoins: number;
  amountEgp: number;
  maskedTarget: string;
  idempotencyKey?: string;
  ownerUid?: string;
  status: ServerPayoutStatus;
  clientStatus: 'pending_payout' | 'approved' | 'paid' | 'rejected';
  disbursementRef?: string;
  auditLog: ServerPayoutAuditEntry[];
  createdAtIso: string;
}

export interface ServerCheckoutOrder {
  referenceCode: string;
  providerOrderId?: string;
  providerTxId?: string;
  method: PaymentMethodId;
  amountCoins: number;
  amountEgp: number;
  maskedTarget: string;
  ownerUid?: string;
  status: 'pending_redirect' | 'completed' | 'failed';
  createdAtIso: string;
  completedAtIso?: string;
}

export interface ServerWalletBalance {
  uid: string;
  viewerCoins: number;
  creatorAvailableCoins: number;
  creatorReservedCoins: number;
  creatorWithdrawnCoins: number;
  updatedAtIso: string;
}

export interface ReservePayoutParams {
  referenceCode: string;
  method: PaymentMethodId;
  amountCoins: number;
  maskedTarget: string;
  idempotencyKey?: string;
  ownerUid?: string;
  actor: string;
  enforceServerBalance: boolean;
  clientAvailableCoinsFallback?: number;
}

export type ReservePayoutResult =
  | { ok: true; order: ServerPayoutOrder; wallet?: ServerWalletBalance }
  | { ok: false; status: number; error: string };

export type TransitionPayoutResult =
  | {
      ok: true;
      order: ServerPayoutOrder | null;
      auditEntry: ServerPayoutAuditEntry;
      disbursementRef?: string;
      wallet?: ServerWalletBalance;
    }
  | { ok: false; status: number; error: string };

export type ReviewTopUpResult =
  | { ok: true; order: ManualReviewOrder | null; wallet?: ServerWalletBalance }
  | { ok: false; status: number; error: string };

export type WebhookCompleteResult =
  | { ok: true; alreadyProcessed: boolean; order: ServerCheckoutOrder; wallet?: ServerWalletBalance }
  | { ok: false; status: number; error: string };

export interface LedgerStore {
  readonly mode: LedgerStoreMode;
  readonly isPersistent: boolean;
  getWalletBalance(uid: string): Promise<ServerWalletBalance | null>;
  saveManualTopUpOrder(order: ManualReviewOrder): Promise<void>;
  getManualTopUpOrder(referenceCode: string): Promise<ManualReviewOrder | null>;
  reviewManualTopUpOrder(
    referenceCode: string,
    decision: 'approved' | 'rejected',
    reviewerEmail: string
  ): Promise<ReviewTopUpResult>;
  saveCheckoutOrder(order: ServerCheckoutOrder): Promise<void>;
  completeCheckoutOrderByWebhook(params: {
    merchantOrderId: string;
    providerTxId: string;
    paidAmountCents: number;
    success: boolean;
  }): Promise<WebhookCompleteResult>;
  reservePayout(params: ReservePayoutParams): Promise<ReservePayoutResult>;
  transitionPayout(params: {
    referenceCode: string;
    nextStatus: 'approved' | 'paid' | 'rejected';
    clientCurrentStatus?: ServerPayoutStatus;
    actor: string;
    note?: string;
    disbursementRef?: string;
  }): Promise<TransitionPayoutResult>;
  listPayouts(options?: { ownerUid?: string }): Promise<ServerPayoutOrder[]>;
  listAdminOrders(): Promise<{
    topUpOrders: ManualReviewOrder[];
    payouts: ServerPayoutOrder[];
    checkoutOrders: ServerCheckoutOrder[];
  }>;
}

export function resolveLedgerStoreMode(
  env: Record<string, string | undefined> = process.env
): LedgerStoreMode {
  const isProdLike = isServerlessProductionEnv(env);
  const paymentsMode = getPaymentsMode(env);
  const explicit = (env.LEDGER_STORE ?? '').trim().toLowerCase();

  const hasSupabase = Boolean(
    (env.SUPABASE_URL ?? '').trim() && (env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim()
  );
  const hasUpstash = Boolean(
    (env.UPSTASH_REDIS_REST_URL ?? '').trim() &&
      (env.UPSTASH_REDIS_REST_TOKEN ?? '').trim()
  );

  if (explicit === 'supabase') {
    return hasSupabase ? 'supabase' : 'unconfigured';
  }
  if (explicit === 'upstash_redis' || explicit === 'redis' || explicit === 'kv') {
    return hasUpstash ? 'upstash_redis' : 'unconfigured';
  }
  if (explicit === 'local_file') {
    if (isProdLike) {
      return paymentsMode === 'live' ? 'unconfigured' : 'memory_demo';
    }
    return 'local_file';
  }
  if (explicit === 'memory_demo') {
    return paymentsMode === 'live' ? 'unconfigured' : 'memory_demo';
  }

  if (hasSupabase) return 'supabase';
  if (hasUpstash) return 'upstash_redis';
  if (isProdLike) {
    return paymentsMode === 'live' ? 'unconfigured' : 'memory_demo';
  }
  return 'local_file';
}

interface PersistedLedgerSnapshot {
  version: 2;
  wallets: ServerWalletBalance[];
  manualReviewOrders: ManualReviewOrder[];
  payoutLedger: ServerPayoutOrder[];
  checkoutOrders: ServerCheckoutOrder[];
  payoutIdempotencyKeys: string[];
}

function emptySnapshot(): PersistedLedgerSnapshot {
  return {
    version: 2,
    wallets: [],
    manualReviewOrders: [],
    payoutLedger: [],
    checkoutOrders: [],
    payoutIdempotencyKeys: [],
  };
}

function ensureWallet(map: Map<string, ServerWalletBalance>, uid: string): ServerWalletBalance {
  const existing = map.get(uid);
  if (existing) return existing;
  const fresh: ServerWalletBalance = {
    uid,
    viewerCoins: 0,
    creatorAvailableCoins: 0,
    creatorReservedCoins: 0,
    creatorWithdrawnCoins: 0,
    updatedAtIso: new Date().toISOString(),
  };
  map.set(uid, fresh);
  return fresh;
}

function buildAuditEntry(
  payoutId: string,
  fromStatus: string,
  toStatus: string,
  actor: string,
  note: string,
  timestampIso: string
): ServerPayoutAuditEntry {
  return {
    id: `aud_${crypto.randomBytes(4).toString('hex')}`,
    payoutId,
    fromStatus,
    toStatus,
    actor,
    note,
    timestampIso,
  };
}

function createDefaultTransitionNote(
  nextStatus: 'approved' | 'paid' | 'rejected',
  disbursementRef?: string,
  customNote?: string
): string {
  if (customNote && customNote.trim().length > 0) {
    return customNote.trim().slice(0, 180);
  }
  if (nextStatus === 'approved') {
    return 'تم فحص الرصيد والبيانات واعتماد طلب السحب من الخادم.';
  }
  if (nextStatus === 'paid') {
    return `تم تنفيذ الصرف الفعلي من السيرفر بمرجع ${disbursementRef}.`;
  }
  return 'تم رفض طلب السحب وفك حجز العملات إلى رصيد المبدع.';
}

/**
 * In-memory ledger engine backing both `local_file` (dev disk snapshot)
 * and `memory_demo` (stateless Vercel demo mode without local disk writes).
 */
export function createSnapshotLedgerStore(options: {
  mode: 'local_file' | 'memory_demo';
  filePath?: string;
}): LedgerStore {
  const wallets = new Map<string, ServerWalletBalance>();
  const manualReviewOrders = new Map<string, ManualReviewOrder>();
  const payoutLedger = new Map<string, ServerPayoutOrder>();
  const checkoutOrders = new Map<string, ServerCheckoutOrder>();
  const payoutIdempotencySet = new Set<string>();

  const useDisk = options.mode === 'local_file';
  const ledgerDir = useDisk
    ? path.dirname(path.resolve(options.filePath ?? path.resolve(process.cwd(), '.nabd-data', 'payments-ledger.json')))
    : '';
  const ledgerPath = useDisk
    ? path.resolve(options.filePath ?? path.resolve(process.cwd(), '.nabd-data', 'payments-ledger.json'))
    : '';

  const loadFromDisk = () => {
    if (!useDisk || !ledgerPath.startsWith(ledgerDir + path.sep)) return;
    try {
      fs.mkdirSync(ledgerDir, { recursive: true });
      if (!fs.existsSync(ledgerPath)) return;
      const parsed = JSON.parse(fs.readFileSync(ledgerPath, 'utf8')) as Partial<PersistedLedgerSnapshot>;
      if (Array.isArray(parsed.wallets)) {
        for (const w of parsed.wallets) {
          if (w && typeof w.uid === 'string') wallets.set(w.uid, w);
        }
      }
      if (Array.isArray(parsed.manualReviewOrders)) {
        for (const o of parsed.manualReviewOrders) {
          if (o && typeof o.referenceCode === 'string') {
            manualReviewOrders.set(o.referenceCode, o);
          }
        }
      }
      if (Array.isArray(parsed.payoutLedger)) {
        for (const p of parsed.payoutLedger) {
          if (p && typeof p.referenceCode === 'string') {
            payoutLedger.set(p.referenceCode, p);
          }
        }
      }
      if (Array.isArray(parsed.checkoutOrders)) {
        for (const c of parsed.checkoutOrders) {
          if (c && typeof c.referenceCode === 'string') {
            checkoutOrders.set(c.referenceCode, c);
          }
        }
      }
      if (Array.isArray(parsed.payoutIdempotencyKeys)) {
        for (const key of parsed.payoutIdempotencyKeys) {
          if (typeof key === 'string' && key.length >= 4) {
            payoutIdempotencySet.add(key);
          }
        }
      }
    } catch {
      // Keep empty snapshot if file is unreadable
    }
  };

  const saveToDisk = () => {
    if (!useDisk || !ledgerPath.startsWith(ledgerDir + path.sep)) return;
    const payload: PersistedLedgerSnapshot = {
      version: 2,
      wallets: Array.from(wallets.values()).slice(-500),
      manualReviewOrders: Array.from(manualReviewOrders.values()).slice(-200),
      payoutLedger: Array.from(payoutLedger.values()).slice(-200),
      checkoutOrders: Array.from(checkoutOrders.values()).slice(-300),
      payoutIdempotencyKeys: Array.from(payoutIdempotencySet.values()).slice(-400),
    };
    const tmpPath = path.resolve(ledgerDir, `payments-ledger.${process.pid}.${Date.now()}.tmp`);
    if (!tmpPath.startsWith(ledgerDir + path.sep)) return;
    try {
      fs.mkdirSync(ledgerDir, { recursive: true });
      fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
      fs.renameSync(tmpPath, ledgerPath);
    } catch {
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {
        // Ignore cleanup failure
      }
    }
  };

  loadFromDisk();

  return {
    mode: options.mode,
    isPersistent: useDisk,

    async getWalletBalance(uid) {
      return wallets.get(uid) ?? null;
    },

    async saveManualTopUpOrder(order) {
      manualReviewOrders.set(order.referenceCode, order);
      saveToDisk();
    },

    async getManualTopUpOrder(referenceCode) {
      return manualReviewOrders.get(referenceCode) ?? null;
    },

    async reviewManualTopUpOrder(referenceCode, decision, reviewerEmail) {
      const existing = manualReviewOrders.get(referenceCode);
      if (!existing) {
        return { ok: true, order: null };
      }
      if (existing.status !== 'pending_review') {
        return { ok: false, status: 409, error: 'تمت مراجعة هذا الطلب مسبقاً.' };
      }
      existing.status = decision;
      existing.reviewedBy = reviewerEmail;
      existing.reviewedAtIso = new Date().toISOString();
      manualReviewOrders.set(referenceCode, existing);

      let updatedWallet: ServerWalletBalance | undefined;
      if (decision === 'approved' && existing.ownerUid) {
        const w = ensureWallet(wallets, existing.ownerUid);
        w.viewerCoins = Math.max(0, Math.floor(w.viewerCoins + existing.amountCoins));
        w.updatedAtIso = new Date().toISOString();
        wallets.set(existing.ownerUid, w);
        updatedWallet = w;
      }

      saveToDisk();
      return { ok: true, order: existing, wallet: updatedWallet };
    },

    async saveCheckoutOrder(order) {
      checkoutOrders.set(order.referenceCode, order);
      saveToDisk();
    },

    async completeCheckoutOrderByWebhook({
      merchantOrderId,
      providerTxId,
      paidAmountCents,
      success,
    }) {
      const existing = checkoutOrders.get(merchantOrderId);
      if (!existing) {
        return { ok: false, status: 404, error: 'Checkout order not found in ledger' };
      }
      if (existing.status === 'completed') {
        return {
          ok: true,
          alreadyProcessed: true,
          order: existing,
          wallet: existing.ownerUid ? wallets.get(existing.ownerUid) : undefined,
        };
      }
      const expectedCents = Math.round(existing.amountEgp * 100);
      if (paidAmountCents !== expectedCents) {
        return { ok: false, status: 400, error: 'Paid amount mismatch' };
      }

      existing.providerTxId = providerTxId;
      existing.completedAtIso = new Date().toISOString();
      if (!success) {
        existing.status = 'failed';
        checkoutOrders.set(merchantOrderId, existing);
        saveToDisk();
        return { ok: true, alreadyProcessed: false, order: existing };
      }

      existing.status = 'completed';
      checkoutOrders.set(merchantOrderId, existing);

      let updatedWallet: ServerWalletBalance | undefined;
      if (existing.ownerUid) {
        const w = ensureWallet(wallets, existing.ownerUid);
        w.viewerCoins = Math.max(0, Math.floor(w.viewerCoins + existing.amountCoins));
        w.updatedAtIso = new Date().toISOString();
        wallets.set(existing.ownerUid, w);
        updatedWallet = w;
      }

      saveToDisk();
      return {
        ok: true,
        alreadyProcessed: false,
        order: existing,
        wallet: updatedWallet,
      };
    },

    async reservePayout(params) {
      if (params.idempotencyKey && payoutIdempotencySet.has(params.idempotencyKey)) {
        return {
          ok: false,
          status: 409,
          error: 'طلب سحب مكرر: تم إرسال هذا الطلب مسبقاً.',
        };
      }

      for (const existing of payoutLedger.values()) {
        if (
          existing.status === 'pending' &&
          existing.maskedTarget === params.maskedTarget &&
          existing.amountCoins === params.amountCoins &&
          (!params.ownerUid || !existing.ownerUid || existing.ownerUid === params.ownerUid)
        ) {
          return {
            ok: false,
            status: 409,
            error: 'يوجد طلب سحب معلق بالفعل بنفس المبلغ والمحفظة.',
          };
        }
      }

      let updatedWallet: ServerWalletBalance | undefined;
      if (params.enforceServerBalance) {
        if (!params.ownerUid) {
          return {
            ok: false,
            status: 401,
            error: 'يرجى تسجيل الدخول للتحقق من الرصيد على السيرفر.',
          };
        }
        const w = wallets.get(params.ownerUid);
        if (!w || w.creatorAvailableCoins < params.amountCoins) {
          return {
            ok: false,
            status: 400,
            error: 'رصيد الأرباح المتاح في قاعدة بيانات الخادم غير كافٍ لإتمام هذا السحب.',
          };
        }
        w.creatorAvailableCoins = Math.max(0, Math.floor(w.creatorAvailableCoins - params.amountCoins));
        w.creatorReservedCoins = Math.max(0, Math.floor(w.creatorReservedCoins + params.amountCoins));
        w.updatedAtIso = new Date().toISOString();
        wallets.set(params.ownerUid, w);
        updatedWallet = w;
      }

      const amountEgp = coinsToPayoutEgp(params.amountCoins);
      const nowIso = new Date().toISOString();
      const initialAudit = buildAuditEntry(
        params.referenceCode,
        'created',
        'pending',
        params.actor,
        `تم حجز ${params.amountCoins} عملة (${amountEgp} ج.م) بحالة pending_payout عبر ${params.maskedTarget}.`,
        nowIso
      );

      const serverOrder: ServerPayoutOrder = {
        referenceCode: params.referenceCode,
        kind: 'payout',
        method: params.method,
        amountCoins: params.amountCoins,
        amountEgp,
        maskedTarget: params.maskedTarget,
        idempotencyKey: params.idempotencyKey || undefined,
        ownerUid: params.ownerUid,
        status: 'pending',
        clientStatus: 'pending_payout',
        auditLog: [initialAudit],
        createdAtIso: nowIso,
      };

      payoutLedger.set(params.referenceCode, serverOrder);
      if (params.idempotencyKey) {
        payoutIdempotencySet.add(params.idempotencyKey);
      }
      saveToDisk();

      return { ok: true, order: serverOrder, wallet: updatedWallet };
    },

    async transitionPayout(params) {
      const existing = payoutLedger.get(params.referenceCode);
      const currentStatus: ServerPayoutStatus = existing
        ? existing.status
        : params.clientCurrentStatus ?? 'pending';

      if (!canTransitionPayoutStatus(currentStatus, params.nextStatus)) {
        return {
          ok: false,
          status: 409,
          error: `انتقال غير مسموح به من الحالة (${currentStatus}) إلى (${params.nextStatus}).`,
        };
      }

      const nowIso = new Date().toISOString();
      const disbursementRef =
        params.nextStatus === 'paid'
          ? params.disbursementRef ||
            `SRV-DISB-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
          : existing?.disbursementRef;

      const auditEntry = buildAuditEntry(
        params.referenceCode,
        currentStatus,
        params.nextStatus,
        params.actor,
        createDefaultTransitionNote(params.nextStatus, disbursementRef, params.note),
        nowIso
      );

      if (!existing) {
        return {
          ok: true,
          order: null,
          auditEntry,
          disbursementRef,
        };
      }

      existing.status = params.nextStatus;
      existing.clientStatus = params.nextStatus;
      existing.disbursementRef = disbursementRef;
      existing.auditLog = [...existing.auditLog, auditEntry];
      payoutLedger.set(params.referenceCode, existing);

      let updatedWallet: ServerWalletBalance | undefined;
      if (existing.ownerUid) {
        const w = wallets.get(existing.ownerUid);
        if (w) {
          if (params.nextStatus === 'paid') {
            w.creatorReservedCoins = Math.max(0, Math.floor(w.creatorReservedCoins - existing.amountCoins));
            w.creatorWithdrawnCoins = Math.max(0, Math.floor(w.creatorWithdrawnCoins + existing.amountCoins));
            w.updatedAtIso = nowIso;
            wallets.set(existing.ownerUid, w);
            updatedWallet = w;
          } else if (params.nextStatus === 'rejected') {
            w.creatorReservedCoins = Math.max(0, Math.floor(w.creatorReservedCoins - existing.amountCoins));
            w.creatorAvailableCoins = Math.max(0, Math.floor(w.creatorAvailableCoins + existing.amountCoins));
            w.updatedAtIso = nowIso;
            wallets.set(existing.ownerUid, w);
            updatedWallet = w;
          }
        }
      }

      saveToDisk();
      return {
        ok: true,
        order: existing,
        auditEntry,
        disbursementRef,
        wallet: updatedWallet,
      };
    },

    async listPayouts(options) {
      const items = Array.from(payoutLedger.values()).filter((item) => {
        if (!options?.ownerUid) return true;
        return item.ownerUid === options.ownerUid;
      });
      return items.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    },

    async listAdminOrders() {
      return {
        topUpOrders: Array.from(manualReviewOrders.values()).sort((a, b) =>
          b.createdAtIso.localeCompare(a.createdAtIso)
        ),
        payouts: Array.from(payoutLedger.values()).sort((a, b) =>
          b.createdAtIso.localeCompare(a.createdAtIso)
        ),
        checkoutOrders: Array.from(checkoutOrders.values()).sort((a, b) =>
          b.createdAtIso.localeCompare(a.createdAtIso)
        ),
      };
    },
  };
}

/**
 * Cloud REST adapter backed by Supabase PostgreSQL (service_role key kept server-side only).
 * Expected tables:
 * - nabd_wallets (uid PK, viewer_coins, creator_available_coins, creator_reserved_coins, creator_withdrawn_coins, updated_at)
 * - nabd_manual_orders (reference_code PK, payload jsonb, status text, owner_uid text, created_at timestamptz)
 * - nabd_payout_orders (reference_code PK, payload jsonb, status text, owner_uid text, idempotency_key text UNIQUE, created_at timestamptz)
 * - nabd_checkout_orders (reference_code PK, payload jsonb, status text, owner_uid text, created_at timestamptz)
 */
export function createSupabaseRestLedgerStore(env: {
  url: string;
  serviceRoleKey: string;
}): LedgerStore {
  const baseUrl = env.url.trim().replace(/\/+$/, '');
  const headers = (extra?: Record<string, string>): Record<string, string> => ({
    apikey: env.serviceRoleKey,
    Authorization: `Bearer ${env.serviceRoleKey}`,
    'Content-Type': 'application/json',
    ...extra,
  });

  const restFetch = async (pathWithQuery: string, init?: RequestInit) => {
    const resp = await fetch(`${baseUrl}/rest/v1/${pathWithQuery}`, {
      ...init,
      headers: headers(init?.headers as Record<string, string> | undefined),
    });
    return resp;
  };

  const mapWalletRow = (row: Record<string, unknown>): ServerWalletBalance => ({
    uid: String(row.uid ?? ''),
    viewerCoins: Math.max(0, Math.floor(Number(row.viewer_coins ?? 0))),
    creatorAvailableCoins: Math.max(0, Math.floor(Number(row.creator_available_coins ?? 0))),
    creatorReservedCoins: Math.max(0, Math.floor(Number(row.creator_reserved_coins ?? 0))),
    creatorWithdrawnCoins: Math.max(0, Math.floor(Number(row.creator_withdrawn_coins ?? 0))),
    updatedAtIso: String(row.updated_at ?? new Date().toISOString()),
  });

  const getWalletBalance = async (uid: string): Promise<ServerWalletBalance | null> => {
    const res = await restFetch(`nabd_wallets?uid=eq.${encodeURIComponent(uid)}&select=*&limit=1`);
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    return rows[0] ? mapWalletRow(rows[0]) : null;
  };

  const upsertWallet = async (wallet: ServerWalletBalance): Promise<ServerWalletBalance> => {
    const res = await restFetch('nabd_wallets', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify({
        uid: wallet.uid,
        viewer_coins: wallet.viewerCoins,
        creator_available_coins: wallet.creatorAvailableCoins,
        creator_reserved_coins: wallet.creatorReservedCoins,
        creator_withdrawn_coins: wallet.creatorWithdrawnCoins,
        updated_at: wallet.updatedAtIso,
      }),
    });
    if (!res.ok) {
      throw new Error('تعذر تحديث رصيد المحفظة في Supabase.');
    }
    const rows = (await res.json()) as Array<Record<string, unknown>>;
    return rows[0] ? mapWalletRow(rows[0]) : wallet;
  };

  return {
    mode: 'supabase',
    isPersistent: true,
    getWalletBalance,

    async saveManualTopUpOrder(order) {
      const res = await restFetch('nabd_manual_orders', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          reference_code: order.referenceCode,
          owner_uid: order.ownerUid ?? null,
          status: order.status,
          payload: order,
          created_at: order.createdAtIso,
        }),
      });
      if (!res.ok) throw new Error('تعذر حفظ طلب الشحن اليدوي في قاعدة البيانات.');
    },

    async getManualTopUpOrder(referenceCode) {
      const res = await restFetch(
        `nabd_manual_orders?reference_code=eq.${encodeURIComponent(referenceCode)}&select=payload&limit=1`
      );
      if (!res.ok) return null;
      const rows = (await res.json()) as Array<{ payload?: ManualReviewOrder }>;
      return rows[0]?.payload ?? null;
    },

    async reviewManualTopUpOrder(referenceCode, decision, reviewerEmail) {
      const existing = await this.getManualTopUpOrder(referenceCode);
      if (!existing) return { ok: true, order: null };
      if (existing.status !== 'pending_review') {
        return { ok: false, status: 409, error: 'تمت مراجعة هذا الطلب مسبقاً.' };
      }
      const updated: ManualReviewOrder = {
        ...existing,
        status: decision,
        reviewedBy: reviewerEmail,
        reviewedAtIso: new Date().toISOString(),
      };
      const patchRes = await restFetch(
        `nabd_manual_orders?reference_code=eq.${encodeURIComponent(referenceCode)}&status=eq.pending_review`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ status: decision, payload: updated }),
        }
      );
      if (!patchRes.ok) {
        return { ok: false, status: 500, error: 'تعذر تحديث حالة طلب الشحن في قاعدة البيانات.' };
      }
      const patchedRows = (await patchRes.json()) as Array<unknown>;
      if (patchedRows.length === 0) {
        return { ok: false, status: 409, error: 'تمت مراجعة هذا الطلب مسبقاً.' };
      }

      let wallet: ServerWalletBalance | undefined;
      if (decision === 'approved' && existing.ownerUid) {
        const current = (await getWalletBalance(existing.ownerUid)) ?? {
          uid: existing.ownerUid,
          viewerCoins: 0,
          creatorAvailableCoins: 0,
          creatorReservedCoins: 0,
          creatorWithdrawnCoins: 0,
          updatedAtIso: new Date().toISOString(),
        };
        wallet = await upsertWallet({
          ...current,
          viewerCoins: current.viewerCoins + existing.amountCoins,
          updatedAtIso: new Date().toISOString(),
        });
      }
      return { ok: true, order: updated, wallet };
    },

    async saveCheckoutOrder(order) {
      const res = await restFetch('nabd_checkout_orders', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates' },
        body: JSON.stringify({
          reference_code: order.referenceCode,
          owner_uid: order.ownerUid ?? null,
          status: order.status,
          payload: order,
          created_at: order.createdAtIso,
        }),
      });
      if (!res.ok) throw new Error('تعذر تسجيل طلب الدفع في قاعدة البيانات.');
    },

    async completeCheckoutOrderByWebhook({
      merchantOrderId,
      providerTxId,
      paidAmountCents,
      success,
    }) {
      const res = await restFetch(
        `nabd_checkout_orders?reference_code=eq.${encodeURIComponent(merchantOrderId)}&select=payload&limit=1`
      );
      if (!res.ok) {
        return { ok: false, status: 503, error: 'Database unavailable' };
      }
      const rows = (await res.json()) as Array<{ payload?: ServerCheckoutOrder }>;
      const existing = rows[0]?.payload;
      if (!existing) {
        return { ok: false, status: 404, error: 'Checkout order not found' };
      }
      if (existing.status === 'completed') {
        return {
          ok: true,
          alreadyProcessed: true,
          order: existing,
          wallet: existing.ownerUid ? (await getWalletBalance(existing.ownerUid)) ?? undefined : undefined,
        };
      }
      if (paidAmountCents !== Math.round(existing.amountEgp * 100)) {
        return { ok: false, status: 400, error: 'Paid amount mismatch' };
      }
      const nextStatus: ServerCheckoutOrder['status'] = success ? 'completed' : 'failed';
      const updated: ServerCheckoutOrder = {
        ...existing,
        providerTxId,
        status: nextStatus,
        completedAtIso: new Date().toISOString(),
      };
      const patchRes = await restFetch(
        `nabd_checkout_orders?reference_code=eq.${encodeURIComponent(merchantOrderId)}&status=eq.pending_redirect`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ status: nextStatus, payload: updated }),
        }
      );
      if (!patchRes.ok) {
        return { ok: false, status: 500, error: 'Failed to finalize checkout order' };
      }
      const patched = (await patchRes.json()) as Array<unknown>;
      if (patched.length === 0) {
        return { ok: true, alreadyProcessed: true, order: existing };
      }
      let wallet: ServerWalletBalance | undefined;
      if (success && existing.ownerUid) {
        const current = (await getWalletBalance(existing.ownerUid)) ?? {
          uid: existing.ownerUid,
          viewerCoins: 0,
          creatorAvailableCoins: 0,
          creatorReservedCoins: 0,
          creatorWithdrawnCoins: 0,
          updatedAtIso: new Date().toISOString(),
        };
        wallet = await upsertWallet({
          ...current,
          viewerCoins: current.viewerCoins + existing.amountCoins,
          updatedAtIso: new Date().toISOString(),
        });
      }
      return { ok: true, alreadyProcessed: false, order: updated, wallet };
    },

    async reservePayout(params) {
      if (params.idempotencyKey) {
        const dupRes = await restFetch(
          `nabd_payout_orders?idempotency_key=eq.${encodeURIComponent(params.idempotencyKey)}&select=reference_code&limit=1`
        );
        if (dupRes.ok) {
          const dupRows = (await dupRes.json()) as Array<unknown>;
          if (dupRows.length > 0) {
            return {
              ok: false,
              status: 409,
              error: 'طلب سحب مكرر: تم إرسال هذا الطلب مسبقاً.',
            };
          }
        }
      }

      const pendingCheck = await restFetch(
        `nabd_payout_orders?status=eq.pending${params.ownerUid ? `&owner_uid=eq.${encodeURIComponent(params.ownerUid)}` : ''}&select=payload&limit=50`
      );
      if (pendingCheck.ok) {
        const rows = (await pendingCheck.json()) as Array<{ payload?: ServerPayoutOrder }>;
        if (
          rows.some(
            (r) =>
              r.payload &&
              r.payload.maskedTarget === params.maskedTarget &&
              r.payload.amountCoins === params.amountCoins
          )
        ) {
          return {
            ok: false,
            status: 409,
            error: 'يوجد طلب سحب معلق بالفعل بنفس المبلغ والمحفظة.',
          };
        }
      }

      let wallet: ServerWalletBalance | undefined;
      if (params.enforceServerBalance) {
        if (!params.ownerUid) {
          return { ok: false, status: 401, error: 'يرجى تسجيل الدخول للتحقق من الرصيد على السيرفر.' };
        }
        const current = await getWalletBalance(params.ownerUid);
        if (!current || current.creatorAvailableCoins < params.amountCoins) {
          return {
            ok: false,
            status: 400,
            error: 'رصيد الأرباح المتاح في قاعدة بيانات الخادم غير كافٍ لإتمام هذا السحب.',
          };
        }
        wallet = await upsertWallet({
          ...current,
          creatorAvailableCoins: current.creatorAvailableCoins - params.amountCoins,
          creatorReservedCoins: current.creatorReservedCoins + params.amountCoins,
          updatedAtIso: new Date().toISOString(),
        });
      }

      const amountEgp = coinsToPayoutEgp(params.amountCoins);
      const nowIso = new Date().toISOString();
      const order: ServerPayoutOrder = {
        referenceCode: params.referenceCode,
        kind: 'payout',
        method: params.method,
        amountCoins: params.amountCoins,
        amountEgp,
        maskedTarget: params.maskedTarget,
        idempotencyKey: params.idempotencyKey || undefined,
        ownerUid: params.ownerUid,
        status: 'pending',
        clientStatus: 'pending_payout',
        auditLog: [
          buildAuditEntry(
            params.referenceCode,
            'created',
            'pending',
            params.actor,
            `تم حجز ${params.amountCoins} عملة (${amountEgp} ج.م) بحالة pending_payout عبر ${params.maskedTarget}.`,
            nowIso
          ),
        ],
        createdAtIso: nowIso,
      };

      const insertRes = await restFetch('nabd_payout_orders', {
        method: 'POST',
        body: JSON.stringify({
          reference_code: order.referenceCode,
          owner_uid: order.ownerUid ?? null,
          status: order.status,
          idempotency_key: order.idempotencyKey ?? null,
          payload: order,
          created_at: order.createdAtIso,
        }),
      });
      if (!insertRes.ok) {
        if (wallet && params.ownerUid) {
          await upsertWallet({
            ...wallet,
            creatorAvailableCoins: wallet.creatorAvailableCoins + params.amountCoins,
            creatorReservedCoins: Math.max(0, wallet.creatorReservedCoins - params.amountCoins),
            updatedAtIso: new Date().toISOString(),
          }).catch(() => {});
        }
        if (insertRes.status === 409) {
          return { ok: false, status: 409, error: 'طلب سحب مكرر: تم إرسال هذا الطلب مسبقاً.' };
        }
        return { ok: false, status: 503, error: 'تعذر حفظ طلب السحب في قاعدة البيانات السحابية.' };
      }

      return { ok: true, order, wallet };
    },

    async transitionPayout(params) {
      const fetchRes = await restFetch(
        `nabd_payout_orders?reference_code=eq.${encodeURIComponent(params.referenceCode)}&select=payload&limit=1`
      );
      const rows = fetchRes.ok
        ? ((await fetchRes.json()) as Array<{ payload?: ServerPayoutOrder }>)
        : [];
      const existing = rows[0]?.payload ?? null;
      const currentStatus: ServerPayoutStatus = existing
        ? existing.status
        : params.clientCurrentStatus ?? 'pending';

      if (!canTransitionPayoutStatus(currentStatus, params.nextStatus)) {
        return {
          ok: false,
          status: 409,
          error: `انتقال غير مسموح به من الحالة (${currentStatus}) إلى (${params.nextStatus}).`,
        };
      }

      const nowIso = new Date().toISOString();
      const disbursementRef =
        params.nextStatus === 'paid'
          ? params.disbursementRef ||
            `SRV-DISB-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
          : existing?.disbursementRef;

      const auditEntry = buildAuditEntry(
        params.referenceCode,
        currentStatus,
        params.nextStatus,
        params.actor,
        createDefaultTransitionNote(params.nextStatus, disbursementRef, params.note),
        nowIso
      );

      if (!existing) {
        return { ok: true, order: null, auditEntry, disbursementRef };
      }

      const updated: ServerPayoutOrder = {
        ...existing,
        status: params.nextStatus,
        clientStatus: params.nextStatus,
        disbursementRef,
        auditLog: [...existing.auditLog, auditEntry],
      };

      const patchRes = await restFetch(
        `nabd_payout_orders?reference_code=eq.${encodeURIComponent(params.referenceCode)}&status=eq.${encodeURIComponent(currentStatus)}`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({ status: params.nextStatus, payload: updated }),
        }
      );
      if (!patchRes.ok) {
        return { ok: false, status: 503, error: 'تعذر تحديث طلب السحب في قاعدة البيانات.' };
      }
      const patched = (await patchRes.json()) as Array<unknown>;
      if (patched.length === 0) {
        return { ok: false, status: 409, error: 'تم تغيير حالة هذا الطلب مسبقاً.' };
      }

      let wallet: ServerWalletBalance | undefined;
      if (existing.ownerUid && (params.nextStatus === 'paid' || params.nextStatus === 'rejected')) {
        const current = await getWalletBalance(existing.ownerUid);
        if (current) {
          wallet = await upsertWallet(
            params.nextStatus === 'paid'
              ? {
                  ...current,
                  creatorReservedCoins: Math.max(0, current.creatorReservedCoins - existing.amountCoins),
                  creatorWithdrawnCoins: current.creatorWithdrawnCoins + existing.amountCoins,
                  updatedAtIso: nowIso,
                }
              : {
                  ...current,
                  creatorReservedCoins: Math.max(0, current.creatorReservedCoins - existing.amountCoins),
                  creatorAvailableCoins: current.creatorAvailableCoins + existing.amountCoins,
                  updatedAtIso: nowIso,
                }
          );
        }
      }

      return { ok: true, order: updated, auditEntry, disbursementRef, wallet };
    },

    async listPayouts(options) {
      const q = options?.ownerUid
        ? `nabd_payout_orders?owner_uid=eq.${encodeURIComponent(options.ownerUid)}&select=payload&order=created_at.desc&limit=100`
        : 'nabd_payout_orders?select=payload&order=created_at.desc&limit=100';
      const res = await restFetch(q);
      if (!res.ok) return [];
      const rows = (await res.json()) as Array<{ payload?: ServerPayoutOrder }>;
      return rows.map((r) => r.payload).filter((p): p is ServerPayoutOrder => Boolean(p));
    },

    async listAdminOrders() {
      const [topUpRes, payoutRes, checkoutRes] = await Promise.all([
        restFetch('nabd_manual_orders?select=payload&order=created_at.desc&limit=100'),
        restFetch('nabd_payout_orders?select=payload&order=created_at.desc&limit=100'),
        restFetch('nabd_checkout_orders?select=payload&order=created_at.desc&limit=100'),
      ]);
      const parsePayloads = async <T,>(r: Response): Promise<T[]> => {
        if (!r.ok) return [];
        const rows = (await r.json()) as Array<{ payload?: T }>;
        return rows.map((x) => x.payload).filter((x): x is T => Boolean(x));
      };
      const [topUpOrders, payouts, checkoutOrders] = await Promise.all([
        parsePayloads<ManualReviewOrder>(topUpRes),
        parsePayloads<ServerPayoutOrder>(payoutRes),
        parsePayloads<ServerCheckoutOrder>(checkoutRes),
      ]);
      return { topUpOrders, payouts, checkoutOrders };
    },
  };
}

/**
 * Cloud REST adapter backed by Upstash Redis / Vercel KV REST API (zero npm packages required).
 * Uses atomic `SET key 1 NX` for idempotency claims across concurrent serverless instances.
 */
export function createUpstashRedisLedgerStore(env: {
  url: string;
  token: string;
}): LedgerStore {
  const baseUrl = env.url.trim().replace(/\/+$/, '');
  const SNAPSHOT_KEY = 'nabd:ledger:snapshot:v2';

  const redisCmd = async <T = unknown>(args: Array<string | number>): Promise<T> => {
    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
    });
    if (!res.ok) {
      throw new Error('تعذر الاتصال بـ Redis REST Ledger Store.');
    }
    const data = (await res.json()) as { result?: T; error?: string };
    if (data.error) throw new Error(data.error);
    return data.result as T;
  };

  const readSnapshot = async (): Promise<PersistedLedgerSnapshot> => {
    const raw = await redisCmd<string | null>(['GET', SNAPSHOT_KEY]);
    if (!raw) return emptySnapshot();
    try {
      const parsed = JSON.parse(raw) as Partial<PersistedLedgerSnapshot>;
      return {
        version: 2,
        wallets: Array.isArray(parsed.wallets) ? parsed.wallets : [],
        manualReviewOrders: Array.isArray(parsed.manualReviewOrders) ? parsed.manualReviewOrders : [],
        payoutLedger: Array.isArray(parsed.payoutLedger) ? parsed.payoutLedger : [],
        checkoutOrders: Array.isArray(parsed.checkoutOrders) ? parsed.checkoutOrders : [],
        payoutIdempotencyKeys: Array.isArray(parsed.payoutIdempotencyKeys)
          ? parsed.payoutIdempotencyKeys
          : [],
      };
    } catch {
      return emptySnapshot();
    }
  };

  const writeSnapshot = async (snapshot: PersistedLedgerSnapshot): Promise<void> => {
    const trimmed: PersistedLedgerSnapshot = {
      version: 2,
      wallets: snapshot.wallets.slice(-500),
      manualReviewOrders: snapshot.manualReviewOrders.slice(-200),
      payoutLedger: snapshot.payoutLedger.slice(-200),
      checkoutOrders: snapshot.checkoutOrders.slice(-300),
      payoutIdempotencyKeys: snapshot.payoutIdempotencyKeys.slice(-400),
    };
    await redisCmd(['SET', SNAPSHOT_KEY, JSON.stringify(trimmed)]);
  };

  const claimIdempotencyKey = async (key: string): Promise<boolean> => {
    const res = await redisCmd<string | null>(['SET', `nabd:idem:${key}`, '1', 'NX', 'EX', 86400 * 30]);
    return res === 'OK';
  };

  return {
    mode: 'upstash_redis',
    isPersistent: true,

    async getWalletBalance(uid) {
      const snap = await readSnapshot();
      return snap.wallets.find((w) => w.uid === uid) ?? null;
    },

    async saveManualTopUpOrder(order) {
      const snap = await readSnapshot();
      snap.manualReviewOrders = [
        ...snap.manualReviewOrders.filter((o) => o.referenceCode !== order.referenceCode),
        order,
      ];
      await writeSnapshot(snap);
    },

    async getManualTopUpOrder(referenceCode) {
      const snap = await readSnapshot();
      return snap.manualReviewOrders.find((o) => o.referenceCode === referenceCode) ?? null;
    },

    async reviewManualTopUpOrder(referenceCode, decision, reviewerEmail) {
      const snap = await readSnapshot();
      const idx = snap.manualReviewOrders.findIndex((o) => o.referenceCode === referenceCode);
      if (idx === -1) return { ok: true, order: null };
      const existing = snap.manualReviewOrders[idx];
      if (existing.status !== 'pending_review') {
        return { ok: false, status: 409, error: 'تمت مراجعة هذا الطلب مسبقاً.' };
      }
      const updated: ManualReviewOrder = {
        ...existing,
        status: decision,
        reviewedBy: reviewerEmail,
        reviewedAtIso: new Date().toISOString(),
      };
      snap.manualReviewOrders[idx] = updated;

      let wallet: ServerWalletBalance | undefined;
      if (decision === 'approved' && existing.ownerUid) {
        const wMap = new Map(snap.wallets.map((w) => [w.uid, w]));
        const w = ensureWallet(wMap, existing.ownerUid);
        w.viewerCoins += existing.amountCoins;
        w.updatedAtIso = new Date().toISOString();
        wallet = w;
        snap.wallets = Array.from(wMap.values());
      }
      await writeSnapshot(snap);
      return { ok: true, order: updated, wallet };
    },

    async saveCheckoutOrder(order) {
      const snap = await readSnapshot();
      snap.checkoutOrders = [
        ...snap.checkoutOrders.filter((c) => c.referenceCode !== order.referenceCode),
        order,
      ];
      await writeSnapshot(snap);
    },

    async completeCheckoutOrderByWebhook({
      merchantOrderId,
      providerTxId,
      paidAmountCents,
      success,
    }) {
      const snap = await readSnapshot();
      const idx = snap.checkoutOrders.findIndex((c) => c.referenceCode === merchantOrderId);
      if (idx === -1) return { ok: false, status: 404, error: 'Checkout order not found' };
      const existing = snap.checkoutOrders[idx];
      if (existing.status === 'completed') {
        return { ok: true, alreadyProcessed: true, order: existing };
      }
      if (paidAmountCents !== Math.round(existing.amountEgp * 100)) {
        return { ok: false, status: 400, error: 'Paid amount mismatch' };
      }
      const updated: ServerCheckoutOrder = {
        ...existing,
        providerTxId,
        status: success ? 'completed' : 'failed',
        completedAtIso: new Date().toISOString(),
      };
      snap.checkoutOrders[idx] = updated;

      let wallet: ServerWalletBalance | undefined;
      if (success && existing.ownerUid) {
        const wMap = new Map(snap.wallets.map((w) => [w.uid, w]));
        const w = ensureWallet(wMap, existing.ownerUid);
        w.viewerCoins += existing.amountCoins;
        w.updatedAtIso = new Date().toISOString();
        wallet = w;
        snap.wallets = Array.from(wMap.values());
      }
      await writeSnapshot(snap);
      return { ok: true, alreadyProcessed: false, order: updated, wallet };
    },

    async reservePayout(params) {
      if (params.idempotencyKey) {
        const claimed = await claimIdempotencyKey(params.idempotencyKey);
        if (!claimed) {
          return { ok: false, status: 409, error: 'طلب سحب مكرر: تم إرسال هذا الطلب مسبقاً.' };
        }
      }
      const snap = await readSnapshot();
      if (
        snap.payoutLedger.some(
          (existing) =>
            existing.status === 'pending' &&
            existing.maskedTarget === params.maskedTarget &&
            existing.amountCoins === params.amountCoins &&
            (!params.ownerUid || !existing.ownerUid || existing.ownerUid === params.ownerUid)
        )
      ) {
        return {
          ok: false,
          status: 409,
          error: 'يوجد طلب سحب معلق بالفعل بنفس المبلغ والمحفظة.',
        };
      }

      let wallet: ServerWalletBalance | undefined;
      if (params.enforceServerBalance) {
        if (!params.ownerUid) {
          return { ok: false, status: 401, error: 'يرجى تسجيل الدخول للتحقق من الرصيد على السيرفر.' };
        }
        const wMap = new Map(snap.wallets.map((w) => [w.uid, w]));
        const w = wMap.get(params.ownerUid);
        if (!w || w.creatorAvailableCoins < params.amountCoins) {
          return {
            ok: false,
            status: 400,
            error: 'رصيد الأرباح المتاح في قاعدة بيانات الخادم غير كافٍ لإتمام هذا السحب.',
          };
        }
        w.creatorAvailableCoins -= params.amountCoins;
        w.creatorReservedCoins += params.amountCoins;
        w.updatedAtIso = new Date().toISOString();
        wallet = w;
        snap.wallets = Array.from(wMap.values());
      }

      const amountEgp = coinsToPayoutEgp(params.amountCoins);
      const nowIso = new Date().toISOString();
      const order: ServerPayoutOrder = {
        referenceCode: params.referenceCode,
        kind: 'payout',
        method: params.method,
        amountCoins: params.amountCoins,
        amountEgp,
        maskedTarget: params.maskedTarget,
        idempotencyKey: params.idempotencyKey || undefined,
        ownerUid: params.ownerUid,
        status: 'pending',
        clientStatus: 'pending_payout',
        auditLog: [
          buildAuditEntry(
            params.referenceCode,
            'created',
            'pending',
            params.actor,
            `تم حجز ${params.amountCoins} عملة (${amountEgp} ج.م) بحالة pending_payout عبر ${params.maskedTarget}.`,
            nowIso
          ),
        ],
        createdAtIso: nowIso,
      };
      snap.payoutLedger.push(order);
      if (params.idempotencyKey) {
        snap.payoutIdempotencyKeys.push(params.idempotencyKey);
      }
      await writeSnapshot(snap);
      return { ok: true, order, wallet };
    },

    async transitionPayout(params) {
      const snap = await readSnapshot();
      const idx = snap.payoutLedger.findIndex((p) => p.referenceCode === params.referenceCode);
      const existing = idx >= 0 ? snap.payoutLedger[idx] : null;
      const currentStatus: ServerPayoutStatus = existing
        ? existing.status
        : params.clientCurrentStatus ?? 'pending';

      if (!canTransitionPayoutStatus(currentStatus, params.nextStatus)) {
        return {
          ok: false,
          status: 409,
          error: `انتقال غير مسموح به من الحالة (${currentStatus}) إلى (${params.nextStatus}).`,
        };
      }

      const nowIso = new Date().toISOString();
      const disbursementRef =
        params.nextStatus === 'paid'
          ? params.disbursementRef ||
            `SRV-DISB-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
          : existing?.disbursementRef;

      const auditEntry = buildAuditEntry(
        params.referenceCode,
        currentStatus,
        params.nextStatus,
        params.actor,
        createDefaultTransitionNote(params.nextStatus, disbursementRef, params.note),
        nowIso
      );

      if (!existing) {
        return { ok: true, order: null, auditEntry, disbursementRef };
      }

      const updated: ServerPayoutOrder = {
        ...existing,
        status: params.nextStatus,
        clientStatus: params.nextStatus,
        disbursementRef,
        auditLog: [...existing.auditLog, auditEntry],
      };
      snap.payoutLedger[idx] = updated;

      let wallet: ServerWalletBalance | undefined;
      if (existing.ownerUid && (params.nextStatus === 'paid' || params.nextStatus === 'rejected')) {
        const wMap = new Map(snap.wallets.map((w) => [w.uid, w]));
        const w = wMap.get(existing.ownerUid);
        if (w) {
          if (params.nextStatus === 'paid') {
            w.creatorReservedCoins = Math.max(0, w.creatorReservedCoins - existing.amountCoins);
            w.creatorWithdrawnCoins += existing.amountCoins;
          } else {
            w.creatorReservedCoins = Math.max(0, w.creatorReservedCoins - existing.amountCoins);
            w.creatorAvailableCoins += existing.amountCoins;
          }
          w.updatedAtIso = nowIso;
          wallet = w;
          snap.wallets = Array.from(wMap.values());
        }
      }

      await writeSnapshot(snap);
      return { ok: true, order: updated, auditEntry, disbursementRef, wallet };
    },

    async listPayouts(options) {
      const snap = await readSnapshot();
      return snap.payoutLedger
        .filter((item) => (!options?.ownerUid ? true : item.ownerUid === options.ownerUid))
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    },

    async listAdminOrders() {
      const snap = await readSnapshot();
      return {
        topUpOrders: [...snap.manualReviewOrders].sort((a, b) =>
          b.createdAtIso.localeCompare(a.createdAtIso)
        ),
        payouts: [...snap.payoutLedger].sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso)),
        checkoutOrders: [...snap.checkoutOrders].sort((a, b) =>
          b.createdAtIso.localeCompare(a.createdAtIso)
        ),
      };
    },
  };
}

function createUnconfiguredLedgerStore(): LedgerStore {
  const errMsg =
    'قاعدة بيانات دفتر القيود السحابية غير مهيأة للإنتاج. أضف متغيرات Supabase أو Upstash Redis في إعدادات Vercel.';
  return {
    mode: 'unconfigured',
    isPersistent: false,
    async getWalletBalance() {
      return null;
    },
    async saveManualTopUpOrder() {
      throw new Error(errMsg);
    },
    async getManualTopUpOrder() {
      return null;
    },
    async reviewManualTopUpOrder() {
      return { ok: false, status: 503, error: errMsg };
    },
    async saveCheckoutOrder() {
      throw new Error(errMsg);
    },
    async completeCheckoutOrderByWebhook() {
      return { ok: false, status: 503, error: errMsg };
    },
    async reservePayout() {
      return { ok: false, status: 503, error: errMsg };
    },
    async transitionPayout() {
      return { ok: false, status: 503, error: errMsg };
    },
    async listPayouts() {
      return [];
    },
    async listAdminOrders() {
      return { topUpOrders: [], payouts: [], checkoutOrders: [] };
    },
  };
}

let singletonStore: LedgerStore | null = null;
let singletonStoreKey = '';

export function getLedgerStore(
  env: Record<string, string | undefined> = process.env
): LedgerStore {
  const mode = resolveLedgerStoreMode(env);
  const cacheKey = `${mode}|${env.SUPABASE_URL ?? ''}|${env.UPSTASH_REDIS_REST_URL ?? ''}`;
  if (singletonStore && singletonStoreKey === cacheKey) {
    return singletonStore;
  }

  let created: LedgerStore;
  if (mode === 'supabase') {
    created = createSupabaseRestLedgerStore({
      url: env.SUPABASE_URL ?? '',
      serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY ?? '',
    });
  } else if (mode === 'upstash_redis') {
    created = createUpstashRedisLedgerStore({
      url: env.UPSTASH_REDIS_REST_URL ?? '',
      token: env.UPSTASH_REDIS_REST_TOKEN ?? '',
    });
  } else if (mode === 'local_file') {
    created = createSnapshotLedgerStore({ mode: 'local_file' });
  } else if (mode === 'memory_demo') {
    created = createSnapshotLedgerStore({ mode: 'memory_demo' });
  } else {
    created = createUnconfiguredLedgerStore();
  }

  singletonStore = created;
  singletonStoreKey = cacheKey;
  return created;
}

export function resetLedgerStoreForTests(): void {
  singletonStore = null;
  singletonStoreKey = '';
}
