import type {
  AlgorithmPreferences,
  ArLensId,
  AudioSeat,
  BookmarkCollection,
  ClubPost,
  CommentItem,
  Creator,
  DirectMessageThread,
  FeedMode,
  GiftItem,
  GiftTransaction,
  KineticTheme,
  LiveMode,
  LiveRoom,
  LiveSupporterEntry,
  NotificationItem,
  PayoutAuditEntry,
  PayoutLifecycleStatus,
  PayoutRecord,
  PersistedSocialState,
  PinnedCard,
  ReelCategory,
  ReelPost,
  StoryItem,
  TextOverlay,
  TopUpOrderRecord,
  UserProfile,
  VisualFilter,
  VisualMediaType,
  WalletState,
} from '../types/social';
import {
  canTransitionPayoutStatus,
  validatePayoutAmount,
} from './paymentEngine';

export const STORAGE_KEY = 'nabd_social_state_v2';
export const CREATOR_SHARE_RATE = 0.7; // 70% creator, 30% platform net after payment/transfer fees & chargebacks

export function formatCompactCount(value: number): string {
  const safe = Math.max(0, Math.floor(value));
  if (safe >= 1_000_000) {
    const num = (safe / 1_000_000).toFixed(1);
    return `${num.endsWith('.0') ? num.slice(0, -2) : num}M`;
  }
  if (safe >= 1_000) {
    const num = (safe / 1_000).toFixed(1);
    return `${num.endsWith('.0') ? num.slice(0, -2) : num}K`;
  }
  return String(safe);
}

export function calculateGiftSplit(totalCoins: number): {
  totalCoins: number;
  creatorShare: number;
  platformFee: number;
} {
  const safeTotal = Math.max(0, Math.floor(totalCoins));
  const creatorShare = Math.round(safeTotal * CREATOR_SHARE_RATE);
  const platformFee = safeTotal - creatorShare;
  return {
    totalCoins: safeTotal,
    creatorShare,
    platformFee,
  };
}

export interface FilterPostsOptions {
  feedMode?: FeedMode;
  category?: ReelCategory;
  searchQuery?: string;
  creators?: Creator[];
  algorithmPrefs?: AlgorithmPreferences;
}

