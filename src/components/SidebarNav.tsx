import {
  CheckCircle2,
  Clapperboard,
  Coins,
  Compass,
  Headphones,
  History,
  Home,
  Inbox,
  LogIn,
  LogOut,
  Megaphone,
  MessagesSquare,
  PlusSquare,
  Radio,
  Scale,
  ShieldCheck,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppSection, Creator, UserProfile } from '../types/social';
import { formatCompactCount } from '../utils/socialEngine';
import { Avatar } from './Avatar';
import { LanguageSwitcher } from './LanguageSwitcher';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarNavProps {
  activeSection: AppSection;
  unreadInboxCount: number;
  pendingAdminOrdersCount?: number;
  viewerCoins: number;
  currentUser: UserProfile;
  creators: Creator[];
  isSignedInCloud: boolean;
  onNavigate: (section: AppSection) => void;
  onOpenCreate: () => void;
  onToggleFollow: (creatorId: string) => void;
  onOpenCreatorProfile: (creatorId: string) => void;
  onSignInCloud: () => void;
  onSignOutCloud: () => void;
}

export function SidebarNav({
  activeSection,
  unreadInboxCount,
  pendingAdminOrdersCount = 0,
  viewerCoins,
  currentUser,
  creators,
  isSignedInCloud,
  onNavigate,
  onOpenCreate,
  onToggleFollow,
  onOpenCreatorProfile,
  onSignInCloud,
  onSignOutCloud,
}: SidebarNavProps) {
  const { t } = useLanguage();

  const navItems: Array<{
    id: AppSection;
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { id: 'feed', label: t('navFeed'), icon: Home },
    { id: 'following', label: t('navFollowing'), icon: Users },
    { id: 'explore', label: t('navExplore'), icon: Compass },
    { id: 'live', label: t('navLive'), icon: Radio },
    { id: 'studio', label: t('navStudio'), icon: Clapperboard },
    { id: 'clubs', label: t('navClubs'), icon: MessagesSquare },
    {
      id: 'inbox',
      label: t('navInbox'),
      icon: Inbox,
      badge: unreadInboxCount > 0 ? unreadInboxCount : undefined,
    },
    { id: 'profile', label: t('navProfile'), icon: User },
  ];

  const accountToolItems: Array<{
    id: AppSection;
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { id: 'balance', label: t('navBalance'), icon: Wallet },
    { id: 'promote', label: t('navPromote'), icon: Megaphone },
    { id: 'activity', label: t('navActivity'), icon: History },
    { id: 'policies', label: t('navPolicies'), icon: Scale },
    { id: 'support', label: t('navSupport'), icon: Headphones },
    {
      id: 'admin',
      label: t('navAdmin'),
      icon: ShieldCheck,
      badge: pendingAdminOrdersCount > 0 ? pendingAdminOrdersCount : undefined,
    },
  ];

  return (
    <aside
      aria-label={t('navFeed')}
      className="hidden lg:flex lg:sticky lg:top-0 lg:h-dvh lg:w-64 xl:w-72 shrink-0 flex-col justify-between overflow-y-auto border-e border-white/10 bg-[#0B0C10] px-4 py-4 gap-3"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="flex items-center gap-2.5 text-start focus-visible:outline-2 focus-visible:outline-[#FF2D55] rounded-lg"
          >
            <img
              src="/assets/aistudio/logo_46006908.webp"
              alt={`${t('brandName')} ${t('brandSubtitle')}`}
              className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-white/15"
            />
            <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap">
              {t('brandName')}{' '}
              <span className="font-display text-xs font-medium text-slate-400">
                {t('brandSubtitle')}
              </span>
            </span>
          </button>
        </div>

        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF2D55] ${
                  active
                    ? 'bg-[#171A23] text-white'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? 'text-[#FF2D55]' : ''}`} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="text-xs font-semibold tabular-nums text-[#FF2D55]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="mt-2 border-t border-white/10 pt-2 space-y-0.5">
            <p className="px-3 pb-1 text-[11px] font-semibold text-slate-500">
              {t('navAccountTools')}
            </p>
            {accountToolItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#FF2D55] ${
                    active
                      ? 'bg-[#171A23] text-white'
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${active ? 'text-[#FF2D55]' : ''}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-amber-300">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        <button
          type="button"
          onClick={onOpenCreate}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF2D55] px-4 py-2.5 text-sm font-semibold text-white transition-transform hover:bg-[#e6264b] active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
        >
          <PlusSquare className="h-4 w-4" />
          <span>{t('createReel')}</span>
        </button>

        <div className="border-t border-white/10 pt-3">
          <h2 className="px-2 pb-1.5 text-xs font-semibold text-slate-400">
            {t('suggestedCreators')}
          </h2>
          <ul className="space-y-1">
            {creators.slice(0, 3).map((creator) => (
              <li
                key={creator.id}
                className="flex items-center justify-between gap-2 rounded-xl px-2 py-1.5 hover:bg-white/[0.03] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenCreatorProfile(creator.id)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-start group"
                >
                  <Avatar
                    name={creator.name}
                    monogram={creator.avatarMonogram}
                    avatarUrl={creator.avatarUrl}
                    accent={creator.avatarAccent}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="truncate text-xs font-semibold text-slate-100 group-hover:text-white group-hover:underline">
                        {creator.name}
                      </span>
                      {creator.isVerified && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-400" aria-label="Verified" />
                      )}
                    </div>
                    <p className="truncate text-[11px] text-slate-400 tabular-nums">
                      <bdi dir="ltr">@{creator.handle}</bdi> · {formatCompactCount(creator.followersCount)}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFollow(creator.id)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    creator.isFollowing
                      ? 'bg-white/10 text-slate-200 hover:bg-white/15'
                      : 'bg-white text-[#0B0C10] hover:bg-slate-200'
                  }`}
                >
                  {creator.isFollowing ? t('followingBtn') : t('follow')}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="space-y-2">
        <PWAInstallButton />
        <LanguageSwitcher />

        {!isSignedInCloud ? (
          <button
            type="button"
            onClick={onSignInCloud}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>{t('signInGoogle')}</span>
          </button>
        ) : (
          <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-[11px] text-emerald-300">
            <span className="font-semibold">{t('cloudSynced')}</span>
            <button
              type="button"
              onClick={onSignOutCloud}
              aria-label={t('signOut')}
              className="flex items-center gap-1 text-slate-300 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t('signOut')}</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#14161D] p-2.5 text-start hover:bg-[#1B1E28] transition-colors"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar
              name={currentUser.name}
              monogram={currentUser.avatarMonogram}
              avatarUrl={currentUser.avatarUrl}
              accent={currentUser.avatarAccent}
              size="md"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{currentUser.name}</p>
              <p className="truncate text-xs text-slate-400">
                <bdi dir="ltr">@{currentUser.handle}</bdi>
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-amber-300 tabular-nums">
            <Coins className="h-3.5 w-3.5" />
            {viewerCoins}
          </span>
        </button>
      </div>
    </aside>
  );
}
