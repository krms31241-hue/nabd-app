import { Heart, Play, Search, X } from 'lucide-react';
import { CATEGORIES, TRENDING_TOPICS } from '../data/seedData';
import type { Creator, ReelCategory, ReelPost, StoryItem, UserProfile } from '../types/social';
import { formatCompactCount } from '../utils/socialEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { Avatar } from './Avatar';
import { KineticCanvas } from './KineticCanvas';
import { StoriesStrip } from './StoriesStrip';

interface ExploreViewProps {
  posts: ReelPost[];
  creators: Creator[];
  stories: StoryItem[];
  currentUser: UserProfile;
  searchQuery: string;
  selectedCategory: ReelCategory;
  onChangeSearch: (q: string) => void;
  onSelectCategory: (cat: ReelCategory) => void;
  onOpenPostInFeed: (postId: string) => void;
  onToggleFollow: (creatorId: string) => void;
  onOpenCreatorProfile: (creatorId: string) => void;
  onSelectStory: (storyId: string) => void;
  onAddStory: () => void;
}

export function ExploreView({
  posts,
  creators,
  stories,
  currentUser,
  searchQuery,
  selectedCategory,
  onChangeSearch,
  onSelectCategory,
  onOpenPostInFeed,
  onToggleFollow,
  onOpenCreatorProfile,
  onSelectStory,
  onAddStory,
}: ExploreViewProps) {
  const { t } = useLanguage();
  const creatorMap = new Map<string, Creator | UserProfile>([
    [currentUser.id, currentUser],
    ...creators.map((c) => [c.id, c] as const),
  ]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 pb-24 lg:px-8 lg:pb-10 space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">{t('exploreTitle')}</h1>
          <p className="mt-1 text-sm text-slate-400">
            {t('exploreSubtitle')}
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <label htmlFor="explore-search" className="sr-only">
            {t('exploreSearchPlaceholder')}
          </label>
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="explore-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder={t('exploreSearchPlaceholder')}
            className="h-11 w-full rounded-xl border border-white/10 bg-[#14161D] pr-10 pl-10 text-sm text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onChangeSearch('')}
              aria-label={t('exploreClearSearch')}
              className="absolute left-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Stories Strip (ensures Mobile & Desktop discovery both see Stories + Add Story) */}
      <div className="rounded-2xl border border-white/10 bg-[#14161D] px-4 py-3">
        <StoriesStrip
          stories={stories}
          creators={creators}
          currentUser={currentUser}
          onSelectStory={onSelectStory}
          onAddStory={onAddStory}
          compact
        />
      </div>

      {/* Category Filter Buttons */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label={t('exploreCategoriesLabel')}>
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectCategory(cat)}
              className={`min-h-[40px] shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#FF2D55] text-white'
                  : 'border border-white/10 bg-[#14161D] text-slate-300 hover:bg-[#1C202B] hover:text-white'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Trending Hashtags Strip */}
      <section aria-label={t('exploreTrendingToday')} className="border-y border-white/10 py-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <span className="font-semibold text-slate-400">{t('exploreTrendingToday')}</span>
          {TRENDING_TOPICS.map((topic) => (
            <button
              key={topic.tag}
              type="button"
              onClick={() => onChangeSearch(topic.tag.replace(/_/g, ' '))}
              className="flex items-center gap-1.5 text-slate-200 hover:text-[#FF2D55] transition-colors"
            >
              <span className="font-semibold">#{topic.tag}</span>
              <span className="text-slate-500 tabular-nums">· {topic.viewsLabel}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Discovery Grid */}
      {posts.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#14161D] p-12 text-center">
          <p className="text-base font-semibold text-white">{t('exploreNoResultsTitle')}</p>
          <p className="mt-1 text-sm text-slate-400">
            {t('exploreNoResultsDesc')}
          </p>
          <button
            type="button"
            onClick={() => {
              onChangeSearch('');
              onSelectCategory('الكل');
            }}
            className="mt-4 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#0B0C10] hover:bg-slate-200"
          >
            {t('exploreResetFilters')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {posts.map((post) => {
            const creator = creatorMap.get(post.creatorId) ?? currentUser;
            return (
              <article
                key={post.id}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-[#14161D] flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onOpenPostInFeed(post.id)}
                  aria-label={`تشغيل مقطع: ${post.caption}`}
                  className="relative aspect-[9/14] w-full overflow-hidden bg-[#0B0C10] text-right"
                >
                  {post.mediaType === 'video' && post.mediaUrl ? (
                    <video
                      src={post.mediaUrl}
                      muted
                      playsInline
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : post.mediaType === 'image' && post.mediaUrl ? (
                    <img
                      src={post.mediaUrl}
                      alt={post.caption}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <KineticCanvas theme={post.kineticTheme ?? 'aurora'} isPlaying={false} />
                  )}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-xs text-white">
                    <span className="flex items-center gap-1 tabular-nums font-semibold">
                      <Play className="h-3.5 w-3.5 fill-white" />
                      {formatCompactCount(post.viewsCount)}
                    </span>
                    <span className="flex items-center gap-1 tabular-nums text-slate-200">
                      <Heart className={`h-3.5 w-3.5 ${post.isLiked ? 'fill-[#FF2D55] text-[#FF2D55]' : ''}`} />
                      {formatCompactCount(post.likesCount)}
                    </span>
                  </div>
                </button>

                <div className="flex flex-1 flex-col justify-between p-3 space-y-2.5">
                  <p className="text-xs leading-relaxed text-slate-200 line-clamp-2">
                    {post.caption}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if ('isFollowing' in creator) onOpenCreatorProfile(creator.id);
                      }}
                      className="flex min-w-0 items-center gap-2 text-right hover:underline"
                    >
                      <Avatar
                        name={creator.name}
                        monogram={creator.avatarMonogram}
                        avatarUrl={creator.avatarUrl}
                        accent={creator.avatarAccent}
                        size="sm"
                        className="h-6 w-6 text-[10px]"
                      />
                      <span className="truncate text-[11px] font-medium text-slate-300">
                        {creator.name}
                      </span>
                    </button>
                    {'isFollowing' in creator && (
                      <button
                        type="button"
                        onClick={() => onToggleFollow(creator.id)}
                        className={`shrink-0 text-[11px] font-semibold transition-colors ${
                          creator.isFollowing
                            ? 'text-slate-400 hover:text-white'
                            : 'text-[#FF2D55] hover:text-rose-300'
                        }`}
                      >
                        {creator.isFollowing ? t('exploreFollowing') : t('exploreFollow')}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
