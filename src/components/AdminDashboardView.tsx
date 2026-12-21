import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownToLine,
  Banknote,
  CheckCircle2,
  Clapperboard,
  Eye,
  Gavel,
  Globe,
  Headphones,
  HeartHandshake,
  LayoutDashboard,
  Megaphone,
  Music2,
  Radio,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { LOCALES } from '../i18n/translations';
import { clearTrackedErrors, getTrackedErrors } from '../services/errorTracker';
import type { AudioTrack } from '../types/audio';
import type {
  PromoteCampaign,
  PromoteOrderStatus,
} from '../types/creatorTools';
import { INITIATIVE_CONTENT } from '../i18n/initiativeContent';
import type {
  MaintenanceModeState,
  ReliefOrgItem,
  SupportTicket,
  SupportTicketStatus,
  TrackedClientError,
} from '../types/platform';
import type {
  SafetyReport,
  UserModerationRecord,
  ViolationCategory,
} from '../types/safety';
import type {
  Creator,
  LiveRoom,
  ReelPost,
  UserProfile,
  WalletState,
} from '../types/social';
import { formatCompactCount } from '../utils/socialEngine';
import { AdminGazaWhitelistTab } from './AdminGazaWhitelistTab';
import { AdminModerationTab } from './AdminModerationTab';
import { AdminOrdersPanel } from './AdminOrdersPanel';
import { Avatar } from './Avatar';

const OWNER_ADMIN_EMAIL = 'krms31241@gmail.com';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'moderation'
  | 'support'
  | 'content'
  | 'campaigns'
  | 'gaza'
  | 'settings';

interface HealthPayload {
  ok?: boolean;
  paymentsMode?: 'demo' | 'live';
  liveGatewayConfigured?: boolean;
  ledgerStore?: string;
  ledgerPersistent?: boolean;
  localMediaEnabled?: boolean;
}

interface AdminDashboardViewProps {
  currentUser: UserProfile;
  creators: Creator[];
  posts: ReelPost[];
  liveRooms: LiveRoom[];
  wallet: WalletState;
  campaigns: PromoteCampaign[];
  audioTracks: AudioTrack[];
  audioCatalogMode: 'demo' | 'remote';
  paymentsMode: 'demo' | 'live';
  isSignedInCloud: boolean;
  adminEmail?: string | null;
  safetyReports: SafetyReport[];
  moderationRecords: Record<string, UserModerationRecord>;
  onApplyPenalty: (
    user: { userId: string; userName: string; handle: string },
    category: ViolationCategory,
    note?: string,
    linkedReportId?: string
  ) => void;
  onDismissReport: (reportId: string, note?: string) => void;
  onLiftBan: (userId: string) => void;
  onOpenPostInFeed: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onEndLiveRoom: (roomId: string) => void;
  onUpdateCampaignStatus: (campaignId: string, nextStatus: PromoteOrderStatus) => void;
  onOpenSoundLibrary: () => void;
  onTransitionPayout: (
    payoutIdOrRef: string,
    nextStatus: 'approved' | 'paid' | 'rejected'
  ) => Promise<string | undefined>;
  onReviewTopUpOrder: (
    orderIdOrRef: string,
    decision: 'approved' | 'rejected'
  ) => Promise<string | undefined>;
  supportTickets?: SupportTicket[];
  onTransitionSupportTicket?: (
    ticketId: string,
    nextStatus: SupportTicketStatus,
    adminNote?: string
  ) => void;
  maintenance?: MaintenanceModeState;
  onUpdateMaintenance?: (patch: Partial<MaintenanceModeState>) => void;
  gazaWhitelist?: ReliefOrgItem[];
  onChangeGazaWhitelist?: (nextList: ReliefOrgItem[]) => void;
  freeLaunchMode?: boolean;
  onToggleFreeLaunchMode?: (enabled: boolean) => void;
}

const CAMPAIGN_STATUS_STYLE: Record<PromoteOrderStatus, string> = {
  pending: 'bg-amber-500/15 text-amber-300',
  under_review: 'bg-sky-500/15 text-sky-300',
  active: 'bg-emerald-500/15 text-emerald-300',
  completed: 'bg-indigo-500/15 text-indigo-300',
  closed: 'bg-white/10 text-slate-400',
};

