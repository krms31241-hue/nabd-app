import assert from 'node:assert/strict';
import test from 'node:test';
import type { AlgorithmPreferences, ReelPost } from '../types/social';
import {
  createEmptyAffinityProfile,
  rankForYouFeed,
  recordEngagementSignal,
  scorePostForRecommendation,
} from './recommendationEngine';

function makePost(overrides: Partial<ReelPost>): ReelPost {
  return {
    id: 'p_base',
    creatorId: 'c1',
    caption: 'مقطع تجريبي',
    category: 'سفر',
    hashtags: [],
    soundTitle: 'صوت',
    soundMood: 'ambient',
    mediaType: 'image',
    durationSeconds: 15,
    createdAtLabel: 'منذ ساعتين',
    likesCount: 100,
    commentsCount: 10,
    bookmarksCount: 5,
    sharesCount: 5,
    viewsCount: 1000,
    giftsReceivedCoins: 0,
    isLiked: false,
    isBookmarked: false,
    isReposted: false,
    comments: [],
    ...overrides,
  };
}

const EMPTY_TUNER: AlgorithmPreferences = {
  boostedCategories: [],
  mutedCategories: [],
};

test('recordEngagementSignal boosts interacted category/creator and penalizes quick skips', () => {
  let profile = createEmptyAffinityProfile();
  const foodPost = makePost({ id: 'p_food', category: 'طعام', creatorId: 'c_noura' });
  profile = recordEngagementSignal(profile, foodPost, 'like');
  profile = recordEngagementSignal(profile, foodPost, 'bookmark');
  profile = recordEngagementSignal(profile, foodPost, 'gift');
  assert.ok((profile.categoryScores['طعام'] ?? 0) > 10);
  assert.ok((profile.creatorScores.c_noura ?? 0) > 10);

  const carPost = makePost({ id: 'p_car', category: 'سيارات', creatorId: 'c_fahad' });
  profile = recordEngagementSignal(profile, carPost, 'quick_skip');
  assert.ok((profile.categoryScores['سيارات'] ?? 0) < 0);
});

test('rankForYouFeed prioritizes personalized affinity and prevents consecutive creator flooding', () => {
  const p1 = makePost({ id: 'a1', creatorId: 'c_tariq', category: 'سفر', likesCount: 500 });
  const p2 = makePost({ id: 'a2', creatorId: 'c_tariq', category: 'سفر', likesCount: 480 });
  const p3 = makePost({ id: 'b1', creatorId: 'c_noura', category: 'طعام', likesCount: 200 });
  const p4 = makePost({ id: 'c1', creatorId: 'c_fahad', category: 'سيارات', likesCount: 120 });

  let profile = createEmptyAffinityProfile();
  profile = recordEngagementSignal(profile, p3, 'bookmark');
  profile = recordEngagementSignal(profile, p3, 'complete');

  const foodScore = scorePostForRecommendation(p3, profile, EMPTY_TUNER, []);
  const carScore = scorePostForRecommendation(p4, profile, EMPTY_TUNER, []);
  assert.ok(foodScore > carScore);

  const ranked = rankForYouFeed([p1, p2, p3, p4], profile, EMPTY_TUNER, []);
  assert.equal(ranked.length, 4);
  // Diversity pass guarantees p1 and p2 (same creator) are not adjacent
  const idxA1 = ranked.findIndex((p) => p.id === 'a1');
  const idxA2 = ranked.findIndex((p) => p.id === 'a2');
  assert.ok(Math.abs(idxA1 - idxA2) > 1);
});

test('scorePostForRecommendation boosts newly published user posts and honors Feed Tuner mute', () => {
  const profile = createEmptyAffinityProfile();
  const mutedPost = makePost({ id: 'm1', category: 'موسيقى', likesCount: 900 });
  const newPost = makePost({ id: 'user_reel_1', category: 'تقنية', createdAtLabel: 'الآن' });

  const tuner: AlgorithmPreferences = {
    boostedCategories: ['تقنية'],
    mutedCategories: ['موسيقى'],
  };
  assert.ok(
    scorePostForRecommendation(newPost, profile, tuner, []) >
      scorePostForRecommendation(mutedPost, profile, tuner, [])
  );
});
