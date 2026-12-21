import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCommentToPost,
  addReplyToComment,
  calculateGiftSplit,
  claimDailyViewerReward,
  computeStudioMetrics,
  computeTopSupporters,
  createClubPostItem,
  createCollectionFolder,
  createLiveRoomItem,
  createNewPost,
  createStoryItem,
  deletePostById,
  filterPosts,
  formatCompactCount,
  getTopSupporters,
  recordPendingTopUpOrder,
  requestCreatorPayout,
  reviewTopUpOrder,
  sendDirectMessage,
  sendGiftTransaction,
  sendLiveGiftToRoom,
  sendOrCreateDmForCreator,
  summarizePkBattle,
  toggleAudioSeatMute,
  toggleJoinAudioSeat,
  togglePinComment,
  togglePostInCollection,
  transitionCreatorPayout,
  updatePostCaption,
  voteInClubPoll,
} from './socialEngine';
import { AR_LENSES, GIFT_CATALOG, GIFT_TIERS, VISUAL_FILTERS, getCssFilter } from '../data/seedData';
import type {
  ClubPost,
  Creator,
  DirectMessageThread,
  LiveRoom,
  ReelPost,
  UserProfile,
  WalletState,
} from '../types/social';

const mockUser: UserProfile = {
  id: 'user_me',
  name: 'كريم السالم',
  handle: 'karim_studio',
  bio: 'مبدع بصري',
  avatarMonogram: 'ك',
  avatarAccent: '#FF2D55',
  followersCount: 1200,
  followingCount: 45,
  isVerified: true,
};

const mockCreators: Creator[] = [
  {
    id: 'c1',
    name: 'طارق',
    handle: 'tariq',
    avatarMonogram: 'ط',
    avatarAccent: '#F59E0B',
    bio: '',
    isVerified: true,
    followersCount: 1000,
    followingCount: 10,
    totalLikesCount: 5000,
    isFollowing: true,
  },
];

const mockPosts: ReelPost[] = [
  {
    id: 'p1',
    creatorId: 'c1',
    caption: 'ليلة في العلا',
    category: 'سفر',
    hashtags: ['سفر'],
    soundTitle: 'سكون',
    soundMood: 'ambient',
    mediaType: 'image',
    durationSeconds: 18,
    createdAtLabel: 'الآن',
    likesCount: 10,
    commentsCount: 0,
    bookmarksCount: 2,
    sharesCount: 1,
    viewsCount: 500,
    giftsReceivedCoins: 0,
    isLiked: false,
    isBookmarked: false,
    isReposted: false,
    comments: [],
  },
  {
    id: 'p2',
    creatorId: 'c1',
    caption: 'طبخ سريع',
    category: 'طعام',
    hashtags: ['طعام'],
    soundTitle: 'مطبخ',
    soundMood: 'lofi',
    mediaType: 'image',
    durationSeconds: 18,
    createdAtLabel: 'الآن',
    likesCount: 20,
    commentsCount: 0,
    bookmarksCount: 5,
    sharesCount: 2,
    viewsCount: 800,
    giftsReceivedCoins: 0,
    isLiked: false,
    isBookmarked: false,
    isReposted: false,
    comments: [],
  },
];

test('calculateGiftSplit enforces exact 70% creator / 30% platform net split', () => {
  const split100 = calculateGiftSplit(100);
  assert.equal(split100.creatorShare, 70);
  assert.equal(split100.platformFee, 30);
  assert.equal(split100.creatorShare + split100.platformFee, 100);

  const split25 = calculateGiftSplit(25);
  assert.equal(split25.creatorShare, 18);
  assert.equal(split25.platformFee, 7);
  assert.equal(split25.creatorShare + split25.platformFee, 25);
});

