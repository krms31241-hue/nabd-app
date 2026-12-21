import { useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Coins,
  CreditCard,
  Eye,
  EyeOff,
  Gift,
  Megaphone,
  Radio,
  ReceiptText,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  BalanceEventItem,
  PromoteCampaign,
  SubscriptionItem,
} from '../types/creatorTools';
import { INITIATIVE_CONTENT } from '../i18n/initiativeContent';
import type {
  MaintenanceModeState,
  ReliefOrgItem,
  WalletHistoryFilter,
} from '../types/platform';
import type { WalletState } from '../types/social';
import { buildWalletHistoryRows, filterWalletHistory } from '../utils/platformEngine';
import { coinsToPayoutEgp } from '../utils/paymentEngine';
import { formatCompactCount } from '../utils/socialEngine';
import { CreatorAgreementInlineLine } from './CreatorAgreementModal';
import { FreeLaunchBanner, PalestineInitiativeCard } from './PalestineInitiativeCard';

interface BalanceViewProps {
  wallet: WalletState;
  paymentsMode: 'demo' | 'live';
  canClaimDaily: boolean;
  events: BalanceEventItem[];
  subscriptions: SubscriptionItem[];
  promoteBalanceEgp: number;
  onClaimDailyReward: () => void;
  onClaimBalanceEvent: (eventId: string) => void;
  onToggleSubscription: (subscriptionId: string) => void;
  onOpenCheckout: () => void;
  onOpenWalletTab: () => void;
  onOpenPromote: () => void;
  campaigns?: PromoteCampaign[];
  maintenance?: MaintenanceModeState;
  gazaWhitelist?: ReliefOrgItem[];
  freeLaunchMode?: boolean;
  onOpenPolicies?: () => void;
  onOpenAgreement?: () => void;
}

