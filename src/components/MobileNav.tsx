import {
  Home,
  Inbox,
  MessagesSquare,
  Plus,
  Radio,
  Search,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppSection, FeedMode } from '../types/social';
import { LanguageSwitcher } from './LanguageSwitcher';

interface MobileTopBarProps {
  activeSection: AppSection;
  feedMode: FeedMode;
  unreadInboxCount: number;
  onChangeFeedMode: (mode: FeedMode) => void;
  onOpenExplore: () => void;
  onOpenInbox: () => void;
  onOpenTuner: () => void;
}

export function MobileTopBar({
  activeSection,
  feedMode,
  unreadInboxCount,
  onChangeFeedMode,
  onOpenExplore,
  onOpenInbox,
  onOpenTuner,
}: MobileTopBarProps) {
  const { t } = useLanguage();

  if (activeSection !== 'feed' && activeSection !== 'following') {
    return null;
  }

  return (
    <header className="lg:hidden fixed top-0 left-0 right-0 z-30 flex h-12 items-center justify-between bg-gradient-to-b from-black/80 via-black/45 to-transparent px-3">
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={onOpenTuner}
          aria-label={t('customize')}
          className="flex min-h-[40px] min-w-[40px] items-center justify-center text-white"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onOpenInbox}
          aria-label={t('navInbox')}
          className="relative flex min-h-[40px] min-w-[40px] items-center justify-center text-white"
        >
          <Inbox className="h-4 w-4" />
          {unreadInboxCount > 0 && (
            <span className="absolute top-1.5 end-1.5 h-2 w-2 rounded-full bg-[#FF2D55]" />
          )}
        </button>
      </div>

      <div className="flex items-center gap-5" role="tablist" aria-label={t('navFeed')}>
        <button
          type="button"
          role="tab"
          aria-selected={feedMode === 'following'}
          onClick={() => onChangeFeedMode('following')}
          className={`min-h-[40px] px-1 text-sm font-semibold transition-colors whitespace-nowrap ${
            feedMode === 'following'
              ? 'text-white underline decoration-[#FF2D55] decoration-2 underline-offset-8'
              : 'text-slate-300/80 hover:text-white'
          }`}
        >
          {t('navFollowing')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={feedMode === 'forYou'}
          onClick={() => onChangeFeedMode('forYou')}
          className={`min-h-[40px] px-1 text-sm font-semibold transition-colors whitespace-nowrap ${
            feedMode === 'forYou'
              ? 'text-white underline decoration-[#FF2D55] decoration-2 underline-offset-8'
              : 'text-slate-300/80 hover:text-white'
          }`}
        >
          {t('forYou')}
        </button>
      </div>

      <div className="flex items-center gap-1">
        <LanguageSwitcher compact />
        <button
          type="button"
          onClick={onOpenExplore}
          aria-label={t('navExplore')}
          className="flex min-h-[40px] min-w-[36px] items-center justify-center text-white"
        >
          <Search className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}

interface MobileBottomBarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onOpenCreate: () => void;
}

export function MobileBottomBar({
  activeSection,
  onNavigate,
  onOpenCreate,
}: MobileBottomBarProps) {
  const { t } = useLanguage();

  return (
    <nav
      aria-label={t('navFeed')}
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 grid h-14 grid-cols-5 items-center border-t border-white/10 bg-[#0B0C10]/95 backdrop-blur-md px-1"
    >
      <button
        type="button"
        onClick={() => onNavigate('feed')}
        className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
          activeSection === 'feed' || activeSection === 'following'
            ? 'text-white'
            : 'text-slate-400'
        }`}
      >
        <Home className={`h-5 w-5 ${activeSection === 'feed' || activeSection === 'following' ? 'text-[#FF2D55]' : ''}`} />
        <span>{t('navFeed')}</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('following')}
        className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
          activeSection === 'following' ? 'text-white' : 'text-slate-400'
        }`}
      >
        <Radio className={`h-5 w-5 ${activeSection === 'following' ? 'text-[#FF2D55]' : ''}`} />
        <span>{t('navFollowing')}</span>
      </button>

      <div className="flex items-center justify-center">
        <button
          type="button"
          onClick={onOpenCreate}
          aria-label={t('createReel')}
          className="flex h-10 w-12 items-center justify-center rounded-xl bg-[#FF2D55] text-white shadow-sm active:scale-95 transition-transform"
        >
          <Plus className="h-5 w-5 stroke-[2.5]" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onNavigate('inbox')}
        className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
          activeSection === 'inbox' ? 'text-white' : 'text-slate-400'
        }`}
      >
        <MessagesSquare className={`h-5 w-5 ${activeSection === 'inbox' ? 'text-[#FF2D55]' : ''}`} />
        <span>{t('navInbox')}</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('profile')}
        className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
          activeSection === 'profile' ? 'text-white' : 'text-slate-400'
        }`}
      >
        <User className={`h-5 w-5 ${activeSection === 'profile' ? 'text-[#FF2D55]' : ''}`} />
        <span>{t('navProfile')}</span>
      </button>
    </nav>
  );
}
