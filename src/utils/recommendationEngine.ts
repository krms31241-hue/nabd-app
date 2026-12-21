import type { AlgorithmPreferences, ReelCategory, ReelPost } from '../types/social';

export type EngagementSignalType =
  | 'view'
  | 'complete'
  | 'like'
  | 'comment'
  | 'bookmark'
  | 'share'
  | 'gift'
  | 'quick_skip';

export interface AffinityProfile {
  categoryScores: Partial<Record<Exclude<ReelCategory, 'الكل'>, number>>;
  creatorScores: Record<string, number>;
  updatedAt: number;
}

const STORAGE_KEY = 'nabd_rec_signals_v1';
const MAX_CREATOR_KEYS = 80;

const SIGNAL_WEIGHTS: Record<EngagementSignalType, number> = {
  view: 1,
  complete: 5,
  like: 3,
  comment: 4.5,
  bookmark: 5,
  share: 6,
  gift: 8,
  quick_skip: -2.5,
};

export function createEmptyAffinityProfile(): AffinityProfile {
  return {
    categoryScores: {},
    creatorScores: {},
    updatedAt: Date.now(),
  };
}

export function loadAffinityProfile(): AffinityProfile {
  if (typeof window === 'undefined') return createEmptyAffinityProfile();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyAffinityProfile();
    const parsed = JSON.parse(raw) as Partial<AffinityProfile>;
    return {
      categoryScores:
        parsed.categoryScores && typeof parsed.categoryScores === 'object'
          ? parsed.categoryScores
          : {},
      creatorScores:
        parsed.creatorScores && typeof parsed.creatorScores === 'object'
          ? parsed.creatorScores
          : {},
      updatedAt: Number(parsed.updatedAt ?? Date.now()),
    };
  } catch {
    return createEmptyAffinityProfile();
  }
}

export function saveAffinityProfile(profile: AffinityProfile): void {
  if (typeof window === 'undefined') return;
  try {
    // Keep creator map compact
    const entries = Object.entries(profile.creatorScores)
      .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
      .slice(0, MAX_CREATOR_KEYS);
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        categoryScores: profile.categoryScores,
        creatorScores: Object.fromEntries(entries),
        updatedAt: profile.updatedAt,
      })
    );
  } catch {
    // Non-fatal in private browsing / quota limits
  }
}

export function recordEngagementSignal(
  profile: AffinityProfile,
  post: Pick<ReelPost, 'category' | 'creatorId'>,
  signal: EngagementSignalType,
  watchSeconds = 0
): AffinityProfile {
  const baseDelta = SIGNAL_WEIGHTS[signal];
  const watchBonus =
    signal === 'view' ? Math.min(4, Math.max(0, watchSeconds) / 6) : 0;
  const delta = Math.round((baseDelta + watchBonus) * 100) / 100;

  const prevCat = profile.categoryScores[post.category] ?? 0;
  const prevCreator = profile.creatorScores[post.creatorId] ?? 0;

  return {
    categoryScores: {
      ...profile.categoryScores,
      [post.category]: Math.max(-25, Math.min(120, Math.round((prevCat + delta) * 100) / 100)),
    },
    creatorScores: {
      ...profile.creatorScores,
      [post.creatorId]: Math.max(
        -25,
        Math.min(120, Math.round((prevCreator + delta * 1.15) * 100) / 100)
      ),
    },
    updatedAt: Date.now(),
  };
}

export function scorePostForRecommendation(
  post: ReelPost,
  affinity: AffinityProfile,
  tuner: AlgorithmPreferences,
  followingIds: string[]
): number {
  const views = Math.max(100, post.viewsCount || 100);
  const engagementScore =
    ((post.likesCount || 0) * 1.2 +
      (post.commentsCount || 0) * 3.0 +
      (post.bookmarksCount || 0) * 2.5 +
      (post.sharesCount || 0) * 3.5 +
      (post.giftsReceivedCoins || 0) * 0.4) /
    views;
  const normalizedEngagement = Math.min(30, engagementScore * 100);

  const catAffinity = affinity.categoryScores[post.category] ?? 0;
  const creatorAffinity = affinity.creatorScores[post.creatorId] ?? 0;
  const followBoost = followingIds.includes(post.creatorId) ? 6 : 0;
  const tunerBoost = tuner.boostedCategories.includes(post.category) ? 16 : 0;
  const tunerMutePenalty = tuner.mutedCategories.includes(post.category) ? -40 : 0;
  const recencyBoost =
    post.createdAtLabel === 'الآن' || post.id.startsWith('user_reel_') ? 18 : 0;

  return (
    normalizedEngagement +
    catAffinity * 0.8 +
    creatorAffinity * 1.1 +
    followBoost +
    tunerBoost +
    tunerMutePenalty +
    recencyBoost
  );
}

/**
 * Ranks posts using weighted engagement + personal affinity while applying
 * a creator-diversity pass so the same creator never floods consecutive slots.
 */
export function rankForYouFeed(
  posts: ReelPost[],
  affinity: AffinityProfile,
  tuner: AlgorithmPreferences,
  followingIds: string[]
): ReelPost[] {
  if (posts.length <= 2) return posts;

  const scored = posts
    .map((post, idx) => ({
      post,
      idx,
      score: scorePostForRecommendation(post, affinity, tuner, followingIds),
    }))
    .sort((a, b) => b.score - a.score || a.idx - b.idx);

  const result: ReelPost[] = [];
  const remaining = [...scored];

  while (remaining.length > 0) {
    const lastCreator = result.length > 0 ? result[result.length - 1].creatorId : null;
    const prevCreator = result.length > 1 ? result[result.length - 2].creatorId : null;

    // Avoid 2+ back-to-back posts from the same creator if another creator exists
    let pickIndex = 0;
    if (lastCreator && remaining.length > 1) {
      const wouldRepeatTwice = lastCreator === prevCreator;
      const shouldPreferDifferent =
        wouldRepeatTwice || remaining[0].post.creatorId === lastCreator;
      if (shouldPreferDifferent) {
        const altIndex = remaining.findIndex(
          (item) => item.post.creatorId !== lastCreator
        );
        if (altIndex !== -1) {
          pickIndex = altIndex;
        }
      }
    }

    const [picked] = remaining.splice(pickIndex, 1);
    result.push(picked.post);
  }

  return result;
}