test('sendGiftTransaction deducts viewer coins and records 70/30 net split', () => {
  const wallet: WalletState = {
    viewerCoins: 150,
    creatorEarningsCoins: 0,
    platformFeesCoins: 0,
    lastDailyClaimDate: null,
    transactions: [],
  };

  const tooExpensive = sendGiftTransaction(
    wallet,
    { id: 'g2', name: 'تاج', coins: 200, badgeText: 'VIP' },
    'طارق',
    'مقطع'
  );
  assert.ok(tooExpensive.error);
  assert.equal(tooExpensive.tx, null);

  const ok = sendGiftTransaction(
    wallet,
    { id: 'g1', name: 'قلب', coins: 50, badgeText: '50' },
    'كريم',
    'بث مباشر',
    true
  );
  assert.equal(ok.error, undefined);
  assert.equal(ok.wallet.viewerCoins, 100);
  assert.equal(ok.wallet.creatorEarningsCoins, 35);
  assert.equal(ok.wallet.platformFeesCoins, 15);
  assert.equal(ok.wallet.transactions.length, 1);
});

test('claimDailyViewerReward grants reward once per day', () => {
  const wallet: WalletState = {
    viewerCoins: 50,
    creatorEarningsCoins: 0,
    platformFeesCoins: 0,
    lastDailyClaimDate: null,
    transactions: [],
  };

  const first = claimDailyViewerReward(wallet, '2026-12-18');
  assert.equal(first.claimed, true);
  assert.equal(first.wallet.viewerCoins, 150);

  const second = claimDailyViewerReward(first.wallet, '2026-12-18');
  assert.equal(second.claimed, false);
  assert.equal(second.wallet.viewerCoins, 150);
});

test('filterPosts honors Feed Tuner muted and boosted categories', () => {
  const tuned = filterPosts(mockPosts, {
    feedMode: 'forYou',
    creators: mockCreators,
    algorithmPrefs: {
      mutedCategories: ['سفر'],
      boostedCategories: ['طعام'],
    },
  });
  assert.equal(tuned.length, 1);
  assert.equal(tuned[0].id, 'p2');
});

test('threaded replies and pinning comments update comment list order', () => {
  const c1 = addCommentToPost(mockPosts, 'p1', mockUser, 'تعليق أول', 'cmt_1');
  const c2 = addCommentToPost(c1.posts, 'p1', mockUser, 'تعليق ثاني', 'cmt_2');
  const pinned = togglePinComment(c2.posts, 'p1', 'cmt_1');
  assert.equal(pinned[0].comments[0].id, 'cmt_1');
  assert.equal(pinned[0].comments[0].isPinned, true);

  const replied = addReplyToComment(pinned, 'p1', 'cmt_1', mockUser, 'رد مفيد');
  assert.equal(replied.posts[0].comments[0].replies.length, 1);
  assert.equal(replied.posts[0].commentsCount, 3);
});

test('createNewPost preserves filters, textOverlay, pinnedCard, and duet source', () => {
  const created = createNewPost(
    {
      caption: 'مقطع دويتو مع فلتر دافئ',
      category: 'سفر',
      hashtagsRaw: '#دويتو',
      soundTitle: 'أصلي',
      soundMood: 'ambient',
      mediaType: 'kinetic',
      visualFilter: 'warm',
      textOverlay: { text: 'مرحباً بالعالم', color: '#FFFFFF', position: 'top' },
      pinnedCard: { title: 'الخطوات', items: ['خطوة 1', 'خطوة 2'] },
      duetFromPostId: 'p1',
      duetCreatorHandle: 'tariq',
    },
    mockUser
  );
  assert.ok(created.post);
  assert.equal(created.post.visualFilter, 'warm');
  assert.equal(created.post.textOverlay?.text, 'مرحباً بالعالم');
  assert.equal(created.post.pinnedCard?.items.length, 2);
  assert.equal(created.post.duetCreatorHandle, 'tariq');
});