export function BalanceView({
  wallet,
  paymentsMode,
  canClaimDaily,
  events,
  subscriptions,
  promoteBalanceEgp,
  onClaimDailyReward,
  onClaimBalanceEvent,
  onToggleSubscription,
  onOpenCheckout,
  onOpenWalletTab,
  onOpenPromote,
  campaigns = [],
  maintenance,
  gazaWhitelist = [],
  freeLaunchMode = false,
  onOpenPolicies,
  onOpenAgreement,
}: BalanceViewProps) {
  const { t, locale } = useLanguage();
  const initCopy = INITIATIVE_CONTENT[locale];
  const [hideAmounts, setHideAmounts] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<WalletHistoryFilter>('all');

  const allHistoryRows = buildWalletHistoryRows(wallet, campaigns);
  const filteredHistoryRows = filterWalletHistory(allHistoryRows, historyFilter);

  const withdrawnCoins = wallet.creatorWithdrawnCoins ?? 0;
  const availableCreatorCoins = Math.max(0, wallet.creatorEarningsCoins - withdrawnCoins);
  const pendingPayoutCoins = (wallet.payouts ?? [])
    .filter((p) => !p.status || p.status === 'pending_payout' || p.status === 'approved')
    .reduce((sum, p) => sum + p.amountCoins, 0);

  const coinsEgp = coinsToPayoutEgp(wallet.viewerCoins);
  const creatorAvailableEgp = coinsToPayoutEgp(availableCreatorCoins);
  const totalEstimatedEgp = Number((coinsEgp + creatorAvailableEgp).toFixed(2));
  const liveRewardsTotal = events
    .filter((e) => e.category === 'live_reward' && e.claimed)
    .reduce((sum, e) => sum + e.rewardCoins, 0);

  const displayMoney = (val: number) =>
    hideAmounts ? '•••••' : `${val.toLocaleString('en-US')} ج.م`;
  const displayCoins = (val: number) =>
    hideAmounts ? '••••' : `${formatCompactCount(val)} عملة`;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 pb-24 lg:pb-10">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white">{t('balanceTitle')}</h1>
            {paymentsMode === 'demo' && (
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                {t('demoEstimatedBadge')}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400">
            {t('balanceSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setHideAmounts((prev) => !prev)}
            className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#14161D] px-3.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            {hideAmounts ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            <span>{hideAmounts ? t('showBalance') : t('hideBalance')}</span>
          </button>
          <button
            type="button"
            disabled={Boolean(maintenance?.topupsPaused) || freeLaunchMode}
            title={freeLaunchMode ? initCopy.freeLaunchTopupDisabled : undefined}
            onClick={onOpenCheckout}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#FF2D55] px-4 text-xs font-semibold text-white hover:bg-[#e6264b] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Coins className="h-4 w-4" />
            <span>{t('topUpCoins')}</span>
          </button>
        </div>
      </header>

      {freeLaunchMode && <FreeLaunchBanner />}

      {maintenance?.topupsPaused && (
        <div
          role="status"
          className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-200"
        >
          {maintenance.notice?.trim() ||
            'تم إيقاف طلبات شحن العملات مؤقتاً لأعمال الصيانة الدورية. يمكنك متابعة تصفح الرصيد والسجل بشكل طبيعي.'}
        </div>
      )}

      {/* Primary Estimated Balance Hero */}
      <section className="rounded-2xl border border-white/10 bg-[#14161D] p-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-400">
              الرصيد التقديري الإجمالي (عملات + أرباح متاحة)
            </p>
            <p className="text-3xl sm:text-4xl font-bold text-white tabular-nums tracking-tight">
              {displayMoney(totalEstimatedEgp)}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>رصيد العملات: {displayCoins(wallet.viewerCoins)}</span>
              <span aria-hidden="true">·</span>
              <span>معلّق للسحب: {displayCoins(pendingPayoutCoins)}</span>
              <span aria-hidden="true">·</span>
              <span>رصيد الترويج: {displayMoney(promoteBalanceEgp)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenWalletTab}
              className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
            >
              <Wallet className="h-4 w-4 text-emerald-400" />
              <span>إدارة السحب والشحن</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenPromote}
              className="flex h-10 items-center gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 text-xs font-semibold text-sky-300 hover:bg-sky-500/20 transition-colors"
            >
              <Megaphone className="h-4 w-4" />
              <span>أدوات الترويج</span>
            </button>
          </div>
        </div>
      </section>

      {onOpenAgreement && (
        <CreatorAgreementInlineLine onOpenAgreement={onOpenAgreement} />
      )}

      {/* Core Metric Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>العملات المتاحة</span>
            <Coins className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-xl font-bold text-white tabular-nums">
            {displayCoins(wallet.viewerCoins)}
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            تعادل {displayMoney(coinsEgp)}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>الربح المتاح (70% صافي)</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="text-xl font-bold text-emerald-400 tabular-nums">
            {displayCoins(availableCreatorCoins)}
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            تعادل {displayMoney(creatorAvailableEgp)}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>مكافآت LIVE المحصّلة</span>
            <Radio className="h-4 w-4 text-[#FF2D55]" />
          </div>
          <p className="text-xl font-bold text-white tabular-nums">
            {displayCoins(liveRewardsTotal)}
          </p>
          <p className="text-xs text-slate-400">من فعاليات البث المباشر</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>عدد المعاملات</span>
            <ReceiptText className="h-4 w-4 text-sky-400" />
          </div>
          <p className="text-xl font-bold text-white tabular-nums">
            {wallet.transactions.length + (wallet.topUpOrders?.length ?? 0) + (wallet.payouts?.length ?? 0)}
          </p>
          <p className="text-xs text-slate-400">هدايا وشحن وطلبات سحب</p>
        </div>
      </section>

      {/* Palestine & Gaza Support Initiative Card (Independent, 100% Opt-in, 0% Fees) */}
      <PalestineInitiativeCard
        whitelist={gazaWhitelist}
        paymentsMode={paymentsMode}
        onOpenPolicies={onOpenPolicies}
      />

      {/* Events & LIVE Rewards + Subscriptions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Gift className="h-4 w-4 text-amber-400" />
              <span>الفعاليات ومكافآت LIVE</span>
            </h2>
            {canClaimDaily && (
              <button
                type="button"
                onClick={onClaimDailyReward}
                className="flex h-8 items-center gap-1.5 rounded-lg bg-amber-500/20 px-3 text-xs font-semibold text-amber-300 hover:bg-amber-500/30 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>المكافأة اليومية</span>
              </button>
            )}
          </div>

          <ul className="divide-y divide-white/10">
            {events.map((evt) => (
              <li
                key={evt.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-white">{evt.title}</p>
                  <p className="text-xs text-slate-400">{evt.description}</p>
                  <p className="text-xs text-slate-400">
                    <span>{evt.category === 'live_reward' ? 'مكافأة LIVE' : 'فعالية'}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold text-amber-300 tabular-nums">
                      <span dir="ltr">+{evt.rewardCoins}</span> عملة
                    </span>
                  </p>
                </div>
                {evt.claimed ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>تم الاستلام</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onClaimBalanceEvent(evt.id)}
                    className="h-9 rounded-lg border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-white hover:bg-white/15 transition-colors whitespace-nowrap"
                  >
                    استلام تجريبي
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <CreditCard className="h-4 w-4 text-sky-400" />
              <span>مدير الاشتراكات</span>
            </h2>
            <span className="text-xs text-slate-400">إدارة محلية تجريبية</span>
          </div>

          <ul className="divide-y divide-white/10">
            {subscriptions.map((sub) => (
              <li
                key={sub.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-white">{sub.name}</p>
                  <p className="text-xs text-slate-400">{sub.tierLabel}</p>
                  <p className="text-xs text-slate-400 tabular-nums">
                    {hideAmounts ? '•••' : `${sub.priceEgpMonthly} ج.م/شهرياً`}
                    <span aria-hidden="true"> · </span>
                    <span>{sub.renewsAtLabel}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSubscription(sub.id)}
                  className={`h-9 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    sub.status === 'active'
                      ? 'border border-white/15 bg-white/5 text-slate-200 hover:bg-rose-500/15 hover:text-rose-300'
                      : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                  }`}
                >
                  {sub.status === 'active' ? 'إيقاف مؤقت' : 'إعادة التفعيل'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Detailed Filterable Wallet Transaction History */}
      <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <CalendarDays className="h-4 w-4 text-slate-300" />
            <span>السجل التفصيلي للمعاملات ({filteredHistoryRows.length})</span>
          </h2>
          <button
            type="button"
            onClick={onOpenWalletTab}
            className="text-xs font-semibold text-[#FF2D55] hover:underline"
          >
            عرض السجل الكامل في المحفظة
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="تصفية سجل المعاملات">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'gifts', label: 'الهدايا' },
              { id: 'topup', label: 'الشحن' },
              { id: 'payout', label: 'السحب' },
              { id: 'promote', label: 'الترويج' },
            ] as Array<{ id: WalletHistoryFilter; label: string }>
          ).map((chip) => {
            const active = historyFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setHistoryFilter(chip.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#FF2D55] text-white'
                    : 'border border-white/10 bg-[#0B0C10] text-slate-300 hover:text-white'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {filteredHistoryRows.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            لا توجد معاملات مطابقة لهذا التصنيف حالياً.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="pb-2.5 pe-3 text-start font-medium">النوع</th>
                  <th className="pb-2.5 px-3 text-start font-medium">الوصف</th>
                  <th className="pb-2.5 px-3 text-start font-medium">الجهة / الوسيلة</th>
                  <th className="pb-2.5 px-3 text-start font-medium">القيمة</th>
                  <th className="pb-2.5 px-3 text-start font-medium">الحالة</th>
                  <th className="pb-2.5 ps-3 text-start font-medium">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs">
                {filteredHistoryRows.slice(0, 20).map((row) => {
                  const kindLabel =
                    row.kind === 'gifts'
                      ? 'هدية'
                      : row.kind === 'topup'
                        ? 'شحن'
                        : row.kind === 'payout'
                          ? 'سحب'
                          : 'ترويج';
                  const statusClass =
                    row.status === 'completed' || row.status === 'approved' || row.status === 'paid' || row.status === 'active'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : row.status === 'rejected'
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-amber-500/15 text-amber-300';
                  return (
                    <tr key={row.id}>
                      <td className="py-3 pe-3 font-semibold text-slate-200">{kindLabel}</td>
                      <td className="py-3 px-3">
                        <p className="font-medium text-white">{row.title}</p>
                        {row.referenceCode && (
                          <p className="font-mono text-[10px] text-slate-500">
                            <bdi dir="ltr">{row.referenceCode}</bdi>
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-300">{row.counterparty}</td>
                      <td className="py-3 px-3 font-semibold text-amber-300 tabular-nums">
                        {hideAmounts ? '••••' : row.amountLabel}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${statusClass}`}>
                          <bdi dir="ltr">{row.statusLabel}</bdi>
                        </span>
                      </td>
                      <td className="py-3 ps-3 text-slate-400">{row.dateLabel}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
