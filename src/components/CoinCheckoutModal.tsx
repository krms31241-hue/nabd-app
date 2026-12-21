import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  CreditCard,
  Loader2,
  Smartphone,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  COIN_PACKAGES,
  PAYMENT_METHODS,
  getPaymentMethodMeta,
  type PaymentMethodId,
} from '../utils/paymentEngine';
import { FreeLaunchBanner } from './PalestineInitiativeCard';

interface CoinCheckoutModalProps {
  isOpen: boolean;
  viewerCoins: number;
  getAuthToken: () => Promise<string | null>;
  onClose: () => void;
  onTopUpSuccess: (payload: {
    coins: number;
    amountEgp: number;
    method: PaymentMethodId;
    maskedTarget: string;
    referenceCode: string;
  }) => void;
  onPendingOrderCreated: (payload: {
    coins: number;
    amountEgp: number;
    method: PaymentMethodId;
    maskedTarget: string;
    receiptRef?: string;
    referenceCode: string;
  }) => void;
  onOpenReviewQueue?: () => void;
  maintenancePaused?: boolean;
  maintenanceNotice?: string;
  freeLaunchMode?: boolean;
}

export function CoinCheckoutModal({
  isOpen,
  viewerCoins,
  getAuthToken,
  onClose,
  onTopUpSuccess,
  onPendingOrderCreated,
  onOpenReviewQueue,
  maintenancePaused = false,
  maintenanceNotice = '',
  freeLaunchMode = false,
}: CoinCheckoutModalProps) {
  const [selectedPkgId, setSelectedPkgId] = useState(COIN_PACKAGES[2].id);
  const [method, setMethod] = useState<PaymentMethodId>('instapay');
  const [accountOrCard, setAccountOrCard] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [transferReceipt, setTransferReceipt] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successReceipt, setSuccessReceipt] = useState<{
    coins: number;
    amountEgp: number;
    referenceCode: string;
    maskedTarget: string;
    instapayTargetIpa?: string;
  } | null>(null);
  const [pendingReceipt, setPendingReceipt] = useState<{
    coins: number;
    amountEgp: number;
    referenceCode: string;
    maskedTarget: string;
    receiptRef?: string;
  } | null>(null);
  const [copiedIpa, setCopiedIpa] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);
  const [paymentsMode, setPaymentsMode] = useState<'demo' | 'live'>('demo');
  const [etisalatDemoWallet, setEtisalatDemoWallet] = useState('01100000000');

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    void fetch('/api/payments/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg: { paymentsMode?: string; etisalatCashDemoWallet?: string } | null) => {
        if (cancelled) return;
        setPaymentsMode(cfg?.paymentsMode === 'live' ? 'live' : 'demo');
        if (cfg?.etisalatCashDemoWallet) {
          setEtisalatDemoWallet(cfg.etisalatCashDemoWallet);
        }
      })
      .catch(() => {
        // Keep safe demo fallback label when config check is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const pkg = COIN_PACKAGES.find((p) => p.id === selectedPkgId) ?? COIN_PACKAGES[0];
  const methodMeta = getPaymentMethodMeta(method);
  const isCardMethod = method === 'meeza' || method === 'visa_card';
  const isManualEtisalatDemo = paymentsMode === 'demo' && method === 'etisalat_cash';

  if (freeLaunchMode) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="وضع الإطلاق المجاني"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      >
        <div className="w-full max-w-md rounded-3xl border border-sky-500/35 bg-[#14161D] p-6 space-y-4">
          <FreeLaunchBanner />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl bg-[#FF2D55] px-5 text-xs font-bold text-white hover:bg-[#e6264b]"
            >
              إغلاق
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (maintenancePaused) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="صيانة شحن العملات"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      >
        <div className="w-full max-w-md rounded-3xl border border-amber-500/35 bg-[#14161D] p-6 space-y-4 text-center">
          <Clock className="mx-auto h-10 w-10 text-amber-300" />
          <h2 className="text-lg font-bold text-white">الشحن متوقف مؤقتاً للصيانة</h2>
          <p className="text-xs leading-relaxed text-slate-300">
            {maintenanceNotice.trim() ||
              'نُجري حالياً صيانة دورية لنظام شحن العملات. رصيدك الحالي محفوظ بالكامل وسيعود الشحن قريباً.'}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl bg-[#FF2D55] px-5 text-xs font-bold text-white hover:bg-[#e6264b]"
          >
            إغلاق
          </button>
        </div>
      </div>
    );
  }

  const handleMethodChange = (next: PaymentMethodId) => {
    setMethod(next);
    setAccountOrCard('');
    setExpiry('');
    setCvv('');
    setTransferReceipt('');
    setError(null);
    setSuccessReceipt(null);
    setPendingReceipt(null);
  };

  const handleCopyIpa = async () => {
    try {
      await navigator.clipboard.writeText('nabd.pay@instapay');
      setCopiedIpa(true);
      window.setTimeout(() => setCopiedIpa(false), 1800);
    } catch {
      // Ignore clipboard failure in headless contexts
    }
  };

  const handleCopyEtisalatWallet = async () => {
    try {
      await navigator.clipboard.writeText(etisalatDemoWallet);
      setCopiedWallet(true);
      window.setTimeout(() => setCopiedWallet(false), 1800);
    } catch {
      // Ignore clipboard failure in headless contexts
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessReceipt(null);
    setPendingReceipt(null);
    setIsSubmitting(true);
    try {
      const token = await getAuthToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          packageId: pkg.id,
          method,
          accountOrCard,
          expiry,
          cvv,
          transferReceipt: isManualEtisalatDemo ? transferReceipt : undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        status?: string;
        error?: string;
        redirectUrl?: string;
        instapayTargetIpa?: string;
        order?: {
          amountCoins: number;
          amountEgp: number;
          maskedTarget: string;
          receiptRef?: string;
          referenceCode: string;
          method: PaymentMethodId;
          status?: string;
        };
      };

      if (!res.ok || !data.ok || !data.order) {
        setError(data.error || 'تعذر إتمام عملية الدفع. تحقق من البيانات وحاول مجدداً.');
        return;
      }

      if (data.redirectUrl) {
        let safeUrl: URL | null = null;
        try {
          safeUrl = new URL(data.redirectUrl);
        } catch {
          safeUrl = null;
        }
        if (!safeUrl || safeUrl.protocol !== 'https:') {
          setError('رابط بوابة الدفع غير صالح.');
          return;
        }
        setSuccessReceipt({
          coins: data.order.amountCoins,
          amountEgp: data.order.amountEgp,
          referenceCode: data.order.referenceCode,
          maskedTarget: data.order.maskedTarget,
        });
        window.location.assign(safeUrl.toString());
        return;
      }

      if (data.status === 'pending_review' || data.order.status === 'pending_review') {
        onPendingOrderCreated({
          coins: data.order.amountCoins,
          amountEgp: data.order.amountEgp,
          method: data.order.method,
          maskedTarget: data.order.maskedTarget,
          receiptRef: data.order.receiptRef,
          referenceCode: data.order.referenceCode,
        });
        setPendingReceipt({
          coins: data.order.amountCoins,
          amountEgp: data.order.amountEgp,
          referenceCode: data.order.referenceCode,
          maskedTarget: data.order.maskedTarget,
          receiptRef: data.order.receiptRef,
        });
        return;
      }

      onTopUpSuccess({
        coins: data.order.amountCoins,
        amountEgp: data.order.amountEgp,
        method: data.order.method,
        maskedTarget: data.order.maskedTarget,
        referenceCode: data.order.referenceCode,
      });

      setSuccessReceipt({
        coins: data.order.amountCoins,
        amountEgp: data.order.amountEgp,
        referenceCode: data.order.referenceCode,
        maskedTarget: data.order.maskedTarget,
        instapayTargetIpa: data.instapayTargetIpa,
      });
    } catch {
      setError('حدث خطأ في الاتصال بخادم الدفع.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="شحن رصيد العملات"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4"
    >
      <div className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/10 bg-[#14161D] p-5 sm:p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">شحن عملات نبض</h2>
              <p className="text-xs text-slate-400">
                {paymentsMode === 'live'
                  ? 'دفع فوري بالجنيه المصري'
                  : 'وضع التجربة (Demo) · شحن تجريبي بدون خصم فعلي'}{' '}
                · رصيدك الحالي:{' '}
                <strong className="text-amber-300 tabular-nums">
                  {viewerCoins.toLocaleString('en-US')}
                </strong>{' '}
                عملة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الشحن"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Coin Packages */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-300">1. اختر باقة العملات</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {COIN_PACKAGES.map((item) => {
              const active = item.id === pkg.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedPkgId(item.id);
                    setError(null);
                  }}
                  className={`relative rounded-2xl border p-3 text-right transition-colors ${
                    active
                      ? 'border-[#FF2D55] bg-[#FF2D55]/15'
                      : 'border-white/10 bg-[#0B0C10] hover:border-white/25'
                  }`}
                >
                  {item.badge && (
                    <span className="mb-1 inline-block rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      {item.badge}
                    </span>
                  )}
                  <p className="text-sm font-bold text-white tabular-nums">
                    {item.coins.toLocaleString('en-US')} عملة
                  </p>
                  <p className="text-xs font-semibold text-amber-300 tabular-nums">
                    {item.egpPrice.toLocaleString('en-US')} ج.م
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Payment Method Selector */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-300">2. اختر وسيلة الدفع</p>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((pm) => {
              const active = pm.id === method;
              const Icon =
                pm.id === 'instapay'
                  ? Zap
                  : pm.id === 'etisalat_cash'
                  ? Smartphone
                  : pm.id === 'meeza'
                  ? Wallet
                  : CreditCard;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => handleMethodChange(pm.id)}
                  className={`flex items-center gap-2.5 rounded-2xl border p-3 text-right transition-colors ${
                    active
                      ? 'border-emerald-400 bg-emerald-500/15 text-white'
                      : 'border-white/10 bg-[#0B0C10] text-slate-300 hover:border-white/25'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  />
                  <span className="text-xs font-bold leading-snug">{pm.shortLabel}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-400">{methodMeta.helperText}</p>
        </div>

        {/* Method-specific transfer instructions */}
        {method === 'instapay' && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-sky-400/25 bg-sky-500/10 px-3.5 py-2.5 text-xs">
            <div className="space-y-0.5">
              <p className="font-semibold text-sky-200">حساب نبض على إنستا باي:</p>
              <p dir="ltr" className="font-mono text-left text-xs font-bold text-white">
                nabd.pay@instapay
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyIpa}
              className="flex items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copiedIpa ? 'تم النسخ' : 'نسخ'}</span>
            </button>
          </div>
        )}

        {isManualEtisalatDemo && (
          <div className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3.5 text-xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="font-bold text-amber-200">
                  تحويل يدوي مؤقت عبر اتصالات كاش (لحين تفعيل البوابة)
                </p>
                <p className="text-[11px] text-slate-300">
                  محفظة الاستقبال التجريبية:{' '}
                  <bdi dir="ltr" className="font-mono font-bold text-white">
                    {etisalatDemoWallet}
                  </bdi>
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyEtisalatWallet}
                className="flex shrink-0 items-center gap-1 rounded-xl bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedWallet ? 'تم النسخ' : 'نسخ الرقم'}</span>
              </button>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-300">
              <li>
                حوّل مبلغ <strong className="text-amber-300 tabular-nums">{pkg.egpPrice} ج.م</strong>{' '}
                عبر تطبيق اتصالات كاش أو كود *777# إلى محفظة الاستقبال التجريبية.
              </li>
              <li>أدخل رقم محفظتك المحول منها ورقم إيصال/مرجع التحويل أدناه.</li>
              <li>يُسجل الطلب بحالة «بانتظار المراجعة» ويُعتمد الرصيد فور المراجعة.</li>
            </ol>
          </div>
        )}

        {/* Checkout Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="checkout-account" className="block text-xs font-semibold text-slate-300">
              {method === 'instapay'
                ? 'عنوان إنستا باي أو رقم الموبايل المحول منه'
                : method === 'etisalat_cash'
                ? 'رقم محفظة اتصالات كاش المحول منها'
                : method === 'meeza'
                ? 'رقم بطاقة ميزة (16 رقماً)'
                : 'رقم بطاقة فيزا أو ماستركارد (16 رقماً)'}
            </label>
            <input
              id="checkout-account"
              type="text"
              dir="ltr"
              value={accountOrCard}
              onChange={(e) => {
                setAccountOrCard(e.target.value);
                if (error) setError(null);
              }}
              placeholder={methodMeta.placeholder}
              className="h-11 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3.5 text-left text-sm text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
            />
          </div>

          {isManualEtisalatDemo && (
            <div className="space-y-1.5">
              <label
                htmlFor="checkout-transfer-receipt"
                className="block text-xs font-semibold text-slate-300"
              >
                رقم إيصال / مرجع التحويل (اتصالات كاش)
              </label>
              <input
                id="checkout-transfer-receipt"
                type="text"
                dir="ltr"
                value={transferReceipt}
                onChange={(e) => {
                  setTransferReceipt(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="مثال: EC-948201"
                className="h-11 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3.5 text-left text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          {isCardMethod && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label htmlFor="checkout-expiry" className="block text-xs font-semibold text-slate-300">
                  تاريخ الانتهاء
                </label>
                <input
                  id="checkout-expiry"
                  type="text"
                  dir="ltr"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  placeholder="MM/YY"
                  maxLength={5}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-left text-sm text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="checkout-cvv" className="block text-xs font-semibold text-slate-300">
                  رمز الأمان (CVV)
                </label>
                <input
                  id="checkout-cvv"
                  type="password"
                  dir="ltr"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value)}
                  placeholder="123"
                  maxLength={4}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-left text-sm text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
                />
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          {pendingReceipt && (
            <div
              role="status"
              className="rounded-2xl border border-amber-400/35 bg-amber-500/15 p-3.5 text-xs text-amber-100 space-y-2"
            >
              <p className="flex items-center gap-1.5 font-bold text-amber-300">
                <Clock className="h-4 w-4" />
                تم حفظ الطلب بحالة: بانتظار المراجعة (pending_review)
              </p>
              <p className="text-[11px] text-amber-100/90">
                لم يتم إضافة {pendingReceipt.coins} عملة بعد — سيُضاف الرصيد فور اعتماد الطلب من شاشة المراجعة.
              </p>
              <p className="text-[11px]">
                الوسيلة: <bdi dir="ltr">{pendingReceipt.maskedTarget}</bdi> · الإيصال:{' '}
                <bdi dir="ltr" className="font-mono font-bold">
                  {pendingReceipt.receiptRef}
                </bdi>{' '}
                · المرجع:{' '}
                <bdi dir="ltr" className="font-mono font-bold">
                  {pendingReceipt.referenceCode}
                </bdi>
              </p>
              {onOpenReviewQueue && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenReviewQueue();
                  }}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-[11px] font-bold text-[#0B0C10] hover:bg-amber-300"
                >
                  فتح شاشة المراجعة (Approve / Reject)
                </button>
              )}
            </div>
          )}

          {successReceipt && (
            <div
              role="status"
              className="rounded-2xl border border-emerald-500/30 bg-emerald-500/15 p-3.5 text-xs text-emerald-200 space-y-1"
            >
              <p className="flex items-center gap-1.5 font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                تم شحن {successReceipt.coins} عملة بنجاح ({successReceipt.amountEgp} ج.م)
              </p>
              <p>
                الوسيلة: {successReceipt.maskedTarget} · المرجع:{' '}
                <bdi dir="ltr" className="font-mono font-bold">
                  {successReceipt.referenceCode}
                </bdi>
              </p>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-white/10 px-4 text-xs font-medium text-slate-300 hover:bg-white/5"
            >
              إغلاق
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#FF2D55] px-6 text-xs font-bold text-white hover:bg-[#e6264b] disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isManualEtisalatDemo
                  ? `إرسال طلب الشحن للمراجعة (${pkg.egpPrice.toLocaleString('en-US')} ج.م)`
                  : `ادفع ${pkg.egpPrice.toLocaleString('en-US')} ج.م واحصل على ${pkg.coins.toLocaleString('en-US')} عملة`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