test('live PK battles, DMs, clubs polls, and collections work cleanly', () => {
  const rooms: LiveRoom[] = [
    {
      id: 'lr1',
      title: 'تحدي',
      category: 'موسيقى',
      hostId: 'c1',
      opponentId: 'c2',
      isPkBattle: true,
      hostScore: 100,
      opponentScore: 80,
      pkSecondsRemaining: 120,
      viewerCount: 500,
      kineticTheme: 'pulse',
      chatMessages: [],
    },
  ];
  const updatedRooms = sendLiveGiftToRoom(
    rooms,
    'lr1',
    'opponent',
    { id: 'g1', name: 'صاروخ', coins: 50, badgeText: '50' },
    'كريم',
    { senderId: 'u_karim' }
  );
  assert.equal(updatedRooms[0].opponentScore, 130);
  assert.equal(updatedRooms[0].chatMessages.length, 1);
  assert.match(updatedRooms[0].chatMessages[0].text, /70%/);
  assert.equal(updatedRooms[0].supporters?.u_karim.totalCoins, 50);

  const threads: DirectMessageThread[] = [
    { id: 't1', participantCreatorId: 'c1', unreadCount: 1, messages: [] },
  ];
  const dmRes = sendDirectMessage(threads, 't1', 'user_me', 'أهلاً طارق');
  assert.equal(dmRes.threads[0].unreadCount, 0);
  assert.equal(dmRes.threads[0].messages.length, 1);

  const clubs: ClubPost[] = [
    {
      id: 'cp1',
      creatorId: 'c1',
      text: 'تصويت',
      createdAtLabel: 'الآن',
      likesCount: 0,
      isLiked: false,
      poll: {
        question: 'الرحلة القادمة؟',
        votedOptionId: null,
        options: [
          { id: 'o1', label: 'العلا', votes: 5 },
          { id: 'o2', label: 'أبها', votes: 3 },
        ],
      },
    },
  ];
  const voted = voteInClubPoll(clubs, 'cp1', 'o2');
  assert.equal(voted[0].poll?.votedOptionId, 'o2');
  assert.equal(voted[0].poll?.options[1].votes, 4);

  const newClub = createClubPostItem('منشور نادي', 'سؤال؟', ['أ', 'ب'], mockUser);
  assert.ok(newClub.clubPost?.poll);

  const colCreate = createCollectionFolder([], 'أفكار السفر');
  assert.equal(colCreate.collections.length, 1);
  const toggled = togglePostInCollection(colCreate.collections, colCreate.collections[0].id, 'p1');
  assert.deepEqual(toggled[0].postIds, ['p1']);
  assert.equal(formatCompactCount(1500), '1.5K');
});

test('post edit/delete, story creation, DM creation, and 70/30 payouts work cleanly', () => {
  const created = createNewPost(
    {
      caption: 'مقطع قابل للتعديل',
      category: 'تقنية',
      hashtagsRaw: '#تقنية',
      soundTitle: 'أصلي',
      soundMood: 'electronic',
      mediaType: 'kinetic',
    },
    mockUser,
    'my_post_1'
  );
  assert.ok(created.post);
  const edited = updatePostCaption([created.post], 'my_post_1', mockUser.id, 'وصف محدث للمقطع');
  assert.equal(edited.posts[0].caption, 'وصف محدث للمقطع');
  const afterDel = deletePostById(edited.posts, 'my_post_1', mockUser.id);
  assert.equal(afterDel.length, 0);

  const storyRes = createStoryItem([], mockUser, {
    headline: 'كواليس التصوير',
    caption: 'جاري الإعداد',
  });
  assert.equal(storyRes.stories.length, 1);

  const dmRes = sendOrCreateDmForCreator([], 'c1', mockUser.id, 'مرحباً طارق', {
    sharedPostId: 'p1',
  });
  assert.equal(dmRes.threads.length, 1);
  assert.equal(dmRes.threads[0].messages[0].sharedPostId, 'p1');

  const wallet: WalletState = {
    viewerCoins: 200,
    creatorEarningsCoins: 280,
    creatorWithdrawnCoins: 0,
    platformFeesCoins: 120,
    lastDailyClaimDate: null,
    transactions: [
      {
        id: 't1',
        giftName: 'تاج',
        senderName: 'فهد',
        recipientName: 'كريم',
        contextLabel: 'بث',
        totalCoins: 400,
        creatorShare: 280,
        platformFee: 120,
        createdAtLabel: 'الآن',
      },
    ],
    payouts: [],
  };
  const payoutRes = requestCreatorPayout(wallet, 120, 'حساب بنكي');
  assert.equal(payoutRes.error, undefined);
  assert.equal(payoutRes.wallet.creatorWithdrawnCoins, 120);
  assert.equal(payoutRes.wallet.payouts?.length, 1);

  const supporters = getTopSupporters(wallet.transactions);
  assert.equal(supporters[0].name, 'فهد');
  assert.equal(supporters[0].totalCoins, 400);
});