const CAMPAIGN_STATUS_LABEL: Record<PromoteOrderStatus, string> = {
  pending: 'pending',
  under_review: 'under_review',
  active: 'active',
  completed: 'completed',
  closed: 'closed',
};

export function AdminDashboardView({
  currentUser,
  creators,
  posts,
  liveRooms,
  wallet,
  campaigns,
  audioTracks,
  audioCatalogMode,
  paymentsMode,
  isSignedInCloud,
  adminEmail,
  safetyReports,
  moderationRecords,
  onApplyPenalty,
  onDismissReport,
  onLiftBan,
  onOpenPostInFeed,
  onDeletePost,
  onEndLiveRoom,
  onUpdateCampaignStatus,
  onOpenSoundLibrary,
  onTransitionPayout,
  onReviewTopUpOrder,
  supportTickets = [],
  onTransitionSupportTicket,
  maintenance,
  onUpdateMaintenance,
  gazaWhitelist = [],
  onChangeGazaWhitelist,
  freeLaunchMode = false,
  onToggleFreeLaunchMode,
}: AdminDashboardViewProps) {
  const { locale, setLocale, meta, t } = useLanguage();
  const initCopy = INITIATIVE_CONTENT[locale];
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [contentQuery, setContentQuery] = useState('');
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);
  const [confirmEndRoomId, setConfirmEndRoomId] = useState<string | null>(null);
  const [ticketReplyDrafts, setTicketReplyDrafts] = useState<Record<string, string>>({});
  const [trackedErrors, setTrackedErrors] = useState<TrackedClientError[]>(() => getTrackedErrors());

  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);

  const isOwner = Boolean(adminEmail && adminEmail.toLowerCase() === OWNER_ADMIN_EMAIL);

  const fetchHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const [healthRes, payRes] = await Promise.all([
        fetch('/api/health').catch(() => null),
        fetch('/api/payments/config').catch(() => null),
      ]);
      const healthJson: HealthPayload = healthRes && healthRes.ok ? await healthRes.json() : {};
      const payJson: { paymentsMode?: 'demo' | 'live' } =
        payRes && payRes.ok ? await payRes.json() : {};

      setHealth({
        ...healthJson,
        paymentsMode: payJson.paymentsMode ?? healthJson.paymentsMode ?? paymentsMode,
      });
    } catch {
      setHealthError('offline');
    } finally {
      setHealthLoading(false);
    }
  }, [paymentsMode]);

  useEffect(() => {
    void fetchHealth();
  }, [fetchHealth]);

  const metrics = useMemo(() => {
    const totalViews = posts.reduce((sum, p) => sum + (p.viewsCount ?? 0), 0);
    const pendingTopups = (wallet.topUpOrders ?? []).filter(
      (o) => o.status === 'pending_review'
    ).length;
    const pendingPayouts = (wallet.payouts ?? []).filter(
      (p) => !p.status || p.status === 'pending_payout' || p.status === 'approved'
    ).length;

    return {
      creatorsCount: creators.length,
      postsCount: posts.length,
      totalViews,
      liveRoomsCount: liveRooms.length,
      pendingTopups,
      pendingPayouts,
      campaignsCount: campaigns.length,
      soundsCount: audioTracks.length,
    };
  }, [creators, posts, liveRooms, wallet, campaigns, audioTracks]);

  const filteredPosts = useMemo(() => {
    const q = contentQuery.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((post) => {
      const creator = creators.find((c) => c.id === post.creatorId);
      const hay = [
        post.caption,
        post.category,
        post.soundTitle,
        creator?.name ?? '',
        creator?.handle ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [posts, creators, contentQuery]);

  const kpiCards = [
    {
      label: t('adminKpiCreators'),
      value: metrics.creatorsCount.toLocaleString('en-US'),
      icon: Users,
      accent: 'text-sky-400',
    },
    {
      label: t('adminKpiPosts'),
      value: metrics.postsCount.toLocaleString('en-US'),
      icon: Clapperboard,
      accent: 'text-[#FF2D55]',
    },
    {
      label: t('adminKpiViews'),
      value: formatCompactCount(metrics.totalViews),
      icon: Eye,
      accent: 'text-violet-400',
    },
    {
      label: t('adminKpiLiveRooms'),
      value: metrics.liveRoomsCount.toLocaleString('en-US'),
      icon: Radio,
      accent: 'text-rose-400',
    },
    {
      label: t('adminKpiPendingTopups'),
      value: metrics.pendingTopups.toLocaleString('en-US'),
      icon: Banknote,
      accent: metrics.pendingTopups > 0 ? 'text-amber-300' : 'text-emerald-400',
    },
    {
      label: t('adminKpiPendingPayouts'),
      value: metrics.pendingPayouts.toLocaleString('en-US'),
      icon: ArrowDownToLine,
      accent: metrics.pendingPayouts > 0 ? 'text-amber-300' : 'text-emerald-400',
    },
    {
      label: t('adminKpiCampaigns'),
      value: metrics.campaignsCount.toLocaleString('en-US'),
      icon: Megaphone,
      accent: 'text-cyan-400',
    },
    {
      label: t('adminKpiSounds'),
      value: metrics.soundsCount.toLocaleString('en-US'),
      icon: Music2,
      accent: 'text-emerald-400',
    },
  ];

  const pendingReportsCount = safetyReports.filter((r) => r.status === 'pending').length;
  const openTicketsCount = supportTickets.filter((tk) => tk.status !== 'resolved').length;

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }> = [
    { id: 'overview', label: t('adminTabOverview'), icon: LayoutDashboard },
    {
      id: 'orders',
      label: t('adminTabOrders'),
      icon: Wallet,
      badge:
        metrics.pendingTopups + metrics.pendingPayouts > 0
          ? metrics.pendingTopups + metrics.pendingPayouts
          : undefined,
    },
    {
      id: 'moderation',
      label: t('adminTabModeration'),
      icon: Gavel,
      badge: pendingReportsCount > 0 ? pendingReportsCount : undefined,
    },
    {
      id: 'support',
      label: t('navSupport'),
      icon: Headphones,
      badge: openTicketsCount > 0 ? openTicketsCount : undefined,
    },
    {
      id: 'content',
      label: t('adminTabContent'),
      icon: Clapperboard,
      badge: pendingReportsCount > 0 ? pendingReportsCount : undefined,
    },
    { id: 'campaigns', label: t('adminTabCampaigns'), icon: Megaphone },
    {
      id: 'gaza',
      label: initCopy.adminTabShortLabel,
      icon: HeartHandshake,
      badge: gazaWhitelist.filter((o) => o.enabled).length || undefined,
    },
    { id: 'settings', label: t('adminTabSettings'), icon: Globe },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 pb-24 lg:pb-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-[#FF2D55]" />
              <span>{t('adminTitle')}</span>
            </h1>
            {isOwner ? (
              <span className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                {t('adminOwnerBadge')}
              </span>
            ) : (
              <span className="rounded-md bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                {t('adminDemoBadge')}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-400">{t('adminSubtitle')}</p>
        </div>

        <button
          type="button"
          onClick={() => void fetchHealth()}
          disabled={healthLoading}
          className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#14161D] px-3.5 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50 transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`h-4 w-4 ${healthLoading ? 'animate-spin' : ''}`} />
          <span>{t('adminRefresh')}</span>
        </button>
      </header>

      {/* Tabs */}
      <nav
        role="tablist"
        aria-label={t('adminTitle')}
        className="flex items-center gap-1.5 overflow-x-auto lg:flex-wrap rounded-2xl border border-white/10 bg-[#14161D] p-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#FF2D55] text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    active ? 'bg-black/25 text-white' : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-400 truncate">
                      {card.label}
                    </span>
                    <Icon className={`h-4 w-4 shrink-0 ${card.accent}`} />
                  </div>
                  <p className="text-2xl font-bold text-white tabular-nums">{card.value}</p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* System Health */}
            <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-emerald-400" />
                  <h2 className="text-sm font-bold text-white">{t('adminSystemHealth')}</h2>
                </div>
                <span className="text-[11px] font-semibold text-slate-400" dir="ltr">
                  {healthError ? 'OFFLINE' : health?.ok === false ? 'DEGRADED' : 'ONLINE'}
                </span>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-3 space-y-1 text-start">
                  <dt className="text-slate-400">{t('adminPaymentsMode')}</dt>
                  <dd className="font-bold text-white uppercase">
                    <bdi dir="ltr">{health?.paymentsMode ?? paymentsMode}</bdi>
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-3 space-y-1 text-start">
                  <dt className="text-slate-400">{t('adminLedgerStore')}</dt>
                  <dd className="font-bold text-white">
                    <bdi dir="ltr">
                      {health?.ledgerStore ?? (paymentsMode === 'demo' ? 'local-demo' : 'cloud')}
                    </bdi>
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-3 space-y-1 text-start">
                  <dt className="text-slate-400">{t('adminMediaMode')}</dt>
                  <dd className="font-bold text-white">
                    <bdi dir="ltr">
                      {health?.localMediaEnabled ? 'local-fallback' : 'cloud-provider'}
                    </bdi>
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-3 space-y-1 text-start">
                  <dt className="text-slate-400">{t('adminAudioCatalog')}</dt>
                  <dd className="font-bold text-white">
                    <bdi dir="ltr">
                      {audioCatalogMode} ({audioTracks.length})
                    </bdi>
                  </dd>
                </div>
              </dl>

              <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] leading-relaxed text-slate-400">
                {t('adminLocalOnlyNotice')}
              </p>
            </section>

            {/* Quick Actions */}
            <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#FF2D55]" />
                <h2 className="text-sm font-bold text-white">{t('adminQuickActions')}</h2>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0C10] px-4 py-3 text-start text-xs font-semibold text-white hover:border-[#FF2D55]/50 transition-colors"
                >
                  <span>{t('adminTabOrders')}</span>
                  <Wallet className="h-4 w-4 text-amber-300" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('content')}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0C10] px-4 py-3 text-start text-xs font-semibold text-white hover:border-[#FF2D55]/50 transition-colors"
                >
                  <span>{t('adminTabContent')}</span>
                  <Clapperboard className="h-4 w-4 text-[#FF2D55]" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('campaigns')}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0C10] px-4 py-3 text-start text-xs font-semibold text-white hover:border-[#FF2D55]/50 transition-colors"
                >
                  <span>{t('adminTabCampaigns')}</span>
                  <Megaphone className="h-4 w-4 text-cyan-400" />
                </button>
                <button
                  type="button"
                  onClick={onOpenSoundLibrary}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0C10] px-4 py-3 text-start text-xs font-semibold text-white hover:border-[#FF2D55]/50 transition-colors"
                >
                  <span>{t('soundLibrary')}</span>
                  <Music2 className="h-4 w-4 text-emerald-400" />
                </button>
              </div>

              {!isSignedInCloud && (
                <p className="text-[11px] text-amber-300/90 leading-relaxed">
                  {t('adminSignedOutHint')}
                </p>
              )}
            </section>
          </div>

          {/* Client Error Tracking Diagnostics */}
          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-bold text-white">
                  سجل أخطاء المتصفح (Error Tracker) — {trackedErrors.length}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTrackedErrors(getTrackedErrors())}
                  className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10"
                >
                  تحديث
                </button>
                {trackedErrors.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      clearTrackedErrors();
                      setTrackedErrors([]);
                    }}
                    className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                  >
                    مسح السجل
                  </button>
                )}
              </div>
            </div>
            {trackedErrors.length === 0 ? (
              <p className="text-xs text-emerald-300">لا توجد أخطاء متصفح مسجّلة حالياً.</p>
            ) : (
              <ul className="divide-y divide-white/10 text-xs">
                {trackedErrors.slice(0, 8).map((err) => (
                  <li key={err.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <span className="me-2 rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                        {err.source}
                      </span>
                      <span className="text-slate-200 break-all">{err.message}</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500" dir="ltr">
                      {err.timestampIso.slice(11, 19)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* ORDERS & ACCOUNTS (Reuses AdminOrdersPanel + Account Penalties) */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <AdminOrdersPanel
            wallet={wallet}
            isSignedInCloud={isSignedInCloud}
            adminEmail={adminEmail}
            onTransitionPayout={onTransitionPayout}
            onReviewTopUpOrder={onReviewTopUpOrder}
          />
          <AdminModerationTab
            currentUser={currentUser}
            creators={creators}
            reports={safetyReports}
            moderationRecords={moderationRecords}
            mode="accounts"
            onApplyPenalty={onApplyPenalty}
            onDismissReport={onDismissReport}
            onLiftBan={onLiftBan}
          />
        </div>
      )}

      {/* MODERATION & PENALTIES */}
      {activeTab === 'moderation' && (
        <AdminModerationTab
          currentUser={currentUser}
          creators={creators}
          reports={safetyReports}
          moderationRecords={moderationRecords}
          mode="full"
          onApplyPenalty={onApplyPenalty}
          onDismissReport={onDismissReport}
          onLiftBan={onLiftBan}
        />
      )}

      {/* SUPPORT TICKETS */}
      {activeTab === 'support' && (
        <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Headphones className="h-4 w-4 text-[#FF2D55]" />
              <h2 className="text-sm font-bold text-white">
                تذاكر الدعم الفني ({supportTickets.length})
              </h2>
            </div>
          </div>

          {supportTickets.length === 0 ? (
            <p className="text-xs text-slate-400">لا توجد تذاكر دعم مسجّلة حالياً.</p>
          ) : (
            <ul className="space-y-3">
              {supportTickets.map((ticket) => (
                <li
                  key={ticket.id}
                  className="rounded-xl border border-white/10 bg-[#0B0C10] p-4 space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <code dir="ltr" className="font-mono font-bold text-sky-300">
                        {ticket.referenceCode}
                      </code>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
                        <bdi dir="ltr">{ticket.category}</bdi>
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          ticket.status === 'resolved'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : ticket.status === 'in_review'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-sky-500/15 text-sky-300'
                        }`}
                      >
                        <bdi dir="ltr">{ticket.status}</bdi>
                      </span>
                    </div>
                    <span className="text-slate-400">
                      {ticket.userName} (<bdi dir="ltr">@{ticket.userHandle}</bdi>)
                    </span>
                  </div>

                  <p className="text-sm font-bold text-white">{ticket.subject}</p>
                  <p className="text-slate-300 leading-relaxed">{ticket.message}</p>
                  {ticket.orderRef && (
                    <p className="text-[11px] text-amber-300">
                      المرجع: <bdi dir="ltr">{ticket.orderRef}</bdi>
                    </p>
                  )}

                  {onTransitionSupportTicket && (
                    <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={ticketReplyDrafts[ticket.id] ?? ticket.adminNote ?? ''}
                        onChange={(e) =>
                          setTicketReplyDrafts((prev) => ({
                            ...prev,
                            [ticket.id]: e.target.value,
                          }))
                        }
                        placeholder="أضف رد الإدارة للمستخدم..."
                        className="h-9 flex-1 rounded-lg border border-white/15 bg-[#14161D] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
                      />
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onTransitionSupportTicket(
                              ticket.id,
                              'in_review',
                              ticketReplyDrafts[ticket.id]
                            )
                          }
                          className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 font-semibold text-amber-300 hover:bg-amber-500/20"
                        >
                          قيد المراجعة
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onTransitionSupportTicket(
                              ticket.id,
                              'resolved',
                              ticketReplyDrafts[ticket.id]
                            )
                          }
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
                        >
                          تم الحل
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* CONTENT & LIVE MODERATION */}
      {activeTab === 'content' && (
        <div className="space-y-6">
          <AdminModerationTab
            currentUser={currentUser}
            creators={creators}
            reports={safetyReports}
            moderationRecords={moderationRecords}
            mode="reports"
            onApplyPenalty={onApplyPenalty}
            onDismissReport={onDismissReport}
            onLiftBan={onLiftBan}
          />
          {/* LIVE Rooms */}
          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-rose-400" />
                <h2 className="text-sm font-bold text-white">
                  {t('adminKpiLiveRooms')} ({liveRooms.length})
                </h2>
              </div>
            </div>

            {liveRooms.length === 0 ? (
              <p className="text-xs text-slate-400">{t('adminNoLiveRooms')}</p>
            ) : (
              <ul className="divide-y divide-white/10">
                {liveRooms.map((room) => {
                  const host = creators.find((c) => c.id === room.hostId);
                  return (
                    <li
                      key={room.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-white">
                            {room.title}
                          </span>
                          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                            {t('adminLiveActive')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 tabular-nums">
                          {host?.name ?? room.hostId} · {formatCompactCount(room.viewerCount)}{' '}
                          {t('viewsLabel')}
                        </p>
                      </div>

                      {confirmEndRoomId === room.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onEndLiveRoom(room.id);
                              setConfirmEndRoomId(null);
                            }}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                          >
                            {t('adminConfirmDelete')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmEndRoomId(null)}
                            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/5"
                          >
                            {t('adminCancel')}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmEndRoomId(room.id)}
                          className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                          {t('adminEndLive')}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Reels List */}
          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-white">
                {t('adminKpiPosts')} ({filteredPosts.length})
              </h2>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={contentQuery}
                  onChange={(e) => setContentQuery(e.target.value)}
                  placeholder={t('adminSearchContent')}
                  className="h-9 w-full rounded-xl border border-white/10 bg-[#0B0C10] ps-9 pe-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
                />
              </div>
            </div>

            <ul className="divide-y divide-white/10">
              {filteredPosts.map((post) => {
                const creator = creators.find((c) => c.id === post.creatorId);
                return (
                  <li
                    key={post.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar
                        name={creator?.name ?? 'Nabd'}
                        monogram={creator?.avatarMonogram ?? 'ن'}
                        avatarUrl={creator?.avatarUrl}
                        accent={creator?.avatarAccent ?? '#FF2D55'}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {post.caption}
                        </p>
                        <p className="truncate text-xs text-slate-400 tabular-nums">
                          {creator?.name ?? post.creatorId} · {post.category} ·{' '}
                          {formatCompactCount(post.viewsCount)} {t('viewsLabel')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenPostInFeed(post.id)}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                      >
                        {t('adminOpenPost')}
                      </button>

                      {confirmDeletePostId === post.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeletePost(post.id);
                              setConfirmDeletePostId(null);
                            }}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                          >
                            {t('adminConfirmDelete')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePostId(null)}
                            className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/5"
                          >
                            {t('adminCancel')}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePostId(post.id)}
                          aria-label={t('adminDeletePost')}
                          className="flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{t('adminDeletePost')}</span>
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}

      {/* CAMPAIGNS */}
      {activeTab === 'campaigns' && (
        <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-bold text-white">
              {t('adminTabCampaigns')} ({campaigns.length})
            </h2>
          </div>

          {campaigns.length === 0 ? (
            <p className="text-xs text-slate-400">{t('adminNoCampaigns')}</p>
          ) : (
            <ul className="divide-y divide-white/10">
              {campaigns.map((camp) => (
                <li
                  key={camp.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-white">
                        {camp.creativeTitle}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                          CAMPAIGN_STATUS_STYLE[camp.status]
                        }`}
                      >
                        {CAMPAIGN_STATUS_LABEL[camp.status]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 tabular-nums">
                      #{camp.invoice.invoiceNumber} ·{' '}
                      <span dir="ltr">{camp.invoice.totalEgp.toFixed(2)} EGP</span> ·{' '}
                      <span dir="ltr">{camp.paymentMethod}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {camp.status !== 'active' && camp.status !== 'closed' && (
                      <button
                        type="button"
                        onClick={() => onUpdateCampaignStatus(camp.id, 'active')}
                        className="flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{t('adminActivate')}</span>
                      </button>
                    )}
                    {camp.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => onUpdateCampaignStatus(camp.id, 'completed')}
                        className="rounded-lg bg-indigo-500/15 px-2.5 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/25"
                      >
                        {t('adminComplete')}
                      </button>
                    )}
                    {camp.status !== 'closed' && (
                      <button
                        type="button"
                        onClick={() => onUpdateCampaignStatus(camp.id, 'closed')}
                        className="flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>{t('adminClose')}</span>
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* GAZA INITIATIVE WHITELIST */}
      {activeTab === 'gaza' && onChangeGazaWhitelist && (
        <AdminGazaWhitelistTab
          whitelist={gazaWhitelist}
          onChangeWhitelist={onChangeGazaWhitelist}
        />
      )}

      {/* LANGUAGE & SETTINGS */}
      {activeTab === 'settings' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#FF2D55]" />
                <h2 className="text-sm font-bold text-white">{t('language')}</h2>
              </div>
              <p className="text-xs text-slate-400">{t('adminLanguageHint')}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {LOCALES.map((item) => {
                const selected = locale === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setLocale(item.id)}
                    className={`flex flex-col items-start gap-1 rounded-2xl border p-4 text-start transition-colors ${
                      selected
                        ? 'border-[#FF2D55] bg-[#FF2D55]/10 text-white'
                        : 'border-white/10 bg-[#0B0C10] text-slate-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span className="text-base font-bold">{item.nativeLabel}</span>
                    <span className="text-[11px] text-slate-400 uppercase" dir="ltr">
                      {item.id} · {item.dir.toUpperCase()}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">{t('adminSystemHealth')}</h2>
            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-3">
                <p className="text-slate-400">Active Locale / Direction</p>
                <p className="mt-1 font-bold text-white" dir="ltr">
                  {meta.id} / {meta.dir.toUpperCase()}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-3">
                <p className="text-slate-400">{t('adminPaymentsMode')}</p>
                <p className="mt-1 font-bold text-white uppercase" dir="ltr">
                  {health?.paymentsMode ?? paymentsMode}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-3">
                <p className="text-slate-400">{t('adminLedgerStore')}</p>
                <p className="mt-1 font-bold text-white" dir="ltr">
                  {health?.ledgerStore ?? (paymentsMode === 'demo' ? 'local-demo' : 'cloud')}
                </p>
              </div>
            </div>
          </section>
          {maintenance && onUpdateMaintenance && (
            <section className="rounded-2xl border border-amber-500/30 bg-[#14161D] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-bold text-white">وضع الصيانة السريع (Maintenance Mode)</h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0C10] p-3.5">
                  <div className="space-y-0.5">
                    <p className="font-bold text-white">إيقاف شحن العملات مؤقتاً</p>
                    <p className="text-slate-400">يعلّق نموذج الشحن دون التأثير على باقي المنصة.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={maintenance.topupsPaused}
                    onChange={(e) => onUpdateMaintenance({ topupsPaused: e.target.checked })}
                    className="h-4 w-4 accent-[#FF2D55]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0C10] p-3.5">
                  <div className="space-y-0.5">
                    <p className="font-bold text-white">إيقاف بدء البث المباشر مؤقتاً</p>
                    <p className="text-slate-400">يمنع إطلاق غرف LIVE جديدة أثناء الصيانة.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={maintenance.livePaused}
                    onChange={(e) => onUpdateMaintenance({ livePaused: e.target.checked })}
                    className="h-4 w-4 accent-[#FF2D55]"
                  />
                </label>
              </div>
              <input
                type="text"
                value={maintenance.notice}
                onChange={(e) => onUpdateMaintenance({ notice: e.target.value })}
                placeholder="رسالة الصيانة الظاهرة للمستخدمين (اختياري)..."
                className="h-10 w-full rounded-xl border border-white/15 bg-[#0B0C10] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
              />
            </section>
          )}

          {onToggleFreeLaunchMode && (
            <section className="rounded-2xl border border-sky-500/35 bg-[#14161D] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-sky-400" />
                    <span>{initCopy.freeLaunchAdminTitle}</span>
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-400">
                    {initCopy.freeLaunchAdminDesc}
                  </p>
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-sky-500/30 bg-[#0B0C10] px-3.5 py-2 text-xs font-bold text-sky-200 shrink-0">
                  <input
                    type="checkbox"
                    checked={freeLaunchMode}
                    onChange={(e) => onToggleFreeLaunchMode(e.target.checked)}
                    aria-label={initCopy.freeLaunchAdminTitle}
                    className="h-4 w-4 accent-sky-400"
                  />
                  <span>{freeLaunchMode ? 'مفعّل' : 'متوقف'}</span>
                </label>
              </div>
              {freeLaunchMode && (
                <p
                  role="status"
                  className="rounded-xl border border-sky-500/25 bg-sky-500/10 px-3.5 py-2 text-xs text-sky-100"
                >
                  {initCopy.freeLaunchNotice}
                </p>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