export function filterPosts(posts: ReelPost[], options: FilterPostsOptions): ReelPost[] {
  const {
    feedMode = 'forYou',
    category = 'الكل',
    searchQuery = '',
    creators = [],
    algorithmPrefs,
  } = options;
  const followingIds = new Set(creators.filter((c) => c.isFollowing).map((c) => c.id));
  const creatorMap = new Map(creators.map((c) => [c.id, c]));
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const mutedSet = new Set(algorithmPrefs?.mutedCategories ?? []);
  const boostedSet = new Set(algorithmPrefs?.boostedCategories ?? []);

  const filtered = posts.filter((post) => {
    if (feedMode === 'following' && !followingIds.has(post.creatorId)) {
      return false;
    }

    if (category === 'الكل' && feedMode === 'forYou' && mutedSet.has(post.category)) {
      return false;
    }

    if (category !== 'الكل' && post.category !== category) {
      return false;
    }

    if (normalizedQuery.length > 0) {
      const creator = creatorMap.get(post.creatorId);
      const haystack = [
        post.caption,
        post.category,
        post.soundTitle,
        ...post.hashtags,
        creator?.name ?? '',
        creator?.handle ?? '',
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });

  if (boostedSet.size === 0 || feedMode !== 'forYou' || normalizedQuery.length > 0) {
    return filtered;
  }

  return [...filtered].sort((a, b) => {
    const aBoost = boostedSet.has(a.category) ? 1 : 0;
    const bBoost = boostedSet.has(b.category) ? 1 : 0;
    return bBoost - aBoost;
  });
}

export function toggleLikePost(posts: ReelPost[], postId: string): ReelPost[] {
  return posts.map((post) => {
    if (post.id !== postId) return post;
    const nextLiked = !post.isLiked;
    return {
      ...post,
      isLiked: nextLiked,
      likesCount: Math.max(0, post.likesCount + (nextLiked ? 1 : -1)),
    };
  });
}

export function ensureLikedPost(posts: ReelPost[], postId: string): ReelPost[] {
  return posts.map((post) => {
    if (post.id !== postId || post.isLiked) return post;
    return {
      ...post,
      isLiked: true,
      likesCount: post.likesCount + 1,
    };
  });
}

export function toggleBookmarkPost(posts: ReelPost[], postId: string): ReelPost[] {
  return posts.map((post) => {
    if (post.id !== postId) return post;
    const nextBookmarked = !post.isBookmarked;
    return {
      ...post,
      isBookmarked: nextBookmarked,
      bookmarksCount: Math.max(0, post.bookmarksCount + (nextBookmarked ? 1 : -1)),
    };
  });
}

export function toggleRepostPost(posts: ReelPost[], postId: string): ReelPost[] {
  return posts.map((post) => {
    if (post.id !== postId) return post;
    const nextReposted = !post.isReposted;
    return {
      ...post,
      isReposted: nextReposted,
      sharesCount: Math.max(0, post.sharesCount + (nextReposted ? 1 : -1)),
    };
  });
}

export function addCommentToPost(
  posts: ReelPost[],
  postId: string,
  user: UserProfile,
  rawText: string,
  commentId?: string
): { posts: ReelPost[]; added: CommentItem | null; error?: string } {
  const text = rawText.trim();
  if (text.length === 0) {
    return { posts, added: null, error: 'يرجى كتابة تعليق قبل الإرسال.' };
  }
  if (text.length > 300) {
    return { posts, added: null, error: 'الحد الأقصى للتعليق هو 300 حرف.' };
  }

  const newComment: CommentItem = {
    id: commentId ?? `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    authorId: user.id,
    authorName: user.name,
    authorHandle: user.handle,
    authorMonogram: user.avatarMonogram,
    authorAvatarUrl: user.avatarUrl,
    text,
    createdAtLabel: 'الآن',
    likesCount: 0,
    isLiked: false,
    isPinned: false,
    replies: [],
  };

  let found = false;
  const updatedPosts = posts.map((post) => {
    if (post.id !== postId) return post;
    found = true;
    const pinned = post.comments.filter((c) => c.isPinned);
    const unpinned = post.comments.filter((c) => !c.isPinned);
    return {
      ...post,
      commentsCount: post.commentsCount + 1,
      comments: [...pinned, newComment, ...unpinned],
    };
  });

  return {
    posts: updatedPosts,
    added: found ? newComment : null,
    error: found ? undefined : 'لم يتم العثور على المقطع.',
  };
}

export function addReplyToComment(
  posts: ReelPost[],
  postId: string,
  commentId: string,
  user: UserProfile,
  rawText: string
): { posts: ReelPost[]; error?: string } {
  const text = rawText.trim();
  if (text.length === 0) {
    return { posts, error: 'يرجى كتابة رد قبل الإرسال.' };
  }
  if (text.length > 240) {
    return { posts, error: 'الحد الأقصى للرد هو 240 حرفاً.' };
  }

  const updated = posts.map((post) => {
    if (post.id !== postId) return post;
    return {
      ...post,
      commentsCount: post.commentsCount + 1,
      comments: post.comments.map((cmt) => {
        if (cmt.id !== commentId) return cmt;
        return {
          ...cmt,
          replies: [
            ...(cmt.replies ?? []),
            {
              id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              authorId: user.id,
              authorName: user.name,
              authorMonogram: user.avatarMonogram,
              authorAvatarUrl: user.avatarUrl,
              text,
              createdAtLabel: 'الآن',
            },
          ],
        };
      }),
    };
  });

  return { posts: updated };
}

export function togglePinComment(
  posts: ReelPost[],
  postId: string,
  commentId: string
): ReelPost[] {
  return posts.map((post) => {
    if (post.id !== postId) return post;
    const nextComments = post.comments.map((c) =>
      c.id === commentId ? { ...c, isPinned: !c.isPinned } : { ...c, isPinned: false }
    );
    nextComments.sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0));
    return { ...post, comments: nextComments };
  });
}

export function toggleCommentLike(
  posts: ReelPost[],
  postId: string,
  commentId: string
): ReelPost[] {
  return posts.map((post) => {
    if (post.id !== postId) return post;
    return {
      ...post,
      comments: post.comments.map((cmt) => {
        if (cmt.id !== commentId) return cmt;
        const nextLiked = !cmt.isLiked;
        return {
          ...cmt,
          isLiked: nextLiked,
          likesCount: Math.max(0, cmt.likesCount + (nextLiked ? 1 : -1)),
        };
      }),
    };
  });
}

export function toggleFollowCreator(creators: Creator[], creatorId: string): Creator[] {
  return creators.map((creator) => {
    if (creator.id !== creatorId) return creator;
    const nextFollowing = !creator.isFollowing;
    return {
      ...creator,
      isFollowing: nextFollowing,
      followersCount: Math.max(0, creator.followersCount + (nextFollowing ? 1 : -1)),
    };
  });
}

export interface CreatePostInput {
  caption: string;
  subtitleText?: string;
  category: Exclude<ReelCategory, 'الكل'>;
  hashtagsRaw: string;
  soundTitle: string;
  soundMood: ReelPost['soundMood'];
  soundTrackId?: string;
  soundArtist?: string;
  soundAudioUrl?: string;
  soundLicense?: 'royalty_free' | 'original' | 'demo';
  soundStartSeconds?: number;
  soundMixVolume?: number;
  cameraAudioMuted?: boolean;
  mediaType: VisualMediaType;
  mediaUrl?: string;
  kineticTheme?: KineticTheme;
  visualFilter?: VisualFilter;
  filterIntensity?: number;
  arLens?: ArLensId;
  lensScale?: number;
  lensOffsetY?: number;
  textOverlay?: TextOverlay;
  pinnedCard?: PinnedCard;
  duetFromPostId?: string;
  duetCreatorHandle?: string;
  playbackSpeed?: 1 | 1.5 | 2;
  allowDuet?: boolean;
  allowDownload?: boolean;
  allowRepost?: boolean;
}

export function extractHashtags(raw: string): string[] {
  const tokens = raw
    .split(/[\s,،]+/)
    .map((t) => t.trim().replace(/^#+/, ''))
    .filter((t) => t.length >= 2 && t.length <= 28);
  return Array.from(new Set(tokens)).slice(0, 5);
}

export function createNewPost(
  input: CreatePostInput,
  currentUser: UserProfile,
  postId?: string
): { post: ReelPost | null; error?: string } {
  const caption = input.caption.trim();
  if (caption.length < 3) {
    return { post: null, error: 'أضف وصفاً لا يقل عن 3 أحرف للمقطع.' };
  }
  if (caption.length > 280) {
    return { post: null, error: 'يجب ألا يتجاوز الوصف 280 حرفاً.' };
  }

  const hashtags = extractHashtags(input.hashtagsRaw);
  const cleanOverlay =
    input.textOverlay && input.textOverlay.text.trim().length > 0
      ? { ...input.textOverlay, text: input.textOverlay.text.trim() }
      : undefined;

  const cleanPinnedCard =
    input.pinnedCard &&
    input.pinnedCard.title.trim().length > 0 &&
    input.pinnedCard.items.some((i) => i.trim().length > 0)
      ? {
          title: input.pinnedCard.title.trim(),
          items: input.pinnedCard.items.map((i) => i.trim()).filter(Boolean),
        }
      : undefined;

  const post: ReelPost = {
    id: postId ?? `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    creatorId: currentUser.id,
    caption,
    subtitleText: input.subtitleText?.trim() || caption,
    category: input.category,
    hashtags: hashtags.length > 0 ? hashtags : [input.category, 'نبض'],
    soundTitle: input.soundTitle.trim() || `صوت أصلي — ${currentUser.name}`,
    soundMood: input.soundMood,
    soundTrackId: input.soundTrackId,
    soundArtist: input.soundArtist?.trim() || undefined,
    soundAudioUrl: input.soundAudioUrl,
    soundLicense: input.soundLicense,
    soundStartSeconds:
      typeof input.soundStartSeconds === 'number'
        ? Math.max(0, Math.round(input.soundStartSeconds))
        : undefined,
    soundMixVolume:
      typeof input.soundMixVolume === 'number'
        ? Math.max(0, Math.min(1, input.soundMixVolume))
        : undefined,
    cameraAudioMuted: input.cameraAudioMuted,
    mediaType: input.mediaType,
    mediaUrl: input.mediaUrl,
    kineticTheme: input.kineticTheme ?? 'aurora',
    visualFilter: input.visualFilter ?? 'none',
    filterIntensity:
      typeof input.filterIntensity === 'number'
        ? Math.max(0, Math.min(100, Math.round(input.filterIntensity)))
        : 100,
    arLens: input.arLens ?? 'none',
    lensScale:
      typeof input.lensScale === 'number'
        ? Math.max(0.6, Math.min(1.6, input.lensScale))
        : 1,
    lensOffsetY:
      typeof input.lensOffsetY === 'number'
        ? Math.max(-30, Math.min(30, input.lensOffsetY))
        : 0,
    textOverlay: cleanOverlay,
    pinnedCard: cleanPinnedCard,
    duetFromPostId: input.duetFromPostId,
    duetCreatorHandle: input.duetCreatorHandle,
    playbackSpeed: input.playbackSpeed ?? 1,
    durationSeconds: 18,
    createdAtLabel: 'الآن',
    likesCount: 0,
    commentsCount: 0,
    bookmarksCount: 0,
    sharesCount: 0,
    viewsCount: 1,
    giftsReceivedCoins: 0,
    isLiked: false,
    isBookmarked: false,
    isReposted: false,
    allowDuet: input.allowDuet !== false,
    allowDownload: input.allowDownload !== false,
    allowRepost: input.allowRepost !== false,
    comments: [],
  };

  return { post };
}

export function deletePostById(
  posts: ReelPost[],
  postId: string,
  currentUserId: string
): ReelPost[] {
  return posts.filter((p) => !(p.id === postId && p.creatorId === currentUserId));
}

export function updatePostCaption(
  posts: ReelPost[],
  postId: string,
  currentUserId: string,
  rawCaption: string
): { posts: ReelPost[]; error?: string } {
  const caption = rawCaption.trim();
  if (caption.length < 3) {
    return { posts, error: 'الوصف يجب أن يكون 3 أحرف على الأقل.' };
  }
  return {
    posts: posts.map((p) =>
      p.id === postId && p.creatorId === currentUserId
        ? { ...p, caption, subtitleText: caption }
        : p
    ),
  };
}

export function sendGiftTransaction(
  wallet: WalletState,
  gift: GiftItem,
  recipientName: string,
  contextLabel: string,
  isRecipientCurrentUser = false,
  senderName = 'كريم السالم'
): { wallet: WalletState; tx: GiftTransaction | null; error?: string } {
  if (wallet.viewerCoins < gift.coins) {
    return {
      wallet,
      tx: null,
      error: 'رصيد العملات لا يكفي. احصل على عملات إضافية من المحفظة أو المكافأة اليومية.',
    };
  }

  const split = calculateGiftSplit(gift.coins);
  const tx: GiftTransaction = {
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    giftName: gift.name,
    senderName,
    recipientName,
    contextLabel,
    totalCoins: split.totalCoins,
    creatorShare: split.creatorShare,
    platformFee: split.platformFee,
    createdAtLabel: 'الآن',
  };

  return {
    wallet: {
      ...wallet,
      viewerCoins: wallet.viewerCoins - split.totalCoins,
      creatorEarningsCoins:
        wallet.creatorEarningsCoins + (isRecipientCurrentUser ? split.creatorShare : 0),
      platformFeesCoins: wallet.platformFeesCoins + split.platformFee,
      transactions: [tx, ...wallet.transactions].slice(0, 30),
    },
    tx,
  };
}

export function requestCreatorPayout(
  wallet: WalletState,
  amountCoins: number,
  methodLabel: string,
  extra?: {
    amountEgp?: number;
    referenceCode?: string;
    method?: PayoutRecord['method'];
    idempotencyKey?: string;
    auditLog?: PayoutAuditEntry[];
    status?: PayoutLifecycleStatus;
  }
): { wallet: WalletState; payout: PayoutRecord | null; error?: string } {
  const withdrawn = wallet.creatorWithdrawnCoins ?? 0;
  const available = Math.max(0, wallet.creatorEarningsCoins - withdrawn);
  const amountCheck = validatePayoutAmount(amountCoins, available);
  if (!amountCheck.valid) {
    return { wallet, payout: null, error: amountCheck.error };
  }
  const cleanAmount = amountCheck.amountCoins;
  const cleanLabel = methodLabel.trim() || 'إنستا باي';
  const existingPayouts = wallet.payouts ?? [];

  if (
    extra?.idempotencyKey &&
    existingPayouts.some(
      (p) => p.idempotencyKey && p.idempotencyKey === extra.idempotencyKey
    )
  ) {
    return {
      wallet,
      payout: null,
      error: 'طلب سحب مكرر: تم تسجيل هذا الطلب بالفعل.',
    };
  }

  const hasMatchingPending = existingPayouts.some(
    (p) =>
      (p.status === 'pending_payout' || (!p.status && p.statusLabel.includes('معلق'))) &&
      p.methodLabel === cleanLabel &&
      p.amountCoins === cleanAmount
  );
  if (hasMatchingPending) {
    return {
      wallet,
      payout: null,
      error: 'يوجد طلب سحب معلق بالفعل بنفس المبلغ والمحفظة.',
    };
  }

  const payoutId =
    extra?.referenceCode ??
    `NBD-PAY-${Date.now().toString(36).toUpperCase()}`;
  const nowIso = new Date().toISOString();
  const initialAudit: PayoutAuditEntry[] =
    extra?.auditLog && extra.auditLog.length > 0
      ? extra.auditLog
      : [
          {
            id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            payoutId,
            fromStatus: 'created',
            toStatus: 'pending',
            actor: 'creator',
            note: `تم حجز ${cleanAmount} عملة بحالة pending_payout عبر ${cleanLabel}.`,
            timestampIso: nowIso,
          },
        ];

  const payout: PayoutRecord = {
    id: payoutId,
    amountCoins: cleanAmount,
    amountEgp: extra?.amountEgp,
    method: extra?.method,
    methodLabel: cleanLabel,
    referenceCode: extra?.referenceCode ?? payoutId,
    idempotencyKey: extra?.idempotencyKey,
    status: extra?.status ?? 'pending_payout',
    statusLabel: 'معلق — محجوز للمراجعة (pending_payout)',
    auditLog: initialAudit,
    createdAtLabel: 'الآن',
  };
  return {
    wallet: {
      ...wallet,
      creatorWithdrawnCoins: withdrawn + cleanAmount,
      payouts: [payout, ...existingPayouts].slice(0, 20),
    },
    payout,
  };
}

export function transitionCreatorPayout(
  wallet: WalletState,
  payoutIdOrRef: string,
  nextStatus: 'approved' | 'paid' | 'rejected',
  meta?: {
    actor?: string;
    note?: string;
    disbursementRef?: string;
    timestampIso?: string;
  }
): { wallet: WalletState; payout: PayoutRecord | null; error?: string } {
  const list = wallet.payouts ?? [];
  const target = list.find(
    (p) => p.id === payoutIdOrRef || p.referenceCode === payoutIdOrRef
  );
  if (!target) {
    return { wallet, payout: null, error: 'طلب السحب غير موجود.' };
  }
  const currentStatus: PayoutLifecycleStatus = target.status ?? 'pending_payout';
  if (!canTransitionPayoutStatus(currentStatus, nextStatus)) {
    return {
      wallet,
      payout: null,
      error: `لا يمكن تحويل طلب السحب من ${currentStatus} إلى ${nextStatus}.`,
    };
  }

  const labelMap: Record<'approved' | 'paid' | 'rejected', string> = {
    approved: 'معتمد — جاهز للصرف (approved)',
    paid: 'تم الصرف من السيرفر (paid)',
    rejected: 'مرفوض — تم فك الحجز (rejected)',
  };
  const fromServerStatus = currentStatus === 'pending_payout' ? 'pending' : currentStatus;
  const auditEntry: PayoutAuditEntry = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    payoutId: target.referenceCode ?? target.id,
    fromStatus: fromServerStatus,
    toStatus: nextStatus,
    actor: meta?.actor ?? 'server_admin',
    note:
      meta?.note ??
      (nextStatus === 'approved'
        ? 'تمت مراجعة واعتماد طلب السحب.'
        : nextStatus === 'paid'
        ? 'تم تنفيذ الصرف من السيرفر بنجاح.'
        : 'تم رفض الطلب وإرجاع الرصيد المحجوز للمبدع.'),
    timestampIso: meta?.timestampIso ?? new Date().toISOString(),
  };

  const updatedPayout: PayoutRecord = {
    ...target,
    status: nextStatus,
    statusLabel: labelMap[nextStatus],
    disbursementRef: meta?.disbursementRef ?? target.disbursementRef,
    auditLog: [...(target.auditLog ?? []), auditEntry].slice(-20),
  };

  const nextWithdrawn =
    nextStatus === 'rejected'
      ? Math.max(0, (wallet.creatorWithdrawnCoins ?? 0) - target.amountCoins)
      : wallet.creatorWithdrawnCoins ?? 0;

  return {
    wallet: {
      ...wallet,
      creatorWithdrawnCoins: nextWithdrawn,
      payouts: list.map((p) => (p.id === target.id ? updatedPayout : p)),
    },
    payout: updatedPayout,
  };
}

export function getTopSupporters(
  transactions: GiftTransaction[]
): Array<{ name: string; totalCoins: number; giftsCount: number }> {
  const map = new Map<string, { name: string; totalCoins: number; giftsCount: number }>();
  for (const tx of transactions) {
    const name = tx.senderName ?? 'داعم نبض';
    const existing = map.get(name);
    if (existing) {
      existing.totalCoins += tx.totalCoins;
      existing.giftsCount += 1;
    } else {
      map.set(name, { name, totalCoins: tx.totalCoins, giftsCount: 1 });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.totalCoins - a.totalCoins).slice(0, 5);
}

export function claimDailyViewerReward(
  wallet: WalletState,
  todayKey: string
): { wallet: WalletState; claimed: boolean; amount: number } {
  if (wallet.lastDailyClaimDate === todayKey) {
    return { wallet, claimed: false, amount: 0 };
  }
  const reward = 100;
  return {
    wallet: {
      ...wallet,
      viewerCoins: wallet.viewerCoins + reward,
      lastDailyClaimDate: todayKey,
    },
    claimed: true,
    amount: reward,
  };
}

export function topUpViewerCoins(wallet: WalletState, amount: number): WalletState {
  const safe = Math.max(0, Math.floor(amount));
  return {
    ...wallet,
    viewerCoins: wallet.viewerCoins + safe,
  };
}

export function recordPendingTopUpOrder(
  wallet: WalletState,
  input: {
    ownerUid?: string;
    method: TopUpOrderRecord['method'];
    amountCoins: number;
    amountEgp: number;
    maskedTarget: string;
    receiptRef?: string;
    referenceCode: string;
  }
): { wallet: WalletState; order: TopUpOrderRecord } {
  const existing = wallet.topUpOrders ?? [];
  const duplicate = existing.find((o) => o.referenceCode === input.referenceCode);
  if (duplicate) {
    return { wallet, order: duplicate };
  }
  const order: TopUpOrderRecord = {
    id: input.referenceCode,
    ownerUid: input.ownerUid,
    method: input.method,
    amountCoins: Math.max(0, Math.floor(input.amountCoins)),
    amountEgp: Number(input.amountEgp),
    maskedTarget: input.maskedTarget,
    receiptRef: input.receiptRef,
    referenceCode: input.referenceCode,
    status: 'pending_review',
    createdAtLabel: 'الآن',
  };
  return {
    wallet: {
      ...wallet,
      topUpOrders: [order, ...existing].slice(0, 30),
    },
    order,
  };
}

export function reviewTopUpOrder(
  wallet: WalletState,
  orderIdOrRef: string,
  decision: 'approved' | 'rejected'
): { wallet: WalletState; order: TopUpOrderRecord | null; error?: string } {
  const list = wallet.topUpOrders ?? [];
  const target = list.find(
    (o) => o.id === orderIdOrRef || o.referenceCode === orderIdOrRef
  );
  if (!target) {
    return { wallet, order: null, error: 'طلب الشحن غير موجود.' };
  }
  if (target.status !== 'pending_review') {
    return { wallet, order: null, error: 'تمت مراجعة هذا الطلب مسبقاً.' };
  }
  const updatedOrder: TopUpOrderRecord = {
    ...target,
    status: decision,
  };
  const nextOrders = list.map((o) =>
    o.id === target.id ? updatedOrder : o
  );
  return {
    wallet: {
      ...wallet,
      viewerCoins:
        decision === 'approved'
          ? wallet.viewerCoins + target.amountCoins
          : wallet.viewerCoins,
      topUpOrders: nextOrders,
    },
    order: updatedOrder,
  };
}

export interface SendLiveGiftOptions {
  senderId?: string;
  isFreeSupport?: boolean;
}

export function sendLiveGiftToRoom(
  rooms: LiveRoom[],
  roomId: string,
  side: 'host' | 'opponent',
  gift: GiftItem,
  senderName: string,
  options?: SendLiveGiftOptions
): LiveRoom[] {
  const senderKey =
    options?.senderId?.trim() ||
    `sup_${senderName.trim().toLowerCase().replace(/\s+/g, '_')}`;
  const isFree = Boolean(options?.isFreeSupport);

  return rooms.map((room) => {
    if (room.id !== roomId) return room;
    const prevSupporters = room.supporters ?? {};
    const existing = prevSupporters[senderKey];
    const nextSupporters: Record<string, LiveSupporterEntry> = {
      ...prevSupporters,
      [senderKey]: {
        userId: senderKey,
        name: senderName,
        totalCoins: (existing?.totalCoins ?? 0) + gift.coins,
        giftCount: (existing?.giftCount ?? 0) + 1,
      },
    };
    const eventText = isFree
      ? `أرسل ${gift.name} (${gift.coins.toLocaleString('en-US')} نقطة دعم مجانية)`
      : `أرسل ${gift.name} (${gift.coins.toLocaleString('en-US')} عملة · 70% للمذيع من الصافي)`;

    return {
      ...room,
      hostScore: side === 'host' ? room.hostScore + gift.coins : room.hostScore,
      opponentScore:
        side === 'opponent' ? room.opponentScore + gift.coins : room.opponentScore,
      supporters: nextSupporters,
      chatMessages: [
        ...room.chatMessages,
        {
          id: `lmsg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderName,
          text: eventText,
          isGiftEvent: true,
        },
      ].slice(-40),
    };
  });
}

export function computeTopSupporters(
  room: Pick<LiveRoom, 'supporters' | 'chatMessages'>,
  limitCount = 3
): LiveSupporterEntry[] {
  const merged = new Map<string, LiveSupporterEntry>();

  // First read explicit supporter aggregates
  for (const entry of Object.values(room.supporters ?? {})) {
    merged.set(entry.userId, { ...entry });
  }

  // Fallback seed parsing from gift event chat lines only when supporters map has no entries
  if (merged.size === 0) {
    for (const msg of room.chatMessages) {
      if (!msg.isGiftEvent) continue;
      const match = msg.text.match(/\((\d[\d,]*)/);
      const amount = match ? Number(match[1].replace(/,/g, '')) : 0;
      if (!Number.isFinite(amount) || amount <= 0) continue;
      const key = `sup_${msg.senderName.trim().toLowerCase().replace(/\s+/g, '_')}`;
      const existing = merged.get(key);
      merged.set(key, {
        userId: key,
        name: msg.senderName,
        totalCoins: (existing?.totalCoins ?? 0) + amount,
        giftCount: (existing?.giftCount ?? 0) + 1,
      });
    }
  }

  return [...merged.values()]
    .filter((entry) => entry.totalCoins > 0)
    .sort((a, b) => b.totalCoins - a.totalCoins || b.giftCount - a.giftCount)
    .slice(0, Math.max(1, limitCount));
}

export interface PkBattleSummary {
  winner: 'host' | 'opponent' | 'tie';
  winnerName: string;
  hostScore: number;
  opponentScore: number;
  topSupporter: LiveSupporterEntry | null;
}

export function summarizePkBattle(
  room: Pick<LiveRoom, 'hostScore' | 'opponentScore' | 'supporters' | 'chatMessages'>,
  hostName: string,
  opponentName: string
): PkBattleSummary {
  const winner: 'host' | 'opponent' | 'tie' =
    room.hostScore > room.opponentScore
      ? 'host'
      : room.opponentScore > room.hostScore
      ? 'opponent'
      : 'tie';
  const topList = computeTopSupporters(room, 1);
  return {
    winner,
    winnerName: winner === 'host' ? hostName : winner === 'opponent' ? opponentName : '',
    hostScore: room.hostScore,
    opponentScore: room.opponentScore,
    topSupporter: topList[0] ?? null,
  };
}

export function addLiveChatMessage(
  rooms: LiveRoom[],
  roomId: string,
  senderName: string,
  rawText: string
): { rooms: LiveRoom[]; error?: string } {
  const text = rawText.trim();
  if (!text) return { rooms, error: 'اكتب رسالة أولاً.' };
  return {
    rooms: rooms.map((room) => {
      if (room.id !== roomId) return room;
      return {
        ...room,
        chatMessages: [
          ...room.chatMessages,
          {
            id: `lmsg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            senderName,
            text,
          },
        ].slice(-40),
      };
    }),
  };
}

export function sendDirectMessage(
  threads: DirectMessageThread[],
  threadId: string,
  senderId: string,
  rawText: string,
  sharedPostId?: string,
  storyHeadline?: string
): { threads: DirectMessageThread[]; error?: string } {
  const text = rawText.trim();
  if (!text && !sharedPostId) {
    return { threads, error: 'اكتب رسالة قبل الإرسال.' };
  }
  return {
    threads: threads.map((t) => {
      if (t.id !== threadId) return t;
      return {
        ...t,
        unreadCount: 0,
        messages: [
          ...t.messages,
          {
            id: `dm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            senderId,
            text: text || 'شارك مقطعاً معك',
            sharedPostId,
            storyHeadline,
            timeLabel: 'الآن',
          },
        ],
      };
    }),
  };
}

export function sendOrCreateDmForCreator(
  threads: DirectMessageThread[],
  creatorId: string,
  senderId: string,
  rawText: string,
  options?: { sharedPostId?: string; storyHeadline?: string }
): { threads: DirectMessageThread[]; threadId: string; error?: string } {
  const text = rawText.trim();
  if (!text && !options?.sharedPostId) {
    return { threads, threadId: '', error: 'اكتب رسالة قبل الإرسال.' };
  }
  const existing = threads.find((t) => t.participantCreatorId === creatorId);
  if (existing) {
    const res = sendDirectMessage(
      threads,
      existing.id,
      senderId,
      text,
      options?.sharedPostId,
      options?.storyHeadline
    );
    return { threads: res.threads, threadId: existing.id, error: res.error };
  }
  const newThreadId = `dm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const newThread: DirectMessageThread = {
    id: newThreadId,
    participantCreatorId: creatorId,
    unreadCount: 0,
    messages: [
      {
        id: `m_${Date.now()}`,
        senderId,
        text: text || 'شارك مقطعاً معك',
        sharedPostId: options?.sharedPostId,
        storyHeadline: options?.storyHeadline,
        timeLabel: 'الآن',
      },
    ],
  };
  return {
    threads: [newThread, ...threads],
    threadId: newThreadId,
  };
}

export function voteInClubPoll(
  clubPosts: ClubPost[],
  postId: string,
  optionId: string
): ClubPost[] {
  return clubPosts.map((cp) => {
    if (cp.id !== postId || !cp.poll) return cp;
    if (cp.poll.votedOptionId === optionId) return cp;
    const prevVote = cp.poll.votedOptionId;
    return {
      ...cp,
      poll: {
        ...cp.poll,
        votedOptionId: optionId,
        options: cp.poll.options.map((opt) => {
          if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
          if (prevVote && opt.id === prevVote) {
            return { ...opt, votes: Math.max(0, opt.votes - 1) };
          }
          return opt;
        }),
      },
    };
  });
}

export function createClubPostItem(
  rawText: string,
  pollQuestion: string,
  pollOptionsRaw: string[],
  currentUser: UserProfile
): { clubPost: ClubPost | null; error?: string } {
  const text = rawText.trim();
  if (text.length < 3) {
    return { clubPost: null, error: 'اكتب منشوراً لا يقل عن 3 أحرف.' };
  }

  const cleanOpts = pollOptionsRaw.map((o) => o.trim()).filter((o) => o.length > 0);
  let poll: ClubPost['poll'];
  if (pollQuestion.trim().length > 0) {
    if (cleanOpts.length < 2) {
      return {
        clubPost: null,
        error: 'يتطلب استطلاع الرأي خيارين على الأقل.',
      };
    }
    poll = {
      question: pollQuestion.trim(),
      votedOptionId: null,
      options: cleanOpts.slice(0, 4).map((label, idx) => ({
        id: `opt_${Date.now()}_${idx}`,
        label,
        votes: 0,
      })),
    };
  }

  return {
    clubPost: {
      id: `club_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      creatorId: currentUser.id,
      text,
      createdAtLabel: 'الآن',
      likesCount: 0,
      isLiked: false,
      poll,
    },
  };
}

export function createCollectionFolder(
  collections: BookmarkCollection[],
  rawName: string
): { collections: BookmarkCollection[]; error?: string } {
  const name = rawName.trim();
  if (name.length < 2) {
    return { collections, error: 'اسم المجلد يجب أن يكون حرفين على الأقل.' };
  }
  if (collections.some((c) => c.name === name)) {
    return { collections, error: 'يوجد مجلد بهذا الاسم بالفعل.' };
  }
  return {
    collections: [
      ...collections,
      {
        id: `col_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name,
        postIds: [],
      },
    ],
  };
}

export function togglePostInCollection(
  collections: BookmarkCollection[],
  collectionId: string,
  postId: string
): BookmarkCollection[] {
  return collections.map((col) => {
    if (col.id !== collectionId) return col;
    const exists = col.postIds.includes(postId);
    return {
      ...col,
      postIds: exists
        ? col.postIds.filter((id) => id !== postId)
        : [postId, ...col.postIds],
    };
  });
}

export function updateProfileData(
  current: UserProfile,
  updates: { name: string; handle: string; bio: string; supportsGazaInitiative?: boolean }
): { profile: UserProfile; error?: string } {
  const name = updates.name.trim();
  const rawHandle = updates.handle.trim().replace(/^@+/, '');
  const bio = updates.bio.trim();

  if (name.length < 2 || name.length > 40) {
    return { profile: current, error: 'الاسم يجب أن يكون بين 2 و 40 حرفاً.' };
  }
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(rawHandle)) {
    return {
      profile: current,
      error: 'المعرف يجب أن يتكون من 3 إلى 24 حرفاً أو رقماً باللغة الإنجليزية.',
    };
  }
  if (bio.length > 160) {
    return { profile: current, error: 'النبذة يجب ألا تتجاوز 160 حرفاً.' };
  }

  return {
    profile: {
      ...current,
      name,
      handle: rawHandle,
      bio,
      avatarMonogram: name.slice(0, 1),
      supportsGazaInitiative:
        typeof updates.supportsGazaInitiative === 'boolean'
          ? updates.supportsGazaInitiative
          : current.supportsGazaInitiative,
    },
  };
}

export function markStoryViewed(stories: StoryItem[], storyId: string): StoryItem[] {
  return stories.map((story) => (story.id === storyId ? { ...story, isViewed: true } : story));
}

export function createStoryItem(
  stories: StoryItem[],
  currentUser: UserProfile,
  input: { headline: string; caption: string; kineticTheme?: KineticTheme; mediaUrl?: string }
): { stories: StoryItem[]; story: StoryItem | null; error?: string } {
  const headline = input.headline.trim();
  const caption = input.caption.trim();
  if (headline.length < 2) {
    return { stories, story: null, error: 'أضف عنواناً قصيراً للقصة.' };
  }
  const story: StoryItem = {
    id: `story_${Date.now()}`,
    creatorId: currentUser.id,
    headline,
    caption: caption || headline,
    mediaUrl: input.mediaUrl,
    kineticTheme: input.kineticTheme ?? 'aurora',
    timeAgo: 'الآن',
    isViewed: false,
  };
  return { stories: [story, ...stories], story };
}

export function markAllNotificationsRead(notifications: NotificationItem[]): NotificationItem[] {
  return notifications.map((n) => (n.isRead ? n : { ...n, isRead: true }));
}

export function loadPersistedState(fallback: PersistedSocialState): PersistedSocialState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedSocialState>;
    if (
      !parsed ||
      !Array.isArray(parsed.posts) ||
      !Array.isArray(parsed.creators) ||
      !parsed.currentUser
    ) {
      return fallback;
    }
    const fallbackCreatorMap = new Map(fallback.creators.map((c) => [c.id, c]));
    const hydratedCreators = parsed.creators.map((c) => {
      const seed = fallbackCreatorMap.get(c.id);
      return seed && !c.avatarUrl && seed.avatarUrl
        ? { ...c, avatarUrl: seed.avatarUrl }
        : c;
    });
    const fallbackRoomMap = new Map(fallback.liveRooms.map((r) => [r.id, r]));
    const hydratedRooms = (Array.isArray(parsed.liveRooms) ? parsed.liveRooms : fallback.liveRooms).map(
      (r) => {
        const seed = fallbackRoomMap.get(r.id);
        if (!seed) return r;
        return {
          ...r,
          mode: r.mode ?? seed.mode ?? 'camera',
          mediaUrl: r.mediaUrl ?? seed.mediaUrl,
          opponentMediaUrl: r.opponentMediaUrl ?? seed.opponentMediaUrl,
          audioTopic: r.audioTopic ?? seed.audioTopic,
          audioSeats: r.audioSeats ?? seed.audioSeats,
          gameTitle: r.gameTitle ?? seed.gameTitle,
          resolutionLabel: r.resolutionLabel ?? seed.resolutionLabel,
        };
      }
    );
    const existingRoomIds = new Set(hydratedRooms.map((r) => r.id));
    for (const seedRoom of fallback.liveRooms) {
      if (!existingRoomIds.has(seedRoom.id)) {
        hydratedRooms.push(seedRoom);
      }
    }
    return {
      posts: parsed.posts,
      creators: hydratedCreators,
      stories: Array.isArray(parsed.stories) ? parsed.stories : fallback.stories,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : fallback.notifications,
      currentUser: parsed.currentUser,
      wallet: {
        ...fallback.wallet,
        ...(parsed.wallet ?? {}),
        payouts: parsed.wallet?.payouts ?? fallback.wallet.payouts ?? [],
        topUpOrders: parsed.wallet?.topUpOrders ?? fallback.wallet.topUpOrders ?? [],
        creatorWithdrawnCoins:
          parsed.wallet?.creatorWithdrawnCoins ?? fallback.wallet.creatorWithdrawnCoins ?? 0,
      },
      liveRooms: hydratedRooms,
      dmThreads: Array.isArray(parsed.dmThreads) ? parsed.dmThreads : fallback.dmThreads,
      clubPosts: Array.isArray(parsed.clubPosts) ? parsed.clubPosts : fallback.clubPosts,
      collections: Array.isArray(parsed.collections)
        ? parsed.collections
        : fallback.collections,
      algorithmPrefs: parsed.algorithmPrefs ?? fallback.algorithmPrefs,
    };
  } catch {
    return fallback;
  }
}

export function savePersistedState(state: PersistedSocialState): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    const cleanPosts = state.posts.map((p) => {
      if (p.mediaUrl && p.mediaUrl.startsWith('blob:')) {
        return {
          ...p,
          mediaType: 'kinetic' as const,
          mediaUrl: undefined,
          kineticTheme: p.kineticTheme ?? ('prism' as const),
        };
      }
      return p;
    });
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state,
        posts: cleanPosts,
      })
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export interface CreateLiveRoomInput {
  mode: LiveMode;
  title: string;
  pkOpponentId?: string;
  gameTitle?: string;
  resolutionLabel?: string;
  audioTopic?: string;
}

export function createLiveRoomItem(
  input: CreateLiveRoomInput,
  currentUser: UserProfile,
  creators: Creator[],
  roomId?: string
): LiveRoom {
  const mode: LiveMode = input.mode;
  const fallbackTitle =
    mode === 'audio'
      ? `مساحة صوتية مع ${currentUser.name}`
      : mode === 'gaming'
      ? `بث ألعاب مباشر — ${currentUser.name}`
      : `بث ${currentUser.name} المباشر`;
  const title = input.title.trim() || fallbackTitle;
  const opponent =
    mode !== 'audio' && input.pkOpponentId
      ? creators.find((c) => c.id === input.pkOpponentId)
      : undefined;

  const audioSeats: AudioSeat[] | undefined =
    mode === 'audio'
      ? [
          {
            id: 'seat_1',
            label: 'المضيف',
            userId: currentUser.id,
            name: currentUser.name,
            avatarMonogram: currentUser.avatarMonogram,
            avatarUrl: currentUser.avatarUrl,
            avatarAccent: currentUser.avatarAccent,
            isHost: true,
            isMuted: false,
            isSpeaking: true,
          },
          { id: 'seat_2', label: 'مقعد متاح' },
          { id: 'seat_3', label: 'مقعد متاح' },
          { id: 'seat_4', label: 'مقعد متاح' },
          { id: 'seat_5', label: 'مقعد متاح' },
          { id: 'seat_6', label: 'مقعد متاح' },
        ]
      : undefined;

  const defaultMediaUrl =
    mode === 'audio'
      ? '/src/assets/images/live_audio_backdrop_1797615793178.jpg'
      : mode === 'gaming'
      ? '/src/assets/images/live_gaming_backdrop_1797615792550.jpg'
      : undefined;

  return {
    id: roomId ?? `live_user_${Date.now()}`,
    title,
    category: mode === 'audio' ? 'موسيقى' : mode === 'gaming' ? 'سيارات' : 'تقنية',
    mode,
    hostId: currentUser.id,
    opponentId: opponent?.id,
    isPkBattle: Boolean(opponent),
    hostScore: 0,
    opponentScore: 0,
    pkSecondsRemaining: opponent ? 180 : 0,
    viewerCount: 18,
    kineticTheme: mode === 'gaming' ? 'noir' : mode === 'audio' ? 'aurora' : 'pulse',
    mediaUrl: defaultMediaUrl,
    opponentMediaUrl: opponent?.avatarUrl,
    gameTitle:
      mode === 'gaming'
        ? input.gameTitle?.trim() || 'لعبة مباشرة · Live Play'
        : undefined,
    resolutionLabel:
      input.resolutionLabel?.trim() ||
      (mode === 'gaming' ? '1080p · 60fps' : mode === 'camera' ? '1080p · HD' : 'صوت نقي HQ'),
    audioTopic:
      mode === 'audio'
        ? input.audioTopic?.trim() || title
        : undefined,
    audioSeats,
    chatMessages: [
      {
        id: `lm_start_${Date.now()}`,
        senderName: 'نبض',
        text:
          mode === 'audio'
            ? 'بدأت الغرفة الصوتية الآن — يمكن للمشاهدين الصعود لأي مقعد متاح.'
            : mode === 'gaming'
            ? 'بدأ بث الألعاب المباشر الآن — جميع الهدايا تصل بنسبة 70% صافي للمذيع بعد الرسوم.'
            : opponent
            ? `بدأ تحدي PK مع ${opponent.name} — 70% صافي من الهدايا للمذيعين بعد الرسوم.`
            : 'بدأ البث المباشر الآن — جميع الهدايا تصل بنسبة 70% صافي للمذيع بعد الرسوم.',
        isGiftEvent: true,
      },
    ],
  };
}

export function toggleJoinAudioSeat(
  rooms: LiveRoom[],
  roomId: string,
  seatId: string,
  user: UserProfile
): LiveRoom[] {
  return rooms.map((room) => {
    if (room.id !== roomId || !room.audioSeats) return room;
    const target = room.audioSeats.find((s) => s.id === seatId);
    if (!target || target.isHost) return room;

    const alreadyHere = target.userId === user.id;
    const occupiedByOther = Boolean(target.userId && target.userId !== user.id);
    if (occupiedByOther) return room;

    const nextSeats = room.audioSeats.map((s) => {
      if (s.id === seatId) {
        if (alreadyHere) {
          return { id: s.id, label: 'مقعد متاح' };
        }
        return {
          id: s.id,
          label: 'متحدث',
          userId: user.id,
          name: user.name,
          avatarMonogram: user.avatarMonogram,
          avatarUrl: user.avatarUrl,
          avatarAccent: user.avatarAccent,
          isMuted: false,
          isSpeaking: true,
        };
      }
      if (!alreadyHere && s.userId === user.id && !s.isHost) {
        return { id: s.id, label: 'مقعد متاح' };
      }
      return s;
    });

    return {
      ...room,
      audioSeats: nextSeats,
      chatMessages: [
        ...room.chatMessages,
        {
          id: `lseat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderName: user.name,
          text: alreadyHere ? 'نزل من المقعد الصوتي.' : 'صعد إلى المقعد الصوتي للمشاركة.',
        },
      ].slice(-40),
    };
  });
}

export function toggleAudioSeatMute(
  rooms: LiveRoom[],
  roomId: string,
  seatId: string,
  userId: string
): LiveRoom[] {
  return rooms.map((room) => {
    if (room.id !== roomId || !room.audioSeats) return room;
    return {
      ...room,
      audioSeats: room.audioSeats.map((s) => {
        if (s.id !== seatId || s.userId !== userId) return s;
        const nextMuted = !s.isMuted;
        return {
          ...s,
          isMuted: nextMuted,
          isSpeaking: !nextMuted,
        };
      }),
    };
  });
}

export interface StudioMetrics {
  postsCount: number;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalGiftsCoins: number;
  engagementRatePct: number;
  availableEarningsCoins: number;
  availableEarningsEgp: number;
}

export function computeStudioMetrics(
  posts: ReelPost[],
  currentUserId: string,
  wallet: WalletState
): StudioMetrics {
  const ownPosts = posts.filter((p) => p.creatorId === currentUserId);
  const totalViews = ownPosts.reduce((acc, p) => acc + p.viewsCount, 0);
  const totalLikes = ownPosts.reduce((acc, p) => acc + p.likesCount, 0);
  const totalComments = ownPosts.reduce((acc, p) => acc + p.commentsCount, 0);
  const totalShares = ownPosts.reduce((acc, p) => acc + p.sharesCount, 0);
  const totalGiftsCoins = ownPosts.reduce((acc, p) => acc + p.giftsReceivedCoins, 0);
  const engagementRatePct =
    totalViews > 0
      ? Math.round(((totalLikes + totalComments + totalShares) / totalViews) * 1000) / 10
      : 0;
  const withdrawn = wallet.creatorWithdrawnCoins ?? 0;
  const availableEarningsCoins = Math.max(0, wallet.creatorEarningsCoins - withdrawn);
  return {
    postsCount: ownPosts.length,
    totalViews,
    totalLikes,
    totalComments,
    totalShares,
    totalGiftsCoins,
    engagementRatePct,
    availableEarningsCoins,
    availableEarningsEgp: Math.round(availableEarningsCoins * 0.5),
  };
}