test('pending_review top-up orders do not credit coins until approved and reject leaves balance unchanged', () => {
  const baseWallet: WalletState = {
    viewerCoins: 100,
    creatorEarningsCoins: 0,
    platformFeesCoins: 0,
    lastDailyClaimDate: null,
    transactions: [],
    topUpOrders: [],
  };

  const p1 = recordPendingTopUpOrder(baseWallet, {
    method: 'etisalat_cash',
    amountCoins: 500,
    amountEgp: 225,
    maskedTarget: 'اتصالات كاش 011••••789',
    receiptRef: 'EC-948201',
    referenceCode: 'NBD-EC-1001',
  });
  assert.equal(p1.wallet.viewerCoins, 100);
  assert.equal(p1.order.status, 'pending_review');

  const p2 = recordPendingTopUpOrder(p1.wallet, {
    method: 'etisalat_cash',
    amountCoins: 250,
    amountEgp: 120,
    maskedTarget: 'اتصالات كاش 011••••111',
    receiptRef: 'EC-999222',
    referenceCode: 'NBD-EC-1002',
  });
  assert.equal(p2.wallet.viewerCoins, 100);
  assert.equal(p2.wallet.topUpOrders?.length, 2);

  const rejected = reviewTopUpOrder(p2.wallet, 'NBD-EC-1002', 'rejected');
  assert.equal(rejected.error, undefined);
  assert.equal(rejected.order?.status, 'rejected');
  assert.equal(rejected.wallet.viewerCoins, 100);

  const doubleReview = reviewTopUpOrder(rejected.wallet, 'NBD-EC-1002', 'approved');
  assert.ok(doubleReview.error);
  assert.equal(doubleReview.wallet.viewerCoins, 100);

  const approved = reviewTopUpOrder(rejected.wallet, 'NBD-EC-1001', 'approved');
  assert.equal(approved.error, undefined);
  assert.equal(approved.order?.status, 'approved');
  assert.equal(approved.wallet.viewerCoins, 600);
});

