import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  PayoutAuditEntry,
  WalletState,
} from '../types/social';
import {
  dataService,
  type AdminPaymentOrderSummary,
} from '../services/dataService';
import { getPaymentMethodMeta, type PaymentMethodId } from '../utils/paymentEngine';

interface AdminOrdersPanelProps {
  wallet: WalletState;
  isSignedInCloud: boolean;
  adminEmail?: string | null;
  onTransitionPayout: (
    payoutIdOrRef: string,
    nextStatus: 'approved' | 'paid' | 'rejected'
  ) => Promise<string | undefined>;
  onReviewTopUpOrder: (
    orderIdOrRef: string,
    decision: 'approved' | 'rejected'
  ) => Promise<string | undefined>;
}

interface UnifiedAdminOrder {
  referenceCode: string;
  kind: 'topup' | 'payout';
  method: PaymentMethodId;
  amountCoins: number;
  amountEgp: number;
  maskedTarget: string;
  receiptRef?: string;
  disbursementRef?: string;
  status: string;
  reviewedBy?: string;
  auditLog: PayoutAuditEntry[];
  createdAtIso: string;
  sourceLabel: string;
}

interface ServerAdminOrdersResponse {
  ok?: boolean;
  error?: string;
  mode?: 'demo' | 'live';
  topUpOrders?: Array<{
    referenceCode: string;
    method: 'etisalat_cash';
    amountCoins: number;
    amountEgp: number;
    maskedTarget: string;
    receiptRef?: string;
    status: 'pending_review' | 'approved' | 'rejected';
    reviewedBy?: string;
    createdAtIso?: string;
  }>;
  payouts?: Array<{
    referenceCode: string;
    method: PaymentMethodId;
    amountCoins: number;
    amountEgp: number;
    maskedTarget: string;
    status: 'pending' | 'approved' | 'paid' | 'rejected';
    clientStatus?: 'pending_payout' | 'approved' | 'paid' | 'rejected';
    disbursementRef?: string;
    auditLog?: PayoutAuditEntry[];
    createdAtIso?: string;
  }>;
}

const ADMIN_EMAIL = 'krms31241@gmail.com';

function normalizeStatus(raw: string): 'pending' | 'approved' | 'paid' | 'rejected' {
  if (raw === 'paid' || raw === 'completed') return 'paid';
  if (raw === 'approved') return 'approved';
  if (raw === 'rejected') return 'rejected';
  return 'pending';
}

function formatStatusLabel(kind: 'topup' | 'payout', status: string): string {
  const norm = normalizeStatus(status);
  if (norm === 'pending') {
    return kind === 'topup' ? 'بانتظار المراجعة' : 'معلّق للحجز (pending_payout)';
  }
  if (norm === 'approved') return 'معتمد';
  if (norm === 'paid') return kind === 'topup' ? 'مكتمل' : 'تم الصرف';
  return 'مرفوض';
}

