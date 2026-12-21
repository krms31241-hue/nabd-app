import { useMemo, useState } from 'react';
import {
  AtSign,
  Eye,
  Megaphone,
  MessageCircle,
  Repeat2,
  Search,
  Trash2,
  UserCog,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { ActivityCategory, ActivityEntry } from '../types/creatorTools';
import { ACTIVITY_TABS, filterActivityEntries } from '../utils/creatorToolsEngine';

interface ActivityCenterViewProps {
  entries: ActivityEntry[];
  onDeleteEntry: (entryId: string) => void;
  onClearCategory: (category: ActivityCategory | 'all') => void;
  onOpenPost?: (postId: string) => void;
}

const TAB_ICONS: Record<ActivityCategory, typeof Eye> = {
  watch: Eye,
  comments: MessageCircle,
  search: Search,
  ads: Megaphone,
  mentions: AtSign,
  account: UserCog,
  reuse: Repeat2,
};

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'الآن';
  return date.toLocaleString('ar-EG-u-nu-latn', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ActivityCenterView({
  entries,
  onDeleteEntry,
  onClearCategory,
  onOpenPost,
}: ActivityCenterViewProps) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<ActivityCategory>('watch');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClearScope, setConfirmClearScope] = useState<ActivityCategory | 'all' | null>(null);

  const tabCounts = useMemo(() => {
    const counts: Record<ActivityCategory, number> = {
      watch: 0,
      comments: 0,
      search: 0,
      ads: 0,
      mentions: 0,
      account: 0,
      reuse: 0,
    };
    for (const item of entries) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [entries]);

  const filtered = useMemo(
    () => filterActivityEntries(entries, activeTab, searchQuery),
    [entries, activeTab, searchQuery]
  );

  const activeMeta =
    ACTIVITY_TABS.find((t) => t.id === activeTab) ?? ACTIVITY_TABS[0];

  const handleConfirmClear = () => {
    if (!confirmClearScope) return;
    onClearCategory(confirmClearScope);
    setConfirmClearScope(null);
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 pb-24 lg:pb-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-white">{t('activityTitle')}</h1>
          <p className="text-sm text-slate-400">
            {t('activitySubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={tabCounts[activeTab] === 0}
            onClick={() => setConfirmClearScope(activeTab)}
            className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#14161D] px-3.5 text-xs font-semibold text-slate-200 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            <span>{t('clearThisTab')}</span>
          </button>
          <button
            type="button"
            disabled={entries.length === 0}
            onClick={() => setConfirmClearScope('all')}
            className="flex h-10 items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <span>{t('clearAllHistory')}</span>
          </button>
        </div>
      </header>

      {confirmClearScope && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm">
          <p className="text-rose-100">
            {confirmClearScope === 'all'
              ? 'هل أنت متأكد من مسح جميع سجلات مركز الأنشطة؟'
              : `هل تريد مسح سجل «${activeMeta.label}» بالكامل؟`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmClear}
              className="h-9 rounded-lg bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-500"
            >
              تأكيد المسح
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearScope(null)}
              className="h-9 rounded-lg border border-white/15 bg-white/5 px-3.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {/* 7 Required Tabs */}
      <nav
        aria-label="أقسام مركز الأنشطة"
        className="flex items-center gap-0.5 overflow-x-auto border-b border-white/10 pb-0"
        role="tablist"
      >
        {ACTIVITY_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                setConfirmClearScope(null);
              }}
              className={`flex min-h-[44px] shrink-0 items-center gap-1.5 border-b-2 px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#FF2D55] text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#FF2D55]' : ''}`} />
              <span>{tab.label}</span>
              <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                ({tabCounts[tab.id]})
              </span>
            </button>
          );
        })}
      </nav>

      {/* Filter Input */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400">{activeMeta.description}</p>
        <label className="relative flex w-full sm:w-72 items-center">
          <Search className="pointer-events-none absolute right-3 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`ابحث داخل ${activeMeta.label}...`}
            className="h-10 w-full rounded-xl border border-white/10 bg-[#14161D] pr-9 pl-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
          />
        </label>
      </div>

      {/* Activity List */}
      <section className="rounded-2xl border border-white/10 bg-[#14161D]">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-200">
              لا توجد عناصر في «{activeMeta.label}»
            </p>
            <p className="text-xs text-slate-400">
              {searchQuery
                ? 'جرّب تعديل كلمات البحث لإظهار نتائج أخرى.'
                : 'سيتم تسجيل نشاطك هنا تلقائياً أثناء استخدام نبض.'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-white/10">
            {filtered.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-white/[0.02] transition-colors"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <span className="text-xs text-slate-500 tabular-nums">
                      · {formatTime(item.createdAtIso)}
                    </span>
                  </div>
                  {item.detail && (
                    <p className="text-xs leading-relaxed text-slate-400">{item.detail}</p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {item.targetId && onOpenPost && (item.category === 'watch' || item.category === 'comments' || item.category === 'reuse') && (
                    <button
                      type="button"
                      onClick={() => onOpenPost(item.targetId!)}
                      className="h-8 rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-medium text-slate-200 hover:bg-white/10"
                    >
                      فتح المقطع
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="حذف هذا العنصر"
                    onClick={() => onDeleteEntry(item.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