test('payout lifecycle reserves coins as pending_payout, blocks duplicates, records audit log, and refunds on reject', () => {
  const wallet: WalletState = {
    viewerCoins: 100,
    creatorEarningsCoins: 320,
    creatorWithdrawnCoins: 0,
    platformFeesCoins: 80,
    lastDailyClaimDate: null,
    transactions: [],
    payouts: [],
  };

  const negative = requestCreatorPayout(wallet, -100, 'اتصالات كاش 011••••789');
  assert.ok(negative.error);
  assert.equal(negative.wallet.creatorWithdrawnCoins, 0);

  const first = requestCreatorPayout(wallet, 120, 'اتصالات كاش 011••••789', {
    method: 'etisalat_cash',
    amountEgp: 60,
    referenceCode: 'NBD-PAY-A1',
    idempotencyKey: 'idem_1',
  });
  assert.equal(first.error, undefined);
  assert.equal(first.wallet.creatorWithdrawnCoins, 120);
  assert.equal(first.payout?.status, 'pending_payout');
  assert.equal(first.payout?.auditLog?.length, 1);
  assert.equal(first.payout?.auditLog?.[0].toStatus, 'pending');

  const dupIdem = requestCreatorPayout(first.wallet, 80, 'اتصالات كاش 011••••789', {
    method: 'etisalat_cash',
    amountEgp: 40,
    referenceCode: 'NBD-PAY-A2',
    idempotencyKey: 'idem_1',
  });
  assert.ok(dupIdem.error);
  assert.equal(dupIdem.wallet.creatorWithdrawnCoins, 120);

  const dupPending = requestCreatorPayout(first.wallet, 120, 'اتصالات كاش 011••••789', {
    method: 'etisalat_cash',
    amountEgp: 60,
    referenceCode: 'NBD-PAY-A3',
    idempotencyKey: 'idem_2',
  });
  assert.ok(dupPending.error);

  const skipToPaid = transitionCreatorPayout(first.wallet, 'NBD-PAY-A1', 'paid');
  assert.ok(skipToPaid.error);

  const approved = transitionCreatorPayout(first.wallet, 'NBD-PAY-A1', 'approved', {
    actor: 'admin@nabd.app',
  });
  assert.equal(approved.error, undefined);
  assert.equal(approved.payout?.status, 'approved');
  assert.equal(approved.payout?.auditLog?.length, 2);

  const paid = transitionCreatorPayout(approved.wallet, 'NBD-PAY-A1', 'paid', {
    actor: 'server_disbursement',
    disbursementRef: 'SRV-DISB-9911',
  });
  assert.equal(paid.error, undefined);
  assert.equal(paid.payout?.status, 'paid');
  assert.equal(paid.payout?.disbursementRef, 'SRV-DISB-9911');
  assert.equal(paid.payout?.auditLog?.length, 3);

  const second = requestCreatorPayout(paid.wallet, 100, 'اتصالات كاش 011••••222', {
    method: 'etisalat_cash',
    amountEgp: 50,
    referenceCode: 'NBD-PAY-B1',
    idempotencyKey: 'idem_3',
  });
  assert.equal(second.error, undefined);
  assert.equal(second.wallet.creatorWithdrawnCoins, 220);

  const rejected = transitionCreatorPayout(second.wallet, 'NBD-PAY-B1', 'rejected', {
    actor: 'admin@nabd.app',
  });
  assert.equal(rejected.error, undefined);
  assert.equal(rejected.payout?.status, 'rejected');
  assert.equal(rejected.wallet.creatorWithdrawnCoins, 120);
  assert.equal(rejected.payout?.auditLog?.length, 2);
});

test('gift catalog covers 10 EGP to 50,000 EGP across 5 escalating tiers with distinct shapes and 70/30 net splits', () => {
  assert.equal(GIFT_TIERS.length, 5);
  assert.equal(GIFT_CATALOG[0].egpValue, 10);
  assert.equal(GIFT_CATALOG[0].coins, 20);
  const topGift = GIFT_CATALOG[GIFT_CATALOG.length - 1];
  assert.equal(topGift.egpValue, 50000);
  assert.equal(topGift.coins, 100000);

  const uniqueShapes = new Set(GIFT_CATALOG.map((g) => g.shape));
  assert.equal(uniqueShapes.size, GIFT_CATALOG.length);

  for (const tier of GIFT_TIERS) {
    const items = GIFT_CATALOG.filter((g) => g.tierId === tier.id);
    assert.ok(items.length >= 3, `Tier ${tier.id} should contain multiple shapes/gifts`);
    for (const item of items) {
      assert.equal(item.animationLevel, tier.animationLevel);
    }
  }

  const starterSplit = calculateGiftSplit(GIFT_CATALOG[0].coins);
  assert.equal(starterSplit.creatorShare, 14);
  assert.equal(starterSplit.platformFee, 6);

  const royalSplit = calculateGiftSplit(topGift.coins);
  assert.equal(royalSplit.creatorShare, 70000);
  assert.equal(royalSplit.platformFee, 30000);
});

