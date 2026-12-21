import { useMemo, useState, type FormEvent } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  FileText,
  Film,
  Gift,
  Link2,
  Megaphone,
  Radio,
  ShieldCheck,
  ShoppingBag,
  TicketPercent,
  TrendingUp,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  PromoteCampaign,
  PromoteCreativeKind,
  PromoteGoalId,
  PromoteOrderStatus,
  PromotePaymentMethodId,
  PromoteStoreState,
} from '../types/creatorTools';
import type { LiveRoom, ReelPost, UserProfile } from '../types/social';
import {
  PROMOTE_CTAS,
  PROMOTE_GOALS,
  buildPromoteCampaign,
  calculatePromoteQuote,
} from '../utils/creatorToolsEngine';
import { formatCompactCount } from '../utils/socialEngine';

interface PromoteViewProps {
  currentUser: UserProfile;
  posts: ReelPost[];
  liveRooms: LiveRoom[];
  promoteState: PromoteStoreState;
  paymentsMode: 'demo' | 'live';
  onCreateCampaign: (campaign: PromoteCampaign, usedVoucherId?: string) => void;
  onUpdateCampaignStatus: (campaignId: string, nextStatus: PromoteOrderStatus) => void;
  onClaimPromoteReward: () => void;
}

type PromoteTab = 'create' | 'dashboard' | 'me';

const STATUS_FILTERS: Array<{ id: 'all' | PromoteOrderStatus; key: 'promoteStatusAll' | 'promoteStatusPending' | 'promoteStatusReview' | 'promoteStatusActive' | 'promoteStatusCompleted' | 'promoteStatusClosed' }> = [
  { id: 'all', key: 'promoteStatusAll' },
  { id: 'pending', key: 'promoteStatusPending' },
  { id: 'under_review', key: 'promoteStatusReview' },
  { id: 'active', key: 'promoteStatusActive' },
  { id: 'completed', key: 'promoteStatusCompleted' },
  { id: 'closed', key: 'promoteStatusClosed' },
];

const STATUS_LABEL_KEYS: Record<PromoteOrderStatus, 'promoteStatusPending' | 'promoteStatusReview' | 'promoteStatusActive' | 'promoteStatusCompleted' | 'promoteStatusClosed'> = {
  pending: 'promoteStatusPending',
  under_review: 'promoteStatusReview',
  active: 'promoteStatusActive',
  completed: 'promoteStatusCompleted',
  closed: 'promoteStatusClosed',
};

const GOAL_ICONS: Record<PromoteGoalId, typeof TrendingUp> = {
  account_boost: UserPlus,
  sales: ShoppingBag,
  live_boost: Radio,
  engaged_visits: TrendingUp,
};

const GOAL_TITLE_KEYS: Record<
  PromoteGoalId,
  'promoteGoalAccountBoost' | 'promoteGoalSales' | 'promoteGoalLiveBoost' | 'promoteGoalEngagedVisits'
> = {
  account_boost: 'promoteGoalAccountBoost',
  sales: 'promoteGoalSales',
  live_boost: 'promoteGoalLiveBoost',
  engaged_visits: 'promoteGoalEngagedVisits',
};

const GOAL_DESC_KEYS: Record<
  PromoteGoalId,
  | 'promoteGoalAccountBoostDesc'
  | 'promoteGoalSalesDesc'
  | 'promoteGoalLiveBoostDesc'
  | 'promoteGoalEngagedVisitsDesc'
> = {
  account_boost: 'promoteGoalAccountBoostDesc',
  sales: 'promoteGoalSalesDesc',
  live_boost: 'promoteGoalLiveBoostDesc',
  engaged_visits: 'promoteGoalEngagedVisitsDesc',
};