function formatShortTime(iso: string): string {
  if (!iso) return 'الآن';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('ar-EG', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminOrdersPanel({
  wallet,
  isSignedInCloud,
  adminEmail,
  onTransitionPayout,
  onReviewTopUpOrder,
}: AdminOrdersPanelProps) {
  const [serverOrders, setServerOrders] = useState<UnifiedAdminOrder[]>([]);
  const [cloudOrders, setCloudOrders] = useState<AdminPaymentOrderSummary[]>([]);
  const [paymentsMode, setPaymentsMode] = useState<'demo' | 'live'>('demo');
  const [isLoading, setIsLoading] = useState(false);
  const [kindFilter, setKindFilter] = useState<'all' | 'payout' | 'topup'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'paid' | 'rejected'>('all');
  const [expandedRef, setExpandedRef] = useState<string | null>(null);
  const [busyRef, setBusyRef] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const isCloudAdmin = isSignedInCloud && adminEmail === ADMIN_EMAIL;

  const refreshOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      const token = await dataService.auth.getIdToken();
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/payments/admin/orders', { headers });
      if (res.ok) {
        const data = (await res.json()) as ServerAdminOrdersResponse;
        if (data.mode) setPaymentsMode(data.mode);
        const mappedTopUps: UnifiedAdminOrder[] = (data.topUpOrders ?? []).map((o) => ({
          referenceCode: o.referenceCode,
          kind: 'topup',
          method: o.method,
          amountCoins: o.amountCoins,
          amountEgp: o.amountEgp,
          maskedTarget: o.maskedTarget,
          receiptRef: o.receiptRef,
          status: o.status,
          reviewedBy: o.reviewedBy,
          auditLog: [],
          createdAtIso: o.createdAtIso ?? '',
          sourceLabel: 'السيرفر',
        }));
        const mappedPayouts: UnifiedAdminOrder[] = (data.payouts ?? []).map((p) => ({
          referenceCode: p.referenceCode,
          kind: 'payout',
          method: p.method,
          amountCoins: p.amountCoins,
          amountEgp: p.amountEgp,
          maskedTarget: p.maskedTarget,
          disbursementRef: p.disbursementRef,
          status: p.clientStatus ?? p.status,
          auditLog: Array.isArray(p.auditLog) ? p.auditLog : [],
          createdAtIso: p.createdAtIso ?? '',
          sourceLabel: 'السيرفر',
        }));
        setServerOrders([...mappedPayouts, ...mappedTopUps]);
      }

      if (isCloudAdmin) {
        const items = await dataService.payments.fetchAdminOrders();
        setCloudOrders(items);
      }
    } catch {
      setFeedback({ type: 'err', msg: 'تعذر تحديث قائمة الطلبات من الخادم.' });
    } finally {
      setIsLoading(false);
    }
  }, [isCloudAdmin]);

  useEffect(() => {
    void refreshOrders();
  }, [refreshOrders]);

  const unifiedOrders = useMemo(() => {
    const map = new Map<string, UnifiedAdminOrder>();

    // 1. Local wallet orders as immediate baseline
    for (const po of wallet.payouts ?? []) {
      const ref = po.referenceCode ?? po.id;
      map.set(ref, {
        referenceCode: ref,
        kind: 'payout',
        method: po.method ?? 'etisalat_cash',
        amountCoins: po.amountCoins,
        amountEgp: po.amountEgp ?? Math.round(po.amountCoins * 0.5),
        maskedTarget: po.methodLabel,
        disbursementRef: po.disbursementRef,
        status: po.status ?? 'pending_payout',
        auditLog: Array.isArray(po.auditLog) ? po.auditLog : [],
        createdAtIso: po.auditLog?.[0]?.timestampIso ?? '',
        sourceLabel: 'المحفظة',
      });
    }
    for (const order of wallet.topUpOrders ?? []) {
      map.set(order.referenceCode, {
        referenceCode: order.referenceCode,
        kind: 'topup',
        method: order.method,
        amountCoins: order.amountCoins,
        amountEgp: order.amountEgp,
        maskedTarget: order.maskedTarget,
        receiptRef: order.receiptRef,
        status: order.status,
        auditLog: [],
        createdAtIso: '',
        sourceLabel: 'المحفظة',
      });
    }

    // 2. Persisted server ledger overrides baseline with authoritative status/auditLog
    for (const so of serverOrders) {
      map.set(so.referenceCode, so);
    }

    // 3. Cloud Firestore records fill in cross-device orders (for admin)
    for (const co of cloudOrders) {
      const existing = map.get(co.referenceCode);
      const sourceLabel = existing ? 'السحابة + السيرفر' : 'السحابة';
      map.set(co.referenceCode, {
        referenceCode: co.referenceCode,
        kind: co.kind,
        method: co.method,
        amountCoins: co.amountCoins,
        amountEgp: co.amountEgp,
        maskedTarget: co.maskedTarget,
        receiptRef: co.receiptRef ?? existing?.receiptRef,
        disbursementRef: co.disbursementRef ?? existing?.disbursementRef,
        status: co.status,
        reviewedBy: co.reviewedBy ?? existing?.reviewedBy,
        auditLog:
          co.auditLog && co.auditLog.length >= (existing?.auditLog.length ?? 0)
            ? co.auditLog
            : existing?.auditLog ?? [],
        createdAtIso: co.createdAtIso || existing?.createdAtIso || '',
        sourceLabel,
      });
    }

    return Array.from(map.values()).sort((a, b) =>
      (b.createdAtIso || '').localeCompare(a.createdAtIso || '')
    );
  }, [wallet.payouts, wallet.topUpOrders, serverOrders, cloudOrders]);

  const counts = useMemo(() => {
    let pendingTopups = 0;
    let pendingPayouts = 0;
    let approvedPayouts = 0;
    let paidEgp = 0;
    let rejected = 0;
    for (const item of unifiedOrders) {
      const norm = normalizeStatus(item.status);
      if (norm === 'pending') {
        if (item.kind === 'topup') pendingTopups += 1;
        else pendingPayouts += 1;
      } else if (norm === 'approved' && item.kind === 'payout') {
        approvedPayouts += 1;
      } else if (norm === 'paid' && item.kind === 'payout') {
        paidEgp += item.amountEgp;
      } else if (norm === 'rejected') {
        rejected += 1;
      }
    }
    return { pendingTopups, pendingPayouts, approvedPayouts, paidEgp, rejected };
  }, [unifiedOrders]);

  const filteredOrders = useMemo(() => {
    return unifiedOrders.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (statusFilter !== 'all' && normalizeStatus(item.status) !== statusFilter) return false;
      return true;
    });
  }, [unifiedOrders, kindFilter, statusFilter]);

  const handleAdminTopUpDecision = async (
    order: UnifiedAdminOrder,
    decision: 'approved' | 'rejected'
  ) => {
    setFeedback(null);
    setBusyRef(order.referenceCode);
    try {
      const isInLocalWallet = (wallet.topUpOrders ?? []).some(
        (o) => o.referenceCode === order.referenceCode || o.id === order.referenceCode
      );
      if (isInLocalWallet) {
        const err = await onReviewTopUpOrder(order.referenceCode, decision);
        if (err) {
          setFeedback({ type: 'err', msg: err });
          return;
        }
      } else {
        const token = await dataService.auth.getIdToken();
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;
        const res = await fetch(
          `/api/payments/review-orders/${encodeURIComponent(order.referenceCode)}`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({ decision }),
          }
        );
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          setFeedback({ type: 'err', msg: data.error || 'تعذر تنفيذ قرار المراجعة.' });
          return;
        }
        if (isCloudAdmin && adminEmail) {
          await dataService.payments.reviewTopUpOrder(
            order.referenceCode,
            decision,
            adminEmail
          );
        }
      }
      setFeedback({
        type: 'ok',
        msg:
          decision === 'approved'
            ? `تم اعتماد طلب الشحن ${order.referenceCode} وحفظه على الخادم.`
            : `تم رفض طلب الشحن ${order.referenceCode}.`,
      });
      await refreshOrders();
    } catch {
      setFeedback({ type: 'err', msg: 'حدث خطأ أثناء تنفيذ القرار.' });
    } finally {
      setBusyRef(null);
    }
  };

  const handleAdminPayoutTransition = async (
    order: UnifiedAdminOrder,
    nextStatus: 'approved' | 'paid' | 'rejected'
  ) => {
    setFeedback(null);
    setBusyRef(order.referenceCode);
    try {
      const isInLocalWallet = (wallet.payouts ?? []).some(
        (p) => p.referenceCode === order.referenceCode || p.id === order.referenceCode
      );
      if (isInLocalWallet) {
        const err = await onTransitionPayout(order.referenceCode, nextStatus);
        if (err) {
          setFeedback({ type: 'err', msg: err });
          return;
        }
      } else {
        const token = await dataService.auth.getIdToken();
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;
        const currentNorm = normalizeStatus(order.status);
        const res = await fetch(
          `/api/payments/payouts/${encodeURIComponent(order.referenceCode)}/transition`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({
              nextStatus,
              currentStatus: currentNorm === 'pending' ? 'pending' : currentNorm,
            }),
          }
        );
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          disbursementRef?: string;
          auditEntry?: PayoutAuditEntry;
        };
        if (!res.ok || !data.ok) {
          setFeedback({ type: 'err', msg: data.error || 'تعذر تحديث حالة طلب السحب.' });
          return;
        }
        if (isCloudAdmin && adminEmail) {
          const nextLog = data.auditEntry
            ? [...order.auditLog, data.auditEntry]
            : order.auditLog;
          await dataService.payments.transitionPayoutOrder(
            order.referenceCode,
            nextStatus,
            adminEmail,
            nextLog,
            data.disbursementRef
          );
        }
      }
      setFeedback({
        type: 'ok',
        msg:
          nextStatus === 'approved'
            ? `تم اعتماد طلب السحب ${order.referenceCode}.`
            : nextStatus === 'paid'
            ? `تم تسجيل صرف طلب السحب ${order.referenceCode} من السيرفر.`
            : `تم رفض طلب السحب ${order.referenceCode} وإرجاع الرصيد المحجوز.`,
      });
      await refreshOrders();
    } catch {
      setFeedback({ type: 'err', msg: 'حدث خطأ أثناء تحديث حالة الطلب.' });
    } finally {
      setBusyRef(null);
    }
  };

  return (
    <div className="space-y-5" aria-label="لوحة إدارة طلبات الشحن والسحب">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#14161D] p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#FF2D55]" />
            <h2 className="text-base font-extrabold text-white">
              لوحة الأدمن — مراجعة الشحن والسحب
            </h2>
            <span className="rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200">
              {paymentsMode === 'live' ? 'وضع حقيقي (Live)' : 'وضع المراجعة المحفوظ'}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            الطلبات محفوظة بشكل دائم على الخادم
            {isCloudAdmin ? ' ومتزامنة مع السحابة.' : ' (سجّل الدخول بحساب الأدمن لمزامنة جميع حسابات السحابة).'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshOrders()}
          disabled={isLoading}
          className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-bold text-white transition-colors hover:bg-white/10 disabled:opacity-50"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span>تحديث الطلبات</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-amber-400/20 bg-[#14161D] p-4">
          <p className="text-[11px] font-semibold text-amber-300">شحن يدوي معلّق</p>
          <p className="mt-1.5 text-2xl font-black text-white tabular-nums">
            {counts.pendingTopups}
          </p>
        </div>
        <div className="rounded-2xl border border-rose-400/20 bg-[#14161D] p-4">
          <p className="text-[11px] font-semibold text-rose-300">سحب بانتظار القرار</p>
          <p className="mt-1.5 text-2xl font-black text-white tabular-nums">
            {counts.pendingPayouts}
          </p>
        </div>
        <div className="rounded-2xl border border-sky-400/20 bg-[#14161D] p-4">
          <p className="text-[11px] font-semibold text-sky-300">سحب معتمد للصرف</p>
          <p className="mt-1.5 text-2xl font-black text-white tabular-nums">
            {counts.approvedPayouts}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-400/20 bg-[#14161D] p-4">
          <p className="text-[11px] font-semibold text-emerald-300">إجمالي المصروف</p>
          <p className="mt-1.5 text-2xl font-black text-white tabular-nums">
            {counts.paidEgp} <span className="text-xs font-semibold text-slate-400">ج.م</span>
          </p>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <p
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            feedback.type === 'err'
              ? 'border-rose-500/30 bg-rose-500/15 text-rose-200'
              : 'border-emerald-500/30 bg-emerald-500/15 text-emerald-200'
          }`}
        >
          {feedback.msg}
        </p>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="تصفية حسب النوع">
          {([
            ['all', 'الكل'],
            ['payout', 'طلبات السحب'],
            ['topup', 'شحن اتصالات كاش'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setKindFilter(val)}
              className={`h-9 rounded-xl px-3.5 text-xs font-bold transition-colors ${
                kindFilter === val
                  ? 'bg-[#FF2D55] text-white'
                  : 'border border-white/10 bg-[#14161D] text-slate-300 hover:bg-white/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="تصفية حسب الحالة">
          {([
            ['all', 'كل الحالات'],
            ['pending', 'معلّق'],
            ['approved', 'معتمد'],
            ['paid', 'مصروف'],
            ['rejected', 'مرفوض'],
          ] as const).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setStatusFilter(val)}
              className={`h-9 rounded-xl px-3 text-[11px] font-bold transition-colors ${
                statusFilter === val
                  ? 'bg-white text-[#0B0C10]'
                  : 'border border-white/10 bg-[#14161D] text-slate-300 hover:bg-white/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Unified Orders List */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#14161D]">
        {filteredOrders.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            لا توجد طلبات مطابقة للتصفية الحالية. عند إرسال طلب سحب أو شحن يدوي سيظهر هنا فوراً ويبقى محفوظاً بعد إعادة تشغيل الخادم.
          </div>
        ) : (
          <ul className="divide-y divide-white/10">
            {filteredOrders.map((order) => {
              const norm = normalizeStatus(order.status);
              const isBusy = busyRef === order.referenceCode;
              const isExpanded = expandedRef === order.referenceCode;
              const methodMeta = getPaymentMethodMeta(order.method);
              return (
                <li key={order.referenceCode} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                            order.kind === 'payout'
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {order.kind === 'payout' ? (
                            <ArrowDownToLine className="h-3 w-3" />
                          ) : (
                            <CreditCard className="h-3 w-3" />
                          )}
                          <span>{order.kind === 'payout' ? 'سحب أرباح' : 'شحن يدوي'}</span>
                        </span>

                        <span className="text-sm font-extrabold text-white tabular-nums">
                          {order.amountCoins} عملة ({order.amountEgp} ج.م)
                        </span>

                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            norm === 'pending'
                              ? 'bg-amber-500/20 text-amber-300'
                              : norm === 'approved'
                              ? 'bg-sky-500/20 text-sky-300'
                              : norm === 'paid'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {formatStatusLabel(order.kind, order.status)}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-400">
                        <span>{methodMeta.shortLabel}</span> ·{' '}
                        <span className="text-slate-200">
                          {order.maskedTarget}
                        </span>{' '}
                        · مرجع:{' '}
                        <bdi dir="ltr" className="font-mono text-slate-200">
                          {order.referenceCode}
                        </bdi>
                        {order.receiptRef && (
                          <>
                            {' '}
                            · إيصال:{' '}
                            <bdi dir="ltr" className="font-mono text-amber-200">
                              {order.receiptRef}
                            </bdi>
                          </>
                        )}
                        {order.disbursementRef && (
                          <>
                            {' '}
                            · صرف:{' '}
                            <bdi dir="ltr" className="font-mono text-emerald-300">
                              {order.disbursementRef}
                            </bdi>
                          </>
                        )}
                      </p>

                      <p className="text-[10px] text-slate-500">
                        المصدر: {order.sourceLabel} · {formatShortTime(order.createdAtIso)}
                        {order.reviewedBy ? ` · المراجع: ${order.reviewedBy}` : ''}
                      </p>
                    </div>

                    {/* Action Controls */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {order.kind === 'topup' && norm === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAdminTopUpDecision(order, 'approved')}
                            className="flex h-9 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-[11px] font-bold text-[#0B0C10] hover:bg-emerald-400 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>اعتماد</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAdminTopUpDecision(order, 'rejected')}
                            className="flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 text-[11px] font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>رفض</span>
                          </button>
                        </>
                      )}

                      {order.kind === 'payout' && norm === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAdminPayoutTransition(order, 'approved')}
                            className="flex h-9 items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 text-[11px] font-bold text-[#0B0C10] hover:bg-sky-400 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>اعتماد</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAdminPayoutTransition(order, 'rejected')}
                            className="flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 text-[11px] font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>رفض وإرجاع</span>
                          </button>
                        </>
                      )}

                      {order.kind === 'payout' && norm === 'approved' && (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAdminPayoutTransition(order, 'paid')}
                            className="flex h-9 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-[11px] font-bold text-[#0B0C10] hover:bg-emerald-400 disabled:opacity-50"
                          >
                            <Banknote className="h-3.5 w-3.5" />
                            <span>تأكيد الصرف (paid)</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleAdminPayoutTransition(order, 'rejected')}
                            className="flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 text-[11px] font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>رفض</span>
                          </button>
                        </>
                      )}

                      {order.auditLog.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRef(isExpanded ? null : order.referenceCode)
                          }
                          aria-expanded={isExpanded}
                          className="flex h-9 items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
                        >
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          <span>سجل التدقيق ({order.auditLog.length})</span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Audit Log Timeline */}
                  {isExpanded && order.auditLog.length > 0 && (
                    <ol className="mt-4 space-y-2 rounded-xl border border-white/10 bg-black/30 p-3">
                      {order.auditLog.map((entry) => (
                        <li
                          key={entry.id}
                          className="flex flex-wrap items-start justify-between gap-2 text-[11px]"
                        >
                          <div className="space-y-0.5">
                            <p className="font-bold text-slate-100">
                              <bdi dir="ltr" className="font-mono text-slate-400">
                                {entry.fromStatus}
                              </bdi>{' '}
                              ←{' '}
                              <bdi dir="ltr" className="font-mono text-emerald-300">
                                {entry.toStatus}
                              </bdi>{' '}
                              <span className="font-normal text-slate-400">
                                ({entry.actor})
                              </span>
                            </p>
                            <p className="text-slate-300">{entry.note}</p>
                          </div>
                          <span className="text-[10px] text-slate-500 tabular-nums">
                            {formatShortTime(entry.timestampIso)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