test('multi-mode live creation, audio seat join/mute, and studio metrics work cleanly', () => {
  const audioRoom = createLiveRoomItem(
    { mode: 'audio', title: 'جلسة صوتية مباشرة', audioTopic: 'مستقبل الفيديو' },
    mockUser,
    mockCreators,
    'live_aud_t'
  );
  assert.equal(audioRoom.mode, 'audio');
  assert.equal(audioRoom.audioSeats?.length, 6);
  assert.equal(audioRoom.audioSeats?.[0].userId, mockUser.id);

  const guest: UserProfile = { ...mockUser, id: 'guest_u', name: 'ضيف نبض' };
  const joined = toggleJoinAudioSeat([audioRoom], 'live_aud_t', 'seat_2', guest);
  assert.equal(joined[0].audioSeats?.[1].userId, 'guest_u');
  assert.equal(joined[0].audioSeats?.[1].isMuted, false);

  const muted = toggleAudioSeatMute(joined, 'live_aud_t', 'seat_2', 'guest_u');
  assert.equal(muted[0].audioSeats?.[1].isMuted, true);
  assert.equal(muted[0].audioSeats?.[1].isSpeaking, false);

  const left = toggleJoinAudioSeat(muted, 'live_aud_t', 'seat_2', guest);
  assert.equal(left[0].audioSeats?.[1].userId, undefined);

  const gameRoom = createLiveRoomItem(
    { mode: 'gaming', title: 'سباق مباشر', gameTitle: 'Night Apex', resolutionLabel: '4K · 60fps' },
    mockUser,
    mockCreators,
    'live_game_t'
  );
  assert.equal(gameRoom.mode, 'gaming');
  assert.equal(gameRoom.gameTitle, 'Night Apex');
  assert.equal(gameRoom.resolutionLabel, '4K · 60fps');

  const ownPosts = mockPosts.map((p) => ({ ...p, creatorId: mockUser.id }));
  const metrics = computeStudioMetrics(ownPosts, mockUser.id, {
    viewerCoins: 500,
    creatorEarningsCoins: 400,
    creatorWithdrawnCoins: 100,
    platformFeesCoins: 100,
    lastDailyClaimDate: null,
    transactions: [],
  });
  assert.equal(metrics.postsCount, 2);
  assert.equal(metrics.totalViews, 1300);
  assert.equal(metrics.availableEarningsCoins, 300);
  assert.equal(metrics.availableEarningsEgp, 150);
  assert.ok(metrics.engagementRatePct > 0);
});

test('Snapchat AR lenses and intensity-scaled color filters persist cleanly on posts', () => {
  assert.equal(VISUAL_FILTERS.length, 10);
  assert.equal(AR_LENSES.length, 10);
  assert.equal(new Set(AR_LENSES.map((l) => l.id)).size, AR_LENSES.length);

  assert.equal(getCssFilter('golden', 0), 'none');
  assert.equal(getCssFilter('none', 100), 'none');
  const halfGolden = getCssFilter('golden', 50);
  assert.match(halfGolden, /sepia\(0\.140\)/);
  assert.match(halfGolden, /saturate\(1\.190\)/);
  assert.equal(getCssFilter('golden', 100), VISUAL_FILTERS.find((f) => f.id === 'golden')?.cssFilter);

  const created = createNewPost(
    {
      caption: 'لقطة مع عدسة كلب لطيف وفلتر بريق',
      category: 'أزياء',
      hashtagsRaw: '#عدسات #نبض',
      soundTitle: 'أصلي',
      soundMood: 'lofi',
      mediaType: 'image',
      visualFilter: 'beauty',
      filterIntensity: 75,
      arLens: 'puppy',
      lensScale: 1.2,
      lensOffsetY: -6,
    },
    mockUser
  );
  assert.ok(created.post);
  assert.equal(created.post.arLens, 'puppy');
  assert.equal(created.post.visualFilter, 'beauty');
  assert.equal(created.post.filterIntensity, 75);
  assert.equal(created.post.lensScale, 1.2);
  assert.equal(created.post.lensOffsetY, -6);
});