export function PromoteView({
  currentUser,
  posts,
  liveRooms,
  promoteState,
  paymentsMode,
  onCreateCampaign,
  onUpdateCampaignStatus,
  onClaimPromoteReward,
}: PromoteViewProps) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<PromoteTab>('create');

  // Create form state
  const [goal, setGoal] = useState<PromoteGoalId>('account_boost');
  const [creativeKind, setCreativeKind] = useState<PromoteCreativeKind>('video');
  const ownPosts = useMemo(
    () => posts.filter((p) => p.creatorId === currentUser.id),
    [posts, currentUser.id]
  );
  const videoOptions = ownPosts.length > 0 ? ownPosts : posts.slice(0, 6);
  const [selectedCreativeId, setSelectedCreativeId] = useState<string>(
    videoOptions[0]?.id ?? liveRooms[0]?.id ?? ''
  );
  const [landingUrl, setLandingUrl] = useState('');
  const [ctaLabel, setCtaLabel] = useState<string>(PROMOTE_CTAS[0]);
  const [budgetEgp, setBudgetEgp] = useState(250);
  const [durationDays, setDurationDays] = useState(3);
  const [selectedVoucherId, setSelectedVoucherId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] =
    useState<PromotePaymentMethodId>('etisalat_cash_manual');
  const [etisalatWallet, setEtisalatWallet] = useState('');
  const [receiptRef, setReceiptRef] = useState('');
  const [formFeedback, setFormFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  // Dashboard filters
  const [dashKind, setDashKind] = useState<'all' | PromoteCreativeKind>('all');
  const [dashDays, setDashDays] = useState<7 | 14 | 30>(7);
  const [statusFilter, setStatusFilter] = useState<'all' | PromoteOrderStatus>('all');
  const [expandedInvoiceId, setExpandedInvoiceId] = useState<string | null>(null);

  const activeVoucher = useMemo(
    () => promoteState.vouchers.find((v) => v.id === selectedVoucherId && !v.used) ?? null,
    [promoteState.vouchers, selectedVoucherId]
  );

  const quote = useMemo(
    () =>
      calculatePromoteQuote({
        goal,
        budgetEgp,
        durationDays,
        voucher: activeVoucher,
      }),
    [goal, budgetEgp, durationDays, activeVoucher]
  );

  const handleSelectGoal = (nextGoal: PromoteGoalId) => {
    setGoal(nextGoal);
    const meta = PROMOTE_GOALS.find((g) => g.id === nextGoal);
    if (meta) {
      setCtaLabel(meta.defaultCta);
      setCreativeKind(meta.defaultCreativeKind);
      if (meta.defaultCreativeKind === 'live' && liveRooms[0]) {
        setSelectedCreativeId(liveRooms[0].id);
      } else if (meta.defaultCreativeKind === 'video' && videoOptions[0]) {
        setSelectedCreativeId(videoOptions[0].id);
      }
    }
  };

  const handleSubmitCampaign = (e: FormEvent) => {
    e.preventDefault();
    setFormFeedback(null);

    const creativeTitle =
      creativeKind === 'video'
        ? videoOptions.find((p) => p.id === selectedCreativeId)?.caption.slice(0, 60) ?? 'مقطع فيديو'
        : liveRooms.find((r) => r.id === selectedCreativeId)?.title ?? 'بث مباشر LIVE';

    const result = buildPromoteCampaign({
      goal,
      creativeKind,
      creativeId: selectedCreativeId,
      creativeTitle,
      landingUrl,
      ctaLabel,
      budgetEgp,
      durationDays,
      paymentMethod,
      etisalatWallet: paymentMethod === 'etisalat_cash_manual' ? etisalatWallet : undefined,
      receiptRef: paymentMethod === 'etisalat_cash_manual' ? receiptRef : undefined,
      voucher: activeVoucher,
    });

    if (!result.ok) {
      setFormFeedback({ type: 'err', msg: (result as { error?: string }).error ?? 'تعذر إنشاء الحملة' });
      return;
    }

    onCreateCampaign(
      result.campaign,
      activeVoucher && quote.discountEgp > 0 ? activeVoucher.id : undefined
    );
    setFormFeedback({
      type: 'ok',
      msg:
        result.campaign.status === 'under_review'
          ? `تم إنشاء طلب الترويج ${result.campaign.invoice.invoiceNumber} بحالة قيد المراجعة (اتصالات كاش يدوي).`
          : `تم إنشاء الحملة التجريبية ${result.campaign.invoice.invoiceNumber} وإصدار الفاتورة بنجاح.`,
    });
    setEtisalatWallet('');
    setReceiptRef('');
    setSelectedVoucherId('');
    setActiveTab('dashboard');
  };

  const dashboardCampaigns = useMemo(() => {
    const cutoff = Date.now() - dashDays * 86400_000;
    return promoteState.campaigns.filter((c) => {
      if (dashKind !== 'all' && c.creativeKind !== dashKind) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      const createdMs = new Date(c.createdAtIso).getTime();
      if (!Number.isNaN(createdMs) && createdMs < cutoff) return false;
      return true;
    });
  }, [promoteState.campaigns, dashKind, statusFilter, dashDays]);

  const kpis = useMemo(() => {
    return dashboardCampaigns.reduce(
      (acc, c) => ({
        spent: acc.spent + c.spentEgp,
        views: acc.views + c.viewsGenerated,
        profileViews: acc.profileViews + c.profileViews,
        followers: acc.followers + c.newFollowers,
      }),
      { spent: 0, views: 0, profileViews: 0, followers: 0 }
    );
  }, [dashboardCampaigns]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 pb-24 lg:pb-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white">{t('promoteTitle')}</h1>
            {paymentsMode === 'demo' && (
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                {t('safeDemoBadge')}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400">
            {t('promoteSubtitle')}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#14161D] p-1" role="tablist">
          {(
            [
              { id: 'create', label: t('promoteCreate'), icon: Megaphone },
              { id: 'dashboard', label: t('promoteDashboard'), icon: BarChart3 },
              { id: 'me', label: t('promoteMe'), icon: Wallet },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#FF2D55] text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {formFeedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            formFeedback.type === 'ok'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
          }`}
        >
          {formFeedback.msg}
        </div>
      )}

      {/* TAB 1: CREATE */}
      {activeTab === 'create' && (
        <form onSubmit={handleSubmitCampaign} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* Goals */}
            <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
              <h2 className="text-sm font-bold text-white">{t('promoteStepGoal')}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PROMOTE_GOALS.map((g) => {
                  const Icon = GOAL_ICONS[g.id];
                  const selected = goal === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => handleSelectGoal(g.id)}
                      className={`flex flex-col items-start gap-1.5 rounded-xl border p-4 text-right transition-colors ${
                        selected
                          ? 'border-[#FF2D55] bg-[#FF2D55]/10 text-white'
                          : 'border-white/10 bg-white/[0.02] text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-bold">
                        <Icon className={`h-4 w-4 ${selected ? 'text-[#FF2D55]' : 'text-slate-400'}`} />
                        {t(GOAL_TITLE_KEYS[g.id])}
                      </span>
                      <span className="text-xs text-slate-400 leading-relaxed">
                        {t(GOAL_DESC_KEYS[g.id])}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Creative + Landing URL + CTA */}
            <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">{t('promoteStepCreative')}</h2>
                <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCreativeKind('video');
                      if (videoOptions[0]) setSelectedCreativeId(videoOptions[0].id);
                    }}
                    className={`flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-semibold ${
                      creativeKind === 'video' ? 'bg-white text-[#0B0C10]' : 'text-slate-300'
                    }`}
                  >
                    <Film className="h-3.5 w-3.5" />
                    {t('promoteVideoLabel')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreativeKind('live');
                      if (liveRooms[0]) setSelectedCreativeId(liveRooms[0].id);
                    }}
                    className={`flex h-7 items-center gap-1 rounded-md px-2.5 text-xs font-semibold ${
                      creativeKind === 'live' ? 'bg-white text-[#0B0C10]' : 'text-slate-300'
                    }`}
                  >
                    <Radio className="h-3.5 w-3.5" />
                    LIVE
                  </button>
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs text-slate-400">
                  {creativeKind === 'video' ? t('promoteSelectVideo') : t('promoteSelectLive')}
                </span>
                <select
                  value={selectedCreativeId}
                  onChange={(e) => setSelectedCreativeId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-sm text-white focus:border-[#FF2D55] focus:outline-none"
                >
                  {creativeKind === 'video'
                    ? videoOptions.map((post) => (
                        <option key={post.id} value={post.id}>
                          {post.caption.slice(0, 60)}
                        </option>
                      ))
                    : liveRooms.map((room) => (
                        <option key={room.id} value={room.id}>
                          {room.title}
                        </option>
                      ))}
                </select>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="flex items-center gap-1.5 text-xs text-slate-400">
                    <Link2 className="h-3.5 w-3.5" />
                    رابط الهبوط (اختياري)
                  </span>
                  <input
                    type="url"
                    dir="ltr"
                    value={landingUrl}
                    onChange={(e) => setLandingUrl(e.target.value)}
                    placeholder="https://example.com/offer"
                    className="h-11 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs text-slate-400">زر الإجراء (CTA)</span>
                  <select
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    className="h-11 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-sm text-white focus:border-[#FF2D55] focus:outline-none"
                  >
                    {PROMOTE_CTAS.map((cta) => (
                      <option key={cta} value={cta}>
                        {cta}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </section>

            {/* Budget & Duration */}
            <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-5">
              <h2 className="text-sm font-bold text-white">{t('promoteStepBudget')}</h2>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">ميزانية الحملة (ج.م)</span>
                  <span className="font-bold text-white tabular-nums">{budgetEgp} ج.م</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={5000}
                  step={50}
                  value={budgetEgp}
                  onChange={(e) => setBudgetEgp(Number(e.target.value))}
                  className="w-full accent-[#FF2D55]"
                />
                <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>100 ج.م</span>
                  <span>5,000 ج.م</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">مدة الترويج (أيام)</span>
                  <span className="font-bold text-white tabular-nums">
                    {durationDays === 1 ? 'يوم واحد' : durationDays === 2 ? 'يومان' : durationDays <= 10 ? `${durationDays} أيام` : `${durationDays} يوماً`}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={14}
                  step={1}
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="w-full accent-[#FF2D55]"
                />
                <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
                  <span>يوم واحد</span>
                  <span>14 يوماً</span>
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="flex items-center gap-1.5 text-xs text-slate-400">
                  <TicketPercent className="h-3.5 w-3.5" />
                  قسيمة خصم متاحة
                </span>
                <select
                  value={selectedVoucherId}
                  onChange={(e) => setSelectedVoucherId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
                >
                  <option value="">بدون قسيمة خصم</option>
                  {promoteState.vouchers
                    .filter((v) => !v.used)
                    .map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.code} — خصم {v.discountPercent}% (حد أدنى {v.minBudgetEgp} ج.م)
                      </option>
                    ))}
                </select>
              </label>
            </section>

            {/* Safe Payment Methods */}
            <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">{t('promoteStepPayment')}</h2>
                <span className="flex items-center gap-1 text-[11px] text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  لا تُطلب أي أرقام بطاقات أو CVV
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('etisalat_cash_manual')}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-right transition-colors ${
                    paymentMethod === 'etisalat_cash_manual'
                      ? 'border-[#FF2D55] bg-[#FF2D55]/10 text-white'
                      : 'border-white/10 bg-white/[0.02] text-slate-300'
                  }`}
                >
                  <span className="text-sm font-bold">اتصالات كاش (يدوي/قيد المراجعة)</span>
                  <span className="text-xs text-slate-400">
                    إرفاق مرجع التحويل لمراجعته واعتماده.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card_fawry_demo')}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-3.5 text-right transition-colors ${
                    paymentMethod === 'card_fawry_demo'
                      ? 'border-[#FF2D55] bg-[#FF2D55]/10 text-white'
                      : 'border-white/10 bg-white/[0.02] text-slate-300'
                  }`}
                >
                  <span className="text-sm font-bold">بطاقات/فوري (وضع تجريبي)</span>
                  <span className="text-xs text-slate-400">
                    محاكاة دفع فوري بدون أي بيانات بطاقة حقيقية.
                  </span>
                </button>
              </div>

              {paymentMethod === 'etisalat_cash_manual' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <label className="block space-y-1.5">
                    <span className="text-xs text-slate-400">رقم محفظة اتصالات كاش (011...)</span>
                    <input
                      type="tel"
                      dir="ltr"
                      value={etisalatWallet}
                      onChange={(e) => setEtisalatWallet(e.target.value)}
                      placeholder="011xxxxxxxx"
                      className="h-10 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-xs text-slate-400">رقم مرجع التحويل / الإيصال</span>
                    <input
                      type="text"
                      dir="ltr"
                      value={receiptRef}
                      onChange={(e) => setReceiptRef(e.target.value)}
                      placeholder="TRX-994412"
                      className="h-10 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
                    />
                  </label>
                </div>
              ) : (
                <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                  في الوضع التجريبي لا نقوم بتحصيل أو حفظ أي أرقام بطاقات أو رمز CVV حقيقي.
                </p>
              )}
            </section>
          </div>

          {/* Right Summary / Quote & Invoice Preview */}
          <aside className="space-y-4">
            <div className="sticky top-6 rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
              <h2 className="text-sm font-bold text-white">{t('promoteSummaryTitle')}</h2>

              <div className="rounded-xl bg-[#0B0C10] p-4 space-y-1.5">
                <p className="text-xs text-slate-400">الوصول التقديري</p>
                <p className="text-xl font-bold text-white tabular-nums">
                  <span dir="ltr">
                    {formatCompactCount(quote.estimatedReachMin)} – {formatCompactCount(quote.estimatedReachMax)}
                  </span>
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  عرض ملف متوقع: ~{formatCompactCount(quote.estProfileViews)} · متابعون: ~{formatCompactCount(quote.estNewFollowers)}
                </p>
              </div>

              <dl className="space-y-2.5 text-xs border-t border-white/10 pt-4">
                <div className="flex justify-between">
                  <dt className="text-slate-400">الميزانية الأساسية</dt>
                  <dd className="text-white tabular-nums">{quote.subtotalEgp.toFixed(2)} ج.م</dd>
                </div>
                {quote.discountEgp > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-emerald-400">خصم القسيمة</dt>
                    <dd className="text-emerald-400 tabular-nums">-{quote.discountEgp.toFixed(2)} ج.م</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-slate-400">ضريبة القيمة المضافة (14%)</dt>
                  <dd className="text-white tabular-nums">{quote.vatEgp.toFixed(2)} ج.م</dd>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2.5 text-sm font-bold">
                  <dt className="text-white">الإجمالي المستحق</dt>
                  <dd className="text-[#FF2D55] tabular-nums">{quote.totalEgp.toFixed(2)} ج.م</dd>
                </div>
              </dl>

              <button
                type="submit"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FF2D55] text-sm font-bold text-white hover:bg-[#e6264b] transition-colors"
              >
                <Megaphone className="h-4 w-4" />
                <span>
                  {paymentMethod === 'etisalat_cash_manual'
                    ? 'إرسال طلب الترويج للمراجعة'
                    : 'إنشاء حملة تجريبية الآن'}
                </span>
              </button>
            </div>
          </aside>
        </form>
      )}

      {/* TAB 2: DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#14161D] p-1">
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'video', label: 'فيديو' },
                  { id: 'live', label: 'LIVE' },
                ] as const
              ).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setDashKind(k.id)}
                  className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
                    dashKind === k.id ? 'bg-white text-[#0B0C10]' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {k.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#14161D] p-1">
              {([7, 14, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setDashDays(days)}
                  className={`h-8 rounded-lg px-3 text-xs font-semibold transition-colors ${
                    dashDays === days ? 'bg-[#FF2D55] text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {days} أيام
                </button>
              ))}
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-1.5">
              <p className="flex items-center justify-between text-xs text-slate-400">
                <span>{t('promoteKpiSpent')}</span>
                <CreditCard className="h-4 w-4 text-amber-400" />
              </p>
              <p className="text-xl font-bold text-white tabular-nums">{kpis.spent} {t('promoteCurrency')}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-1.5">
              <p className="flex items-center justify-between text-xs text-slate-400">
                <span>{t('promoteKpiViews')}</span>
                <Eye className="h-4 w-4 text-sky-400" />
              </p>
              <p className="text-xl font-bold text-white tabular-nums">
                {formatCompactCount(kpis.views)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-1.5">
              <p className="flex items-center justify-between text-xs text-slate-400">
                <span>{t('promoteKpiProfileViews')}</span>
                <TrendingUp className="h-4 w-4 text-emerald-400" />
              </p>
              <p className="text-xl font-bold text-white tabular-nums">
                {formatCompactCount(kpis.profileViews)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-1.5">
              <p className="flex items-center justify-between text-xs text-slate-400">
                <span>{t('promoteKpiFollowers')}</span>
                <UserPlus className="h-4 w-4 text-[#FF2D55]" />
              </p>
              <p className="text-xl font-bold text-white tabular-nums">
                {formatCompactCount(kpis.followers)}
              </p>
            </div>
          </div>

          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10" role="tablist">
            {STATUS_FILTERS.map((sf) => (
              <button
                key={sf.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === sf.id}
                onClick={() => setStatusFilter(sf.id)}
                className={`min-h-[42px] shrink-0 border-b-2 px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === sf.id
                    ? 'border-[#FF2D55] text-white'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                {t(sf.key)}
              </button>
            ))}
          </div>

          {/* Campaigns List */}
          <section className="space-y-3">
            {dashboardCampaigns.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#14161D] px-6 py-10 text-center text-sm text-slate-400">
                {t('promoteNoCampaigns')}
              </div>
            ) : (
              dashboardCampaigns.map((c) => {
                const expanded = expandedInvoiceId === c.id;
                return (
                  <article
                    key={c.id}
                    className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-white">{c.creativeTitle}</p>
                        <p className="text-xs text-slate-400 tabular-nums">
                          {c.creativeKind === 'live' ? 'LIVE' : 'فيديو'}
                          <span aria-hidden="true"> · </span>
                          {PROMOTE_GOALS.find((g) => g.id === c.goal)?.label}
                          <span aria-hidden="true"> · </span>
                          {t(STATUS_LABEL_KEYS[c.status])}
                          <span aria-hidden="true"> · </span>
                          {c.maskedPaymentRef}
                        </p>
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold text-white tabular-nums">
                          {c.invoice.totalEgp.toFixed(2)} ج.م
                        </p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          {c.durationDays} أيام · #{c.invoice.invoiceNumber}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 tabular-nums">
                        <span>المشاهدات: {formatCompactCount(c.viewsGenerated)}</span>
                        <span>عرض الملف: {formatCompactCount(c.profileViews)}</span>
                        <span>متابعون: {formatCompactCount(c.newFollowers)}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {c.status === 'under_review' && paymentsMode === 'demo' && (
                          <button
                            type="button"
                            onClick={() => onUpdateCampaignStatus(c.id, 'active')}
                            className="h-8 rounded-lg bg-emerald-500/20 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30"
                          >
                            تفعيل تجريبي
                          </button>
                        )}
                        {c.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => onUpdateCampaignStatus(c.id, 'closed')}
                            className="h-8 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-200 hover:bg-rose-500/15 hover:text-rose-300"
                          >
                            {t('promoteCloseCampaign')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setExpandedInvoiceId(expanded ? null : c.id)}
                          className="flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-200 hover:bg-white/10"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>{t('promoteInvoiceBtn')}</span>
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="rounded-xl bg-[#0B0C10] p-4 text-xs text-slate-300 grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                        <div>
                          <p className="text-slate-500">الأساسي</p>
                          <p className="font-semibold text-white">{c.invoice.subtotalEgp.toFixed(2)} ج.م</p>
                        </div>
                        <div>
                          <p className="text-slate-500">الخصم</p>
                          <p className="font-semibold text-emerald-400">-{c.invoice.discountEgp.toFixed(2)} ج.م</p>
                        </div>
                        <div>
                          <p className="text-slate-500">ضريبة 14%</p>
                          <p className="font-semibold text-white">{c.invoice.vatEgp.toFixed(2)} ج.م</p>
                        </div>
                        <div>
                          <p className="text-slate-500">الإجمالي</p>
                          <p className="font-semibold text-[#FF2D55]">{c.invoice.totalEgp.toFixed(2)} ج.م</p>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </section>
        </div>
      )}

      {/* TAB 3: ME */}
      {activeTab === 'me' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-1.5">
              <p className="text-xs text-slate-400">{t('promoteBalanceTitle')}</p>
              <p className="text-2xl font-bold text-white tabular-nums">
                {promoteState.promoteBalanceEgp.toFixed(2)} {t('promoteCurrency')}
              </p>
              <p className="text-xs text-slate-500">رصيد تجريبي مخصص للحملات</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-1.5">
              <p className="text-xs text-slate-400">{t('promoteRewardsTitle')}</p>
              <p className="text-2xl font-bold text-amber-300 tabular-nums">
                {promoteState.rewardsPoints}
              </p>
              <button
                type="button"
                onClick={onClaimPromoteReward}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:underline"
              >
                <Gift className="h-3.5 w-3.5" />
                استلام مكافأة +20 نقطة
              </button>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-1.5">
              <p className="text-xs text-slate-400">{t('promoteOrdersTitle')}</p>
              <p className="text-2xl font-bold text-white tabular-nums">
                {promoteState.campaigns.length}
              </p>
              <p className="text-xs text-slate-500">إجمالي الحملات المسجّلة</p>
            </div>
          </div>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Vouchers */}
            <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <TicketPercent className="h-4 w-4 text-[#FF2D55]" />
                <span>{t('promoteVouchersTitle')}</span>
              </h2>
              <ul className="divide-y divide-white/10">
                {promoteState.vouchers.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-white">{v.title}</p>
                      <p className="text-xs text-slate-400 tabular-nums">
                        <bdi dir="ltr">{v.code}</bdi> · حد أدنى {v.minBudgetEgp} ج.م · {v.expiresLabel}
                      </p>
                    </div>
                    {v.used ? (
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        مستخدمة
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVoucherId(v.id);
                          setActiveTab('create');
                        }}
                        className="h-8 rounded-lg bg-[#FF2D55]/15 px-3 text-xs font-semibold text-[#FF2D55] hover:bg-[#FF2D55]/25"
                      >
                        استخدام
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Transactions */}
            <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <Clock className="h-4 w-4 text-sky-400" />
                <span>{t('promoteTransactionsTitle')}</span>
              </h2>
              <ul className="divide-y divide-white/10">
                {promoteState.transactions.slice(0, 6).map((tx) => (
                  <li key={tx.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 text-xs">
                    <span className="font-medium text-white">{tx.label}</span>
                    <span
                      className={`font-bold tabular-nums whitespace-nowrap ${
                        tx.amountEgp >= 0 ? 'text-emerald-400' : 'text-slate-200'
                      }`}
                    >
                      <span dir="ltr">
                        {tx.amountEgp >= 0 ? '+' : '-'}
                        {Math.abs(tx.amountEgp).toFixed(2)}
                      </span>{' '}
                      ج.م
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