test('computeTopSupporters aggregates live gifts, sorts top 3, and falls back to gift chat events', () => {
  const seedRoom: LiveRoom = {
    id: 'lr_seed',
    title: 'Seed Live',
    category: 'سفر',
    hostId: 'c1',
    opponentId: 'c2',
    isPkBattle: true,
    hostScore: 100,
    opponentScore: 100,
    pkSecondsRemaining: 60,
    viewerCount: 200,
    kineticTheme: 'pulse',
    chatMessages: [
      { id: 'm1', senderName: 'زياد', text: 'أرسل نجمة (50 عملة · 70% للمذيع)', isGiftEvent: true },
      { id: 'm2', senderName: 'فهد', text: 'أرسل صاروخ (1,200 عملة)', isGiftEvent: true },
      { id: 'm3', senderName: 'زياد', text: 'أرسل وردة (20 عملة)', isGiftEvent: true },
    ],
  };

  const fallbackTop = computeTopSupporters(seedRoom, 3);
  assert.equal(fallbackTop.length, 2);
  assert.equal(fallbackTop[0].name, 'فهد');
  assert.equal(fallbackTop[0].totalCoins, 1200);
  assert.equal(fallbackTop[1].name, 'زياد');
  assert.equal(fallbackTop[1].totalCoins, 70);
  assert.equal(fallbackTop[1].giftCount, 2);

  let rooms = [seedRoom];
  rooms = sendLiveGiftToRoom(rooms, 'lr_seed', 'host', { id: 'g1', name: 'وردة', coins: 20, badgeText: '20' }, 'كريم', { senderId: 'u1' });
  rooms = sendLiveGiftToRoom(rooms, 'lr_seed', 'host', { id: 'g2', name: 'تاج', coins: 100, badgeText: '100' }, 'نورة', { senderId: 'u2' });
  rooms = sendLiveGiftToRoom(rooms, 'lr_seed', 'host', { id: 'g3', name: 'أسد', coins: 500, badgeText: '500' }, 'سارة', { senderId: 'u3' });
  rooms = sendLiveGiftToRoom(rooms, 'lr_seed', 'host', { id: 'g4', name: 'ماسة', coins: 300, badgeText: '300' }, 'علي', { senderId: 'u4' });
  rooms = sendLiveGiftToRoom(rooms, 'lr_seed', 'host', { id: 'g5', name: 'صاروخ', coins: 250, badgeText: '250' }, 'نورة', { senderId: 'u2', isFreeSupport: true });

  const top3 = computeTopSupporters(rooms[0], 3);
  assert.equal(top3.length, 3);
  assert.equal(top3[0].name, 'سارة');
  assert.equal(top3[0].totalCoins, 500);
  assert.equal(top3[1].name, 'نورة');
  assert.equal(top3[1].totalCoins, 350);
  assert.equal(top3[1].giftCount, 2);
  assert.equal(top3[2].name, 'علي');
  assert.equal(top3[2].totalCoins, 300);
});

test('summarizePkBattle detects host winner, opponent winner, tie, and MVP top supporter', () => {
  const baseRoom = {
    chatMessages: [],
    supporters: {
      u1: { userId: 'u1', name: 'فهد', totalCoins: 400, giftCount: 2 },
      u2: { userId: 'u2', name: 'لينا', totalCoins: 150, giftCount: 1 },
    },
  };

  const hostWin = summarizePkBattle({ ...baseRoom, hostScore: 500, opponentScore: 300 }, 'طارق', 'نورة');
  assert.equal(hostWin.winner, 'host');
  assert.equal(hostWin.winnerName, 'طارق');
  assert.equal(hostWin.topSupporter?.name, 'فهد');

  const oppWin = summarizePkBattle({ ...baseRoom, hostScore: 200, opponentScore: 600 }, 'طارق', 'نورة');
  assert.equal(oppWin.winner, 'opponent');
  assert.equal(oppWin.winnerName, 'نورة');

  const tieRes = summarizePkBattle({ ...baseRoom, hostScore: 400, opponentScore: 400 }, 'طارق', 'نورة');
  assert.equal(tieRes.winner, 'tie');
  assert.equal(tieRes.winnerName, '');
  assert.equal(tieRes.topSupporter?.totalCoins, 400);
});


