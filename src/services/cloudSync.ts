import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { deleteUser, onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  db,
  getCurrentIdToken,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutNabd,
} from '../firebase';
import {
  createLocalToolsRepository,
  type AdminPaymentOrderSummary,
  type AuthSessionUser,
  type DataRepository,
} from './dataService';
import type {
  ArLensId,
  AudioSeat,
  ClubPost,
  CommentItem,
  DirectMessage,
  DirectMessageThread,
  LiveChatMessage,
  LiveMode,
  LiveRoom,
  NotificationItem,
  PaymentOrderRecord,
  PayoutAuditEntry,
  ReelPost,
  StoryItem,
  UserProfile,
  WalletState,
} from '../types/social';
import type { ReliefOrgItem } from '../types/platform';
import type { SafetyReport, UserModerationRecord } from '../types/safety';

function isTransientFirestoreError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  return code === 'unavailable';
}

function safeHandleFromUser(user: AuthSessionUser): string {
  const base = (user.email?.split('@')[0] || user.displayName || 'nabd_user')
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .slice(0, 18);
  const clean = base.length >= 3 ? base : `nabd_${user.uid.slice(0, 6)}`;
  return clean;
}

export async function ensureUserCloudProfileAndWallet(
  user: AuthSessionUser,
  fallbackProfile: UserProfile,
  fallbackWallet: WalletState
): Promise<{ profile: UserProfile; wallet: WalletState }> {
  const userRef = doc(db, 'users', user.uid);
  let profile: UserProfile = {
    ...fallbackProfile,
    id: user.uid,
    name: user.displayName?.slice(0, 60) || fallbackProfile.name,
    handle: safeHandleFromUser(user),
    avatarUrl: user.photoURL || fallbackProfile.avatarUrl,
    avatarMonogram: (user.displayName || fallbackProfile.name).slice(0, 1),
  };

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const d = snap.data();
      profile = {
        id: user.uid,
        name: String(d.name ?? profile.name),
        handle: String(d.handle ?? profile.handle),
        avatarUrl: typeof d.avatarUrl === 'string' ? d.avatarUrl : profile.avatarUrl,
        avatarMonogram: String(d.avatarMonogram ?? profile.avatarMonogram),
        avatarAccent: String(d.avatarAccent ?? profile.avatarAccent),
        bio: String(d.bio ?? profile.bio),
        isVerified: Boolean(d.isVerified),
        followersCount: Number(d.followersCount ?? 0),
        followingCount: Number(d.followingCount ?? 0),
      };
    } else {
      await setDoc(userRef, {
        uid: user.uid,
        name: profile.name.slice(0, 60),
        handle: profile.handle,
        ...(profile.avatarUrl ? { avatarUrl: profile.avatarUrl.slice(0, 512) } : {}),
        avatarMonogram: profile.avatarMonogram.slice(0, 4),
        avatarAccent: profile.avatarAccent.slice(0, 32),
        bio: profile.bio.slice(0, 200),
        isVerified: false,
        followersCount: 0,
        followingCount: 0,
        totalLikesCount: 0,
        visibility: 'public',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }

  const walletRef = doc(db, 'users', user.uid, 'private', 'wallet');
  let wallet: WalletState = fallbackWallet;
  try {
    const wSnap = await getDoc(walletRef);
    if (wSnap.exists()) {
      const wd = wSnap.data();
      wallet = {
        viewerCoins: Number(wd.viewerCoins ?? fallbackWallet.viewerCoins),
        creatorEarningsCoins: Number(wd.creatorEarningsCoins ?? 0),
        creatorWithdrawnCoins: Number(wd.creatorWithdrawnCoins ?? 0),
        platformFeesCoins: Number(wd.platformFeesCoins ?? 0),
        lastDailyClaimDate:
          typeof wd.lastDailyClaimDate === 'string' ? wd.lastDailyClaimDate : null,
        transactions: Array.isArray(wd.transactions) ? wd.transactions : [],
        payouts: Array.isArray(wd.payouts) ? wd.payouts : [],
        topUpOrders: Array.isArray(wd.topUpOrders) ? wd.topUpOrders : [],
      };
    } else {
      await setDoc(walletRef, {
        ownerUid: user.uid,
        viewerCoins: Math.max(0, Math.floor(fallbackWallet.viewerCoins)),
        creatorEarningsCoins: Math.max(0, Math.floor(fallbackWallet.creatorEarningsCoins)),
        creatorWithdrawnCoins: Math.max(0, Math.floor(fallbackWallet.creatorWithdrawnCoins ?? 0)),
        platformFeesCoins: Math.max(0, Math.floor(fallbackWallet.platformFeesCoins)),
        lastDailyClaimDate: fallbackWallet.lastDailyClaimDate ?? null,
        transactions: (fallbackWallet.transactions ?? []).slice(0, 30),
        payouts: (fallbackWallet.payouts ?? []).slice(0, 20),
        topUpOrders: (fallbackWallet.topUpOrders ?? []).slice(0, 20),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/wallet`);
  }

  return { profile, wallet };
}

export async function syncWalletToCloud(uid: string, wallet: WalletState): Promise<void> {
  const walletRef = doc(db, 'users', uid, 'private', 'wallet');
  try {
    await updateDoc(walletRef, {
      viewerCoins: Math.max(0, Math.floor(wallet.viewerCoins)),
      creatorEarningsCoins: Math.max(0, Math.floor(wallet.creatorEarningsCoins)),
      creatorWithdrawnCoins: Math.max(0, Math.floor(wallet.creatorWithdrawnCoins ?? 0)),
      platformFeesCoins: Math.max(0, Math.floor(wallet.platformFeesCoins)),
      lastDailyClaimDate: wallet.lastDailyClaimDate ?? null,
      transactions: wallet.transactions.slice(0, 30),
      payouts: (wallet.payouts ?? []).slice(0, 20),
      topUpOrders: (wallet.topUpOrders ?? []).slice(0, 20),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/private/wallet`);
  }
}

export async function updateCloudProfile(
  uid: string,
  updates: { name: string; handle: string; bio: string }
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, {
      name: updates.name.slice(0, 60),
      handle: updates.handle.slice(0, 32),
      bio: updates.bio.slice(0, 200),
      avatarMonogram: updates.name.slice(0, 1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function publishPostToCloud(
  post: ReelPost,
  profile: UserProfile
): Promise<void> {
  const safeId = post.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const ref = doc(db, 'posts', safeId);
  try {
    await setDoc(ref, {
      creatorId: profile.id,
      creatorName: profile.name.slice(0, 60),
      creatorHandle: profile.handle.slice(0, 32),
      creatorMonogram: profile.avatarMonogram.slice(0, 4),
      creatorAccent: profile.avatarAccent.slice(0, 32),
      ...(profile.avatarUrl ? { creatorAvatarUrl: profile.avatarUrl.slice(0, 512) } : {}),
      creatorVerified: Boolean(profile.isVerified),
      caption: post.caption.slice(0, 280),
      subtitleText: (post.subtitleText ?? post.caption).slice(0, 280),
      category: post.category,
      hashtags: post.hashtags.slice(0, 8),
      soundTitle: post.soundTitle.slice(0, 120),
      soundMood: post.soundMood,
      mediaType: post.mediaType,
      ...(post.mediaUrl && !post.mediaUrl.startsWith('blob:')
        ? { mediaUrl: post.mediaUrl.slice(0, 512) }
        : {}),
      kineticTheme: post.kineticTheme ?? 'aurora',
      visualFilter: post.visualFilter ?? 'none',
      ...(typeof post.filterIntensity === 'number' && Number.isFinite(post.filterIntensity)
        ? { filterIntensity: Math.min(100, Math.max(0, Math.round(post.filterIntensity))) }
        : {}),
      ...(post.arLens ? { arLens: post.arLens } : {}),
      ...(typeof post.lensScale === 'number' && Number.isFinite(post.lensScale)
        ? { lensScale: Math.min(2.5, Math.max(0.5, Number(post.lensScale.toFixed(2)))) }
        : {}),
      ...(typeof post.lensOffsetY === 'number' && Number.isFinite(post.lensOffsetY)
        ? { lensOffsetY: Math.min(100, Math.max(-100, Math.round(post.lensOffsetY))) }
        : {}),
      ...(post.textOverlay ? { textOverlay: post.textOverlay } : {}),
      ...(post.pinnedCard ? { pinnedCard: post.pinnedCard } : {}),
      ...(post.duetFromPostId ? { duetFromPostId: post.duetFromPostId.slice(0, 128) } : {}),
      ...(post.duetCreatorHandle ? { duetCreatorHandle: post.duetCreatorHandle.slice(0, 32) } : {}),
      playbackSpeed: post.playbackSpeed ?? 1,
      durationSeconds: post.durationSeconds,
      likesCount: 0,
      commentsCount: 0,
      bookmarksCount: 0,
      sharesCount: 0,
      viewsCount: 1,
      giftsReceivedCoins: 0,
      visibility: 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `posts/${safeId}`);
  }
}

export async function deletePostFromCloud(postId: string): Promise<void> {
  const safeId = postId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  try {
    await deleteDoc(doc(db, 'posts', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `posts/${safeId}`);
  }
}

export async function syncFollowCountToCloud(
  followerUid: string,
  targetCreatorId: string,
  isNowFollowing: boolean
): Promise<void> {
  const delta = isNowFollowing ? 1 : -1;
  const safeTargetId = targetCreatorId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const safeFollowerId = followerUid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  if (!safeTargetId || !safeFollowerId || safeTargetId === safeFollowerId) return;

  // Persist owner follow edge document
  try {
    const edgeRef = doc(db, 'users', safeFollowerId, 'following', safeTargetId);
    if (isNowFollowing) {
      await setDoc(edgeRef, {
        followerUid: safeFollowerId,
        targetUid: safeTargetId,
        createdAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(edgeRef);
    }
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(
        err,
        isNowFollowing ? OperationType.CREATE : OperationType.DELETE,
        `users/${safeFollowerId}/following/${safeTargetId}`
      );
    }
  }

  // Update own followingCount
  try {
    const ownerRef = doc(db, 'users', safeFollowerId);
    const ownerSnap = await getDoc(ownerRef);
    if (ownerSnap.exists()) {
      await updateDoc(ownerRef, {
        followingCount: increment(delta),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${safeFollowerId}`);
    }
  }

  // Update target creator followersCount if document exists in Firestore
  try {
    const targetRef = doc(db, 'users', safeTargetId);
    const targetSnap = await getDoc(targetRef);
    if (targetSnap.exists()) {
      await updateDoc(targetRef, {
        followersCount: increment(delta),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${safeTargetId}`);
    }
  }
}

export async function publishStoryToCloud(
  story: StoryItem,
  profile: UserProfile
): Promise<void> {
  const safeId = story.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  try {
    await setDoc(doc(db, 'stories', safeId), {
      creatorId: profile.id,
      creatorName: profile.name.slice(0, 60),
      creatorMonogram: profile.avatarMonogram.slice(0, 4),
      creatorAccent: profile.avatarAccent.slice(0, 32),
      ...(profile.avatarUrl ? { creatorAvatarUrl: profile.avatarUrl.slice(0, 512) } : {}),
      headline: story.headline.slice(0, 80),
      caption: story.caption.slice(0, 240),
      ...(story.mediaUrl && !story.mediaUrl.startsWith('blob:')
        ? { mediaUrl: story.mediaUrl.slice(0, 512) }
        : {}),
      kineticTheme: story.kineticTheme ?? 'aurora',
      visibility: 'public',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `stories/${safeId}`);
  }
}

export async function publishClubPostToCloud(
  clubPost: ClubPost,
  profile: UserProfile
): Promise<void> {
  const safeId = clubPost.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  try {
    await setDoc(doc(db, 'clubPosts', safeId), {
      creatorId: profile.id,
      creatorName: profile.name.slice(0, 60),
      creatorHandle: profile.handle.slice(0, 32),
      creatorMonogram: profile.avatarMonogram.slice(0, 4),
      creatorAccent: profile.avatarAccent.slice(0, 32),
      ...(profile.avatarUrl ? { creatorAvatarUrl: profile.avatarUrl.slice(0, 512) } : {}),
      creatorVerified: Boolean(profile.isVerified),
      text: clubPost.text.slice(0, 400),
      likesCount: 0,
      ...(clubPost.poll ? { poll: clubPost.poll } : {}),
      visibility: 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `clubPosts/${safeId}`);
  }
}

export async function publishLiveRoomToCloud(
  room: LiveRoom,
  profile: UserProfile,
  opponentName?: string
): Promise<void> {
  const safeId = room.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  try {
    await setDoc(doc(db, 'liveRooms', safeId), {
      title: room.title.slice(0, 120),
      category: room.category,
      hostId: profile.id,
      hostName: profile.name.slice(0, 60),
      ...(profile.avatarUrl ? { hostAvatarUrl: profile.avatarUrl.slice(0, 512) } : {}),
      ...(room.opponentId ? { opponentId: room.opponentId.slice(0, 128) } : {}),
      ...(opponentName ? { opponentName: opponentName.slice(0, 60) } : {}),
      ...(room.opponentMediaUrl ? { opponentMediaUrl: room.opponentMediaUrl.slice(0, 512) } : {}),
      isPkBattle: room.isPkBattle,
      hostScore: 0,
      opponentScore: 0,
      pkSecondsRemaining: room.pkSecondsRemaining,
      viewerCount: room.viewerCount,
      kineticTheme: room.kineticTheme,
      ...(room.mode ? { mode: room.mode } : {}),
      ...(room.gameTitle ? { gameTitle: room.gameTitle.slice(0, 80) } : {}),
      ...(room.resolutionLabel ? { resolutionLabel: room.resolutionLabel.slice(0, 40) } : {}),
      ...(room.audioTopic ? { audioTopic: room.audioTopic.slice(0, 120) } : {}),
      ...(Array.isArray(room.audioSeats) && room.audioSeats.length > 0
        ? {
            audioSeats: room.audioSeats.slice(0, 6).map((seat) => ({
              id: String(seat.id).slice(0, 32),
              label: String(seat.label).slice(0, 40),
              ...(seat.userId ? { userId: String(seat.userId).slice(0, 128) } : {}),
              ...(seat.name ? { name: String(seat.name).slice(0, 60) } : {}),
              ...(seat.avatarMonogram
                ? { avatarMonogram: String(seat.avatarMonogram).slice(0, 4) }
                : {}),
              ...(seat.avatarUrl ? { avatarUrl: String(seat.avatarUrl).slice(0, 512) } : {}),
              ...(seat.avatarAccent ? { avatarAccent: String(seat.avatarAccent).slice(0, 32) } : {}),
              ...(typeof seat.isHost === 'boolean' ? { isHost: seat.isHost } : {}),
              ...(typeof seat.isMuted === 'boolean' ? { isMuted: seat.isMuted } : {}),
              ...(typeof seat.isSpeaking === 'boolean' ? { isSpeaking: seat.isSpeaking } : {}),
            })),
          }
        : {}),
      ...(room.mediaUrl && !room.mediaUrl.startsWith('blob:')
        ? { mediaUrl: room.mediaUrl.slice(0, 512) }
        : {}),
      visibility: 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `liveRooms/${safeId}`);
  }
}

export async function recordPaymentOrderToCloud(
  order: PaymentOrderRecord,
  uid: string
): Promise<void> {
  const safeId = order.referenceCode.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  try {
    await setDoc(doc(db, 'paymentOrders', safeId), {
      ownerUid: uid,
      kind: order.kind,
      method: order.method,
      amountCoins: Math.floor(order.amountCoins),
      amountEgp: Number(order.amountEgp),
      maskedTarget: order.maskedTarget.slice(0, 64),
      ...(order.receiptRef ? { receiptRef: order.receiptRef.slice(0, 64) } : {}),
      ...(order.idempotencyKey ? { idempotencyKey: order.idempotencyKey.slice(0, 80) } : {}),
      ...(Array.isArray(order.auditLog) ? { auditLog: order.auditLog.slice(-20) } : {}),
      referenceCode: order.referenceCode.slice(0, 64),
      status: order.status,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `paymentOrders/${safeId}`);
  }
}

export async function reviewPaymentOrderInCloud(
  referenceCode: string,
  decision: 'approved' | 'rejected',
  reviewerEmail: string
): Promise<void> {
  const safeId = referenceCode.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  try {
    await updateDoc(doc(db, 'paymentOrders', safeId), {
      status: decision,
      reviewedBy: reviewerEmail.slice(0, 128),
      reviewedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `paymentOrders/${safeId}`);
  }
}

export async function transitionPayoutOrderInCloud(
  referenceCode: string,
  nextStatus: 'approved' | 'paid' | 'rejected',
  reviewerEmail: string,
  auditLog?: PayoutAuditEntry[],
  disbursementRef?: string
): Promise<void> {
  const safeId = referenceCode.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  try {
    await updateDoc(doc(db, 'paymentOrders', safeId), {
      status: nextStatus,
      reviewedBy: reviewerEmail.slice(0, 128),
      reviewedAt: serverTimestamp(),
      ...(Array.isArray(auditLog) ? { auditLog: auditLog.slice(-20) } : {}),
      ...(disbursementRef ? { disbursementRef: disbursementRef.slice(0, 64) } : {}),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `paymentOrders/${safeId}`);
  }
}

export function subscribePublicPosts(
  onPosts: (cloudPosts: ReelPost[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'posts'),
    where('visibility', '==', 'public'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const sortedDocs = [...snap.docs].sort((a, b) => {
        const aMs = a.data().createdAt?.toMillis?.() ?? 0;
        const bMs = b.data().createdAt?.toMillis?.() ?? 0;
        return bMs - aMs;
      });
      const list: ReelPost[] = sortedDocs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          creatorId: String(data.creatorId ?? ''),
          caption: String(data.caption ?? ''),
          subtitleText: typeof data.subtitleText === 'string' ? data.subtitleText : undefined,
          category: (data.category as ReelPost['category']) ?? 'تقنية',
          hashtags: Array.isArray(data.hashtags) ? data.hashtags.map(String) : ['نبض'],
          soundTitle: String(data.soundTitle ?? 'صوت أصلي'),
          soundMood: (data.soundMood as ReelPost['soundMood']) ?? 'electronic',
          mediaType: (data.mediaType as ReelPost['mediaType']) ?? 'kinetic',
          mediaUrl: typeof data.mediaUrl === 'string' ? data.mediaUrl : undefined,
          kineticTheme: (data.kineticTheme as ReelPost['kineticTheme']) ?? 'aurora',
          visualFilter: (data.visualFilter as ReelPost['visualFilter']) ?? 'none',
          filterIntensity:
            typeof data.filterIntensity === 'number' ? data.filterIntensity : undefined,
          arLens: typeof data.arLens === 'string' ? (data.arLens as ArLensId) : undefined,
          lensScale: typeof data.lensScale === 'number' ? data.lensScale : undefined,
          lensOffsetY: typeof data.lensOffsetY === 'number' ? data.lensOffsetY : undefined,
          textOverlay: data.textOverlay,
          pinnedCard: data.pinnedCard,
          duetFromPostId: typeof data.duetFromPostId === 'string' ? data.duetFromPostId : undefined,
          duetCreatorHandle:
            typeof data.duetCreatorHandle === 'string' ? data.duetCreatorHandle : undefined,
          playbackSpeed: (data.playbackSpeed as 1 | 1.5 | 2) ?? 1,
          durationSeconds: Number(data.durationSeconds ?? 18),
          createdAtLabel: 'منشور سحابي',
          likesCount: Number(data.likesCount ?? 0),
          commentsCount: Number(data.commentsCount ?? 0),
          bookmarksCount: Number(data.bookmarksCount ?? 0),
          sharesCount: Number(data.sharesCount ?? 0),
          viewsCount: Number(data.viewsCount ?? 1),
          giftsReceivedCoins: Number(data.giftsReceivedCoins ?? 0),
          isLiked: false,
          isBookmarked: false,
          isReposted: false,
          comments: [],
        };
      });
      onPosts(list);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, 'posts');
    }
  );
}

export function subscribePublicStories(
  onStories: (cloudStories: StoryItem[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'stories'),
    where('visibility', '==', 'public'),
    limit(25)
  );
  return onSnapshot(
    q,
    (snap) => {
      const sorted = [...snap.docs].sort((a, b) => {
        const aMs = a.data().createdAt?.toMillis?.() ?? 0;
        const bMs = b.data().createdAt?.toMillis?.() ?? 0;
        return bMs - aMs;
      });
      onStories(
        sorted.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            creatorId: String(data.creatorId ?? ''),
            headline: String(data.headline ?? ''),
            caption: String(data.caption ?? ''),
            mediaUrl: typeof data.mediaUrl === 'string' ? data.mediaUrl : undefined,
            kineticTheme: (data.kineticTheme as StoryItem['kineticTheme']) ?? 'aurora',
            timeAgo: 'الآن',
            isViewed: false,
          };
        })
      );
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, 'stories');
    }
  );
}

export function subscribePublicLiveRooms(
  onRooms: (cloudRooms: LiveRoom[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'liveRooms'),
    where('visibility', '==', 'public'),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      const sorted = [...snap.docs].sort((a, b) => {
        const aMs = a.data().createdAt?.toMillis?.() ?? 0;
        const bMs = b.data().createdAt?.toMillis?.() ?? 0;
        return bMs - aMs;
      });
      onRooms(
        sorted.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title ?? ''),
            category: (data.category as LiveRoom['category']) ?? 'تقنية',
            mode:
              data.mode === 'audio' || data.mode === 'gaming' || data.mode === 'camera'
                ? (data.mode as LiveMode)
                : 'camera',
            hostId: String(data.hostId ?? ''),
            opponentId: typeof data.opponentId === 'string' ? data.opponentId : undefined,
            isPkBattle: Boolean(data.isPkBattle),
            hostScore: Number(data.hostScore ?? 0),
            opponentScore: Number(data.opponentScore ?? 0),
            pkSecondsRemaining: Number(data.pkSecondsRemaining ?? 0),
            viewerCount: Number(data.viewerCount ?? 1),
            kineticTheme: (data.kineticTheme as LiveRoom['kineticTheme']) ?? 'aurora',
            gameTitle: typeof data.gameTitle === 'string' ? data.gameTitle : undefined,
            resolutionLabel:
              typeof data.resolutionLabel === 'string' ? data.resolutionLabel : undefined,
            audioTopic: typeof data.audioTopic === 'string' ? data.audioTopic : undefined,
            audioSeats: Array.isArray(data.audioSeats)
              ? (data.audioSeats.slice(0, 6) as AudioSeat[])
              : undefined,
            mediaUrl: typeof data.mediaUrl === 'string' ? data.mediaUrl : undefined,
            opponentMediaUrl:
              typeof data.opponentMediaUrl === 'string' ? data.opponentMediaUrl : undefined,
            chatMessages: [],
          };
        })
      );
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, 'liveRooms');
    }
  );
}

export async function syncLiveSupporterToCloud(
  roomId: string,
  supporter: { uid: string; name: string; addedCoins: number }
): Promise<void> {
  const safeRoomId = roomId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const safeUid = supporter.uid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const coins = Math.floor(supporter.addedCoins);
  if (!safeRoomId || !safeUid || !Number.isFinite(coins) || coins <= 0 || coins > 100000) {
    return;
  }

  try {
    const roomSnap = await getDoc(doc(db, 'liveRooms', safeRoomId));
    if (!roomSnap.exists()) return;
    const supRef = doc(db, 'liveRooms', safeRoomId, 'supporters', safeUid);
    const existingSnap = await getDoc(supRef);
    const safeName = supporter.name.trim().slice(0, 60) || 'مشاهد';
    if (existingSnap.exists()) {
      await updateDoc(supRef, {
        name: safeName,
        totalCoins: increment(coins),
        giftCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(supRef, {
        userId: safeUid,
        name: safeName,
        totalCoins: coins,
        giftCount: 1,
        visibility: 'public',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `liveRooms/${safeRoomId}/supporters/${safeUid}`
      );
    }
  }
}

export function subscribeLiveRoomSupporters(
  roomId: string,
  onSupporters: (supporters: Record<string, { userId: string; name: string; totalCoins: number; giftCount: number }>) => void
): Unsubscribe {
  const safeRoomId = roomId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const q = query(
    collection(db, 'liveRooms', safeRoomId, 'supporters'),
    where('visibility', '==', 'public'),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      const next: Record<string, { userId: string; name: string; totalCoins: number; giftCount: number }> = {};
      for (const d of snap.docs) {
        const data = d.data();
        next[d.id] = {
          userId: String(data.userId ?? d.id),
          name: String(data.name ?? 'مشاهد'),
          totalCoins: Number(data.totalCoins ?? 0),
          giftCount: Number(data.giftCount ?? 0),
        };
      }
      onSupporters(next);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, `liveRooms/${safeRoomId}/supporters`);
    }
  );
}

export interface CloudAdminPaymentOrder {
  id: string;
  ownerUid: string;
  kind: 'topup' | 'payout';
  method: PaymentOrderRecord['method'];
  amountCoins: number;
  amountEgp: number;
  maskedTarget: string;
  receiptRef?: string;
  referenceCode: string;
  disbursementRef?: string;
  status: PaymentOrderRecord['status'];
  reviewedBy?: string;
  auditLog?: PayoutAuditEntry[];
  createdAtIso: string;
}

export async function fetchAdminPaymentOrdersFromCloud(): Promise<CloudAdminPaymentOrder[]> {
  const q = query(collection(db, 'paymentOrders'), limit(50));
  try {
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data();
      const createdAtMs = data.createdAt?.toMillis?.();
      return {
        id: d.id,
        ownerUid: String(data.ownerUid ?? ''),
        kind: (data.kind === 'payout' ? 'payout' : 'topup') as 'topup' | 'payout',
        method: (data.method as PaymentOrderRecord['method']) ?? 'etisalat_cash',
        amountCoins: Number(data.amountCoins ?? 0),
        amountEgp: Number(data.amountEgp ?? 0),
        maskedTarget: String(data.maskedTarget ?? ''),
        receiptRef: typeof data.receiptRef === 'string' ? data.receiptRef : undefined,
        referenceCode: String(data.referenceCode ?? d.id),
        disbursementRef:
          typeof data.disbursementRef === 'string' ? data.disbursementRef : undefined,
        status: (data.status as PaymentOrderRecord['status']) ?? 'pending',
        reviewedBy: typeof data.reviewedBy === 'string' ? data.reviewedBy : undefined,
        auditLog: Array.isArray(data.auditLog)
          ? (data.auditLog as PayoutAuditEntry[])
          : undefined,
        createdAtIso: createdAtMs ? new Date(createdAtMs).toISOString() : '',
      };
    });
    return items.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  } catch (err) {
    if (isTransientFirestoreError(err)) return [];
    handleFirestoreError(err, OperationType.LIST, 'paymentOrders');
  }
}

function safeFirestoreId(raw: string, maxLen = 120): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, maxLen);
  return cleaned || `id_${Date.now().toString(36)}`;
}

// ---------------------------------------------------------------------------
// Safety Reports, Moderation Records (BanScreen), & Owner Safety Preferences
// ---------------------------------------------------------------------------

export async function syncSafetyReportToCloud(report: SafetyReport): Promise<void> {
  const safeId = safeFirestoreId(report.id);
  try {
    await setDoc(doc(db, 'safetyReports', safeId), {
      targetType: report.targetType,
      targetId: report.targetId.slice(0, 128),
      targetLabel: report.targetLabel.slice(0, 240),
      targetUserId: report.targetUserId.slice(0, 128),
      targetUserName: report.targetUserName.slice(0, 60),
      category: report.category,
      note: report.note.slice(0, 400),
      reporterId: safeFirestoreId(report.reporterId, 128),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(err, OperationType.CREATE, `safetyReports/${safeId}`);
    }
  }
}

export async function updateSafetyReportStatusInCloud(
  reportId: string,
  status: SafetyReport['status'],
  resolutionNote?: string
): Promise<void> {
  const safeId = safeFirestoreId(reportId);
  try {
    await updateDoc(doc(db, 'safetyReports', safeId), {
      status,
      ...(resolutionNote ? { resolutionNote: resolutionNote.slice(0, 240) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(err, OperationType.UPDATE, `safetyReports/${safeId}`);
    }
  }
}

export function subscribeAdminSafetyReports(
  onReports: (reports: SafetyReport[]) => void
): Unsubscribe {
  const q = query(collection(db, 'safetyReports'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const items: SafetyReport[] = snap.docs
        .map((d) => {
          const data = d.data();
          const createdMs = data.createdAt?.toMillis?.() ?? Date.now();
          return {
            id: d.id,
            targetType: (data.targetType as SafetyReport['targetType']) ?? 'post',
            targetId: String(data.targetId ?? ''),
            targetLabel: String(data.targetLabel ?? ''),
            targetUserId: String(data.targetUserId ?? ''),
            targetUserName: String(data.targetUserName ?? ''),
            category: (data.category as SafetyReport['category']) ?? 'profanity_abuse',
            note: String(data.note ?? ''),
            reporterId: String(data.reporterId ?? ''),
            createdAtIso: new Date(createdMs).toISOString(),
            status: (data.status as SafetyReport['status']) ?? 'pending',
            resolutionNote:
              typeof data.resolutionNote === 'string' ? data.resolutionNote : undefined,
          };
        })
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
      onReports(items);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, 'safetyReports');
    }
  );
}

function hydrateModerationRecord(id: string, data: Record<string, unknown>): UserModerationRecord {
  const banUntil = typeof data.banUntil === 'string' ? data.banUntil : null;
  const banReason = typeof data.banReason === 'string' ? data.banReason : null;
  const isIslamic = Boolean(data.isIslamicInsultBan);
  const stillBanned = Boolean(banUntil && new Date(banUntil).getTime() > Date.now());
  return {
    userId: typeof data.userId === 'string' ? data.userId : id,
    userName: String(data.userName ?? 'مستخدم'),
    handle: String(data.handle ?? 'user'),
    strikeCount: Number(data.strikeCount ?? 0),
    violationCount: Number(data.violationCount ?? 0),
    banUntil,
    banReason,
    isIslamicInsultBan: isIslamic,
    activeBan:
      stillBanned && banUntil
        ? {
            category: isIslamic ? 'islam_insult' : 'profanity_abuse',
            reason: banReason ?? 'مخالفة سياسات المجتمع',
            bannedAtIso: new Date().toISOString(),
            expiresAtIso: banUntil,
            durationDays: isIslamic ? 3650 : 7,
            freezeBalance: isIslamic,
          }
        : undefined,
    history: Array.isArray(data.history)
      ? (data.history.slice(0, 50) as UserModerationRecord['history'])
      : [],
  };
}

export async function syncModerationRecordToCloud(record: UserModerationRecord): Promise<void> {
  const safeId = safeFirestoreId(record.userId, 128);
  try {
    await setDoc(doc(db, 'moderationRecords', safeId), {
      userId: safeId,
      userName: record.userName.slice(0, 60),
      handle: record.handle.slice(0, 40),
      strikeCount: Math.min(100, Math.max(0, Math.floor(record.strikeCount))),
      violationCount: Math.min(100, Math.max(0, Math.floor(record.violationCount))),
      banUntil: record.banUntil ? record.banUntil.slice(0, 40) : null,
      banReason: record.banReason ? record.banReason.slice(0, 240) : null,
      isIslamicInsultBan: Boolean(record.isIslamicInsultBan),
      history: (record.history ?? []).slice(0, 50).map((entry) => ({
        id: String(entry.id).slice(0, 64),
        category: String(entry.category).slice(0, 40),
        actionLabel: String(entry.actionLabel).slice(0, 120),
        durationDays: Number(entry.durationDays ?? 0),
        strikeAfter: Number(entry.strikeAfter ?? 0),
        freezeBalance: Boolean(entry.freezeBalance),
        actorEmail: String(entry.actorEmail ?? '').slice(0, 120),
        ...(entry.note ? { note: String(entry.note).slice(0, 200) } : {}),
        createdAtIso: String(entry.createdAtIso ?? '').slice(0, 40),
      })),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(err, OperationType.WRITE, `moderationRecords/${safeId}`);
    }
  }
}

export function subscribeOwnModerationRecord(
  uid: string,
  onRecord: (record: UserModerationRecord | null) => void
): Unsubscribe {
  const safeId = safeFirestoreId(uid, 128);
  return onSnapshot(
    doc(db, 'moderationRecords', safeId),
    (snap) => {
      if (!snap.exists()) {
        onRecord(null);
        return;
      }
      onRecord(hydrateModerationRecord(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.GET, `moderationRecords/${safeId}`);
    }
  );
}

export function subscribeAllModerationRecords(
  onRecords: (records: Record<string, UserModerationRecord>) => void
): Unsubscribe {
  const q = query(collection(db, 'moderationRecords'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const next: Record<string, UserModerationRecord> = {};
      for (const d of snap.docs) {
        next[d.id] = hydrateModerationRecord(d.id, d.data() as Record<string, unknown>);
      }
      onRecords(next);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, 'moderationRecords');
    }
  );
}

export async function fetchUserSafetyPrefsFromCloud(uid: string): Promise<{
  blockedUserIds: string[];
  mutedUserIds: string[];
  acceptedTermsAtIso?: string;
} | null> {
  const safeUid = safeFirestoreId(uid, 128);
  try {
    const snap = await getDoc(doc(db, 'users', safeUid, 'safetyPrefs', 'preferences'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      blockedUserIds: Array.isArray(data.blockedUserIds)
        ? data.blockedUserIds.slice(0, 200).map(String)
        : [],
      mutedUserIds: Array.isArray(data.mutedUserIds)
        ? data.mutedUserIds.slice(0, 200).map(String)
        : [],
      acceptedTermsAtIso:
        typeof data.acceptedTermsAtIso === 'string' ? data.acceptedTermsAtIso : undefined,
    };
  } catch (err) {
    if (isTransientFirestoreError(err)) return null;
    return null;
  }
}

export async function syncUserSafetyPrefsToCloud(
  uid: string,
  prefs: {
    blockedUserIds: string[];
    mutedUserIds: string[];
    acceptedTermsAtIso?: string;
  }
): Promise<void> {
  const safeUid = safeFirestoreId(uid, 128);
  try {
    await setDoc(doc(db, 'users', safeUid, 'safetyPrefs', 'preferences'), {
      ownerUid: safeUid,
      blockedUserIds: prefs.blockedUserIds.slice(0, 200),
      mutedUserIds: prefs.mutedUserIds.slice(0, 200),
      acceptedTermsAtIso: prefs.acceptedTermsAtIso ? prefs.acceptedTermsAtIso.slice(0, 40) : null,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(
        err,
        OperationType.WRITE,
        `users/${safeUid}/safetyPrefs/preferences`
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Palestine & Gaza Relief Whitelist (Public read, Admin-only HTTPS writes)
// ---------------------------------------------------------------------------

export async function syncGazaWhitelistOrgToCloud(org: ReliefOrgItem): Promise<void> {
  const safeId = safeFirestoreId(org.id, 120);
  if (!org.officialUrl.startsWith('https://')) return;
  try {
    await setDoc(doc(db, 'reliefWhitelist', safeId), {
      name: org.name.slice(0, 120),
      description: org.description.slice(0, 300),
      officialUrl: org.officialUrl.slice(0, 300),
      enabled: Boolean(org.enabled),
      verifiedByAdmin: Boolean(org.verifiedByAdmin),
      visibility: 'public',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(err, OperationType.WRITE, `reliefWhitelist/${safeId}`);
    }
  }
}

export async function deleteGazaWhitelistOrgFromCloud(orgId: string): Promise<void> {
  const safeId = safeFirestoreId(orgId, 120);
  try {
    await deleteDoc(doc(db, 'reliefWhitelist', safeId));
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(err, OperationType.DELETE, `reliefWhitelist/${safeId}`);
    }
  }
}

export function subscribeGazaWhitelist(
  onList: (items: ReliefOrgItem[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'reliefWhitelist'),
    where('visibility', '==', 'public'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) return;
      const items: ReliefOrgItem[] = snap.docs.map((d) => {
        const data = d.data();
        const updatedMs = data.updatedAt?.toMillis?.() ?? Date.now();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          description: String(data.description ?? ''),
          officialUrl: String(data.officialUrl ?? ''),
          enabled: Boolean(data.enabled),
          verifiedByAdmin: Boolean(data.verifiedByAdmin),
          updatedAtIso: new Date(updatedMs).toISOString(),
        };
      });
      onList(items);
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, 'reliefWhitelist');
    }
  );
}

// ---------------------------------------------------------------------------
// Public Reel Comments & Gift Receipt Notifications
// ---------------------------------------------------------------------------

export async function syncCommentToCloud(
  postId: string,
  comment: CommentItem
): Promise<void> {
  const safePostId = safeFirestoreId(postId, 120);
  const safeCommentId = safeFirestoreId(comment.id, 120);
  try {
    const postSnap = await getDoc(doc(db, 'posts', safePostId));
    if (!postSnap.exists()) return;
    await setDoc(doc(db, 'posts', safePostId, 'comments', safeCommentId), {
      postId: safePostId,
      authorId: safeFirestoreId(comment.authorId, 128),
      authorName: comment.authorName.slice(0, 60),
      authorHandle: comment.authorHandle.slice(0, 32),
      authorMonogram: comment.authorMonogram.slice(0, 4),
      ...(comment.authorAvatarUrl ? { authorAvatarUrl: comment.authorAvatarUrl.slice(0, 512) } : {}),
      text: comment.text.slice(0, 300),
      likesCount: Math.max(0, Math.floor(comment.likesCount)),
      isPinned: Boolean(comment.isPinned),
      replies: (comment.replies ?? []).slice(0, 30),
      visibility: 'public',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'posts', safePostId), {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(err, OperationType.CREATE, `posts/${safePostId}/comments/${safeCommentId}`);
    }
  }
}

export function subscribePostComments(
  postId: string,
  onComments: (comments: CommentItem[]) => void
): Unsubscribe {
  const safePostId = safeFirestoreId(postId, 120);
  const q = query(
    collection(db, 'posts', safePostId, 'comments'),
    where('visibility', '==', 'public'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const sorted = [...snap.docs].sort((a, b) => {
        const aMs = a.data().createdAt?.toMillis?.() ?? 0;
        const bMs = b.data().createdAt?.toMillis?.() ?? 0;
        return bMs - aMs;
      });
      onComments(
        sorted.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            authorId: String(data.authorId ?? ''),
            authorName: String(data.authorName ?? 'مستخدم'),
            authorHandle: String(data.authorHandle ?? 'user'),
            authorMonogram: String(data.authorMonogram ?? 'ن'),
            authorAvatarUrl:
              typeof data.authorAvatarUrl === 'string' ? data.authorAvatarUrl : undefined,
            text: String(data.text ?? ''),
            likesCount: Number(data.likesCount ?? 0),
            isLiked: false,
            isPinned: Boolean(data.isPinned),
            createdAtLabel: 'منشور سحابي',
            replies: Array.isArray(data.replies) ? data.replies : [],
          };
        })
      );
    },
    (error) => {
      if (isTransientFirestoreError(error)) return;
      handleFirestoreError(error, OperationType.LIST, `posts/${safePostId}/comments`);
    }
  );
}

export async function sendGiftCreditNotificationToCloud(params: {
  recipientUid: string;
  actor: UserProfile;
  targetPostId?: string;
  giftName: string;
  coins: number;
}): Promise<void> {
  const safeRecipient = safeFirestoreId(params.recipientUid, 128);
  const safeActor = safeFirestoreId(params.actor.id, 128);
  if (!safeRecipient || safeRecipient === safeActor) return;
  const notifId = `gift_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const creatorNet = Math.floor(params.coins * 0.7);
  try {
    await setDoc(doc(db, 'users', safeRecipient, 'notifications', notifId), {
      recipientUid: safeRecipient,
      actorUid: safeActor,
      type: 'gift',
      actorName: params.actor.name.slice(0, 60),
      actorHandle: params.actor.handle.slice(0, 32),
      actorMonogram: params.actor.avatarMonogram.slice(0, 4),
      ...(params.actor.avatarUrl ? { actorAvatarUrl: params.actor.avatarUrl.slice(0, 512) } : {}),
      ...(params.targetPostId ? { targetPostId: params.targetPostId.slice(0, 128) } : {}),
      snippet: `هدية «${params.giftName}» بقيمة ${params.coins} عملة (صافي 70% للمبدع: ${creatorNet} عملة)`.slice(0, 200),
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(err, OperationType.CREATE, `users/${safeRecipient}/notifications/${notifId}`);
    }
  }
}

export interface DeleteCloudAccountResult {
  profileDeleted: boolean;
  authDeleted: boolean;
  requiresRecentLogin: boolean;
}

function getCreatedAtMs(value: unknown): number {
  if (
    typeof value === 'object' &&
    value !== null &&
    'toMillis' in value &&
    typeof (value as { toMillis?: unknown }).toMillis === 'function'
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

function formatShortTimeLabel(value: unknown): string {
  const ms = getCreatedAtMs(value);
  if (!ms) return 'الآن';
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 1) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `منذ ${diffHr} س`;
  return new Date(ms).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' });
}

export function subscribeUserNotifications(
  uid: string,
  onNotifications: (items: NotificationItem[]) => void
): Unsubscribe {
  const safeUid = safeFirestoreId(uid, 128);
  const q = query(
    collection(db, 'users', safeUid, 'notifications'),
    where('recipientUid', '==', uid),
    limit(40)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          createdMs: getCreatedAtMs(d.createdAt),
          item: {
            id: snap.id,
            type: (['like', 'comment', 'follow', 'repost', 'gift'].includes(String(d.type))
              ? d.type
              : 'gift') as NotificationItem['type'],
            actorName: String(d.actorName ?? 'مستخدم'),
            actorHandle: String(d.actorHandle ?? 'nabd_user'),
            actorMonogram: String(d.actorMonogram ?? 'ن'),
            ...(typeof d.actorAvatarUrl === 'string' && d.actorAvatarUrl
              ? { actorAvatarUrl: d.actorAvatarUrl }
              : {}),
            ...(typeof d.targetPostId === 'string' && d.targetPostId
              ? { targetPostId: d.targetPostId }
              : {}),
            ...(typeof d.snippet === 'string' && d.snippet ? { snippet: d.snippet } : {}),
            timeAgo: formatShortTimeLabel(d.createdAt),
            isRead: Boolean(d.isRead),
          } satisfies NotificationItem,
        };
      });
      rows.sort((a, b) => b.createdMs - a.createdMs);
      onNotifications(rows.map((r) => r.item));
    },
    (err) => {
      if (!isTransientFirestoreError(err)) {
        handleFirestoreError(err, OperationType.LIST, `users/${safeUid}/notifications`);
      }
    }
  );
}

export async function markNotificationsReadInCloud(
  uid: string,
  notifIds: string[]
): Promise<void> {
  const safeUid = safeFirestoreId(uid, 128);
  const targets = notifIds.slice(0, 25).map((id) => safeFirestoreId(id, 128)).filter(Boolean);
  await Promise.all(
    targets.map(async (notifId) => {
      try {
        await updateDoc(doc(db, 'users', safeUid, 'notifications', notifId), {
          isRead: true,
        });
      } catch {
        // Ignore local/seed notification IDs not stored in Firestore
      }
    })
  );
}

export function subscribePublicClubPosts(
  onClubPosts: (items: ClubPost[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'clubPosts'),
    where('visibility', '==', 'public'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((snap) => {
        const d = snap.data();
        const rawPoll =
          typeof d.poll === 'object' && d.poll !== null
            ? (d.poll as {
                question?: unknown;
                votedOptionId?: unknown;
                options?: Array<{ id?: unknown; label?: unknown; votes?: unknown }>;
              })
            : null;
        return {
          createdMs: getCreatedAtMs(d.createdAt),
          item: {
            id: snap.id,
            creatorId: String(d.creatorId ?? ''),
            text: String(d.text ?? ''),
            createdAtLabel: formatShortTimeLabel(d.createdAt),
            likesCount: Number(d.likesCount ?? 0),
            isLiked: false,
            ...(rawPoll && typeof rawPoll.question === 'string' && Array.isArray(rawPoll.options)
              ? {
                  poll: {
                    question: rawPoll.question,
                    votedOptionId:
                      typeof rawPoll.votedOptionId === 'string' ? rawPoll.votedOptionId : null,
                    options: rawPoll.options.map((opt, idx) => ({
                      id: String(opt.id ?? `opt_${idx}`),
                      label: String(opt.label ?? ''),
                      votes: Number(opt.votes ?? 0),
                    })),
                  },
                }
              : {}),
          } satisfies ClubPost,
        };
      });
      rows.sort((a, b) => b.createdMs - a.createdMs);
      onClubPosts(rows.map((r) => r.item));
    },
    (err) => {
      if (!isTransientFirestoreError(err)) {
        handleFirestoreError(err, OperationType.LIST, 'clubPosts');
      }
    }
  );
}

export async function updateClubPostEngagementInCloud(
  postId: string,
  payload: { likesCount: number } | { poll: ClubPost['poll'] }
): Promise<void> {
  const safeId = safeFirestoreId(postId, 128);
  try {
    await updateDoc(doc(db, 'clubPosts', safeId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore local seed club posts not backed by Firestore
  }
}

export function subscribeLiveRoomMessages(
  roomId: string,
  onMessages: (messages: LiveChatMessage[]) => void
): Unsubscribe {
  const safeRoomId = safeFirestoreId(roomId, 128);
  const q = query(
    collection(db, 'liveRooms', safeRoomId, 'messages'),
    where('visibility', '==', 'public'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          createdMs: getCreatedAtMs(d.createdAt),
          item: {
            id: snap.id,
            senderName: String(d.senderName ?? 'مشاهد'),
            text: String(d.text ?? ''),
            isGiftEvent: Boolean(d.isGiftEvent),
          } satisfies LiveChatMessage,
        };
      });
      rows.sort((a, b) => a.createdMs - b.createdMs);
      onMessages(rows.map((r) => r.item));
    },
    (err) => {
      if (!isTransientFirestoreError(err)) {
        handleFirestoreError(err, OperationType.LIST, `liveRooms/${safeRoomId}/messages`);
      }
    }
  );
}

export async function sendLiveRoomMessageToCloud(params: {
  roomId: string;
  senderUid: string;
  senderName: string;
  text: string;
  isGiftEvent?: boolean;
}): Promise<void> {
  const safeRoomId = safeFirestoreId(params.roomId, 128);
  const safeSender = safeFirestoreId(params.senderUid, 128);
  const cleanText = params.text.trim().slice(0, 240);
  if (!safeRoomId || !safeSender || !cleanText) return;
  const msgId = `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    await setDoc(doc(db, 'liveRooms', safeRoomId, 'messages', msgId), {
      senderUid: safeSender,
      senderName: params.senderName.trim().slice(0, 60) || 'مشاهد',
      text: cleanText,
      isGiftEvent: Boolean(params.isGiftEvent),
      visibility: 'public',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    // Seed/demo live rooms may not exist in Firestore yet (rules check exists(liveRooms/roomId))
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'permission-denied' || code === 'not-found' || isTransientFirestoreError(err)) {
      return;
    }
    handleFirestoreError(err, OperationType.CREATE, `liveRooms/${safeRoomId}/messages/${msgId}`);
  }
}

export function subscribeUserDmThreads(
  uid: string,
  onThreads: (threads: Array<{ thread: DirectMessageThread; updatedMs: number }>) => void
): Unsubscribe {
  const safeUid = safeFirestoreId(uid, 128);
  const q = query(
    collection(db, 'dmThreads'),
    where('participantUids', 'array-contains', uid),
    limit(25)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((snap) => {
        const d = snap.data();
        const uids = Array.isArray(d.participantUids) ? d.participantUids.map(String) : [];
        const otherUid = uids.find((id) => id !== uid) ?? uids[0] ?? '';
        const updatedMs = getCreatedAtMs(d.updatedAt);
        return {
          updatedMs,
          thread: {
            id: snap.id,
            participantCreatorId: otherUid,
            unreadCount: 0,
            messages: d.lastMessageText
              ? [
                  {
                    id: `${snap.id}_preview`,
                    senderId: otherUid,
                    text: String(d.lastMessageText),
                    timeLabel: formatShortTimeLabel(d.updatedAt),
                  },
                ]
              : [],
          } satisfies DirectMessageThread,
        };
      });
      items.sort((a, b) => b.updatedMs - a.updatedMs);
      onThreads(items);
    },
    (err) => {
      if (!isTransientFirestoreError(err)) {
        handleFirestoreError(err, OperationType.LIST, `dmThreads(${safeUid})`);
      }
    }
  );
}

export function subscribeDmThreadMessages(
  threadId: string,
  onMessages: (messages: DirectMessage[]) => void
): Unsubscribe {
  const safeThreadId = safeFirestoreId(threadId, 128);
  const q = query(collection(db, 'dmThreads', safeThreadId, 'messages'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((snap) => {
        const d = snap.data();
        return {
          createdMs: getCreatedAtMs(d.createdAt),
          item: {
            id: snap.id,
            senderId: String(d.senderUid ?? ''),
            text: String(d.text ?? ''),
            timeLabel: formatShortTimeLabel(d.createdAt),
            ...(typeof d.sharedPostId === 'string' && d.sharedPostId
              ? { sharedPostId: d.sharedPostId }
              : {}),
            ...(typeof d.storyHeadline === 'string' && d.storyHeadline
              ? { storyHeadline: d.storyHeadline }
              : {}),
          } satisfies DirectMessage,
        };
      });
      rows.sort((a, b) => a.createdMs - b.createdMs);
      onMessages(rows.map((r) => r.item));
    },
    () => {
      // Seed demo thread IDs do not exist in Firestore; ignore gracefully
    }
  );
}

export async function sendDmMessageToCloud(params: {
  threadId: string;
  senderUid: string;
  recipientUid: string;
  senderName: string;
  recipientName: string;
  text: string;
  sharedPostId?: string;
  storyHeadline?: string;
}): Promise<void> {
  const safeThreadId = safeFirestoreId(params.threadId, 128);
  const safeSender = safeFirestoreId(params.senderUid, 128);
  const safeRecipient = safeFirestoreId(params.recipientUid, 128);
  const cleanText = params.text.trim().slice(0, 500);
  if (!safeThreadId || !safeSender || !safeRecipient || !cleanText) return;
  const threadRef = doc(db, 'dmThreads', safeThreadId);
  const msgId = `dm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  try {
    const snap = await getDoc(threadRef);
    if (!snap.exists()) {
      await setDoc(threadRef, {
        participantUids: [safeSender, safeRecipient],
        participantNames: [
          params.senderName.slice(0, 60) || 'مستخدم',
          params.recipientName.slice(0, 60) || 'مبدع',
        ],
        lastMessageText: cleanText.slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(threadRef, {
        lastMessageText: cleanText.slice(0, 300),
        updatedAt: serverTimestamp(),
      });
    }
    await setDoc(doc(db, 'dmThreads', safeThreadId, 'messages', msgId), {
      senderUid: safeSender,
      text: cleanText,
      ...(params.sharedPostId ? { sharedPostId: params.sharedPostId.slice(0, 128) } : {}),
      ...(params.storyHeadline ? { storyHeadline: params.storyHeadline.slice(0, 100) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    if (!isTransientFirestoreError(err)) {
      handleFirestoreError(err, OperationType.CREATE, `dmThreads/${safeThreadId}/messages/${msgId}`);
    }
  }
}

/**
 * Deletes personal profile and safety preference documents from Firestore
 * while preserving financial audit records (`private/wallet` and `paymentOrders`).
 * Attempts to delete the Firebase Auth account as well.
 */
export async function deleteCloudAccountPersonalData(
  uid: string
): Promise<DeleteCloudAccountResult> {
  const safeUid = safeFirestoreId(uid, 128);
  let profileDeleted = false;
  let authDeleted = false;
  let requiresRecentLogin = false;

  try {
    await deleteDoc(doc(db, 'users', safeUid, 'safetyPrefs', 'preferences'));
  } catch {
    // Ignore if doc does not exist
  }

  try {
    await deleteDoc(doc(db, 'users', safeUid));
    profileDeleted = true;
  } catch {
    // Keep going so sign-out / auth deletion still attempts
  }

  if (auth.currentUser && auth.currentUser.uid === uid) {
    try {
      await deleteUser(auth.currentUser);
      authDeleted = true;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/requires-recent-login') {
        requiresRecentLogin = true;
      }
    }
  }

  return { profileDeleted, authDeleted, requiresRecentLogin };
}

export function createFirebaseDataRepository(): DataRepository {
  return {
    providerId: 'firebase',
    auth: {
      subscribeAuthState: (onChange) =>
        onAuthStateChanged(auth, (firebaseUser) => {
          if (!firebaseUser) {
            onChange(null);
            return;
          }
          onChange({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
          });
        }),
      signInWithGoogle: async () => {
        await signInWithGooglePopup();
      },
      signOut: async () => {
        await signOutNabd();
      },
      getIdToken: () => getCurrentIdToken(),
    },
    profile: {
      ensureProfileAndWallet: (user, fallbackProfile, fallbackWallet) =>
        ensureUserCloudProfileAndWallet(user, fallbackProfile, fallbackWallet),
      updateProfile: (uid, updates) => updateCloudProfile(uid, updates),
    },
    wallet: {
      syncWallet: (uid, wallet) => syncWalletToCloud(uid, wallet),
    },
    payments: {
      recordOrder: (order, uid) => recordPaymentOrderToCloud(order, uid),
      reviewTopUpOrder: (referenceCode, decision, reviewerEmail) =>
        reviewPaymentOrderInCloud(referenceCode, decision, reviewerEmail),
      transitionPayoutOrder: (
        referenceCode,
        nextStatus,
        reviewerEmail,
        auditLog,
        disbursementRef
      ) =>
        transitionPayoutOrderInCloud(
          referenceCode,
          nextStatus,
          reviewerEmail,
          auditLog,
          disbursementRef
        ),
      fetchAdminOrders: (): Promise<AdminPaymentOrderSummary[]> =>
        fetchAdminPaymentOrdersFromCloud(),
    },
    content: {
      publishPost: (post, profile) => publishPostToCloud(post, profile),
      deletePost: (postId) => deletePostFromCloud(postId),
      publishStory: (story, profile) => publishStoryToCloud(story, profile),
      publishClubPost: (clubPost, profile) => publishClubPostToCloud(clubPost, profile),
      publishLiveRoom: (room, profile, opponentName) =>
        publishLiveRoomToCloud(room, profile, opponentName),
      subscribePublicPosts: (onPosts) => subscribePublicPosts(onPosts),
      subscribePublicStories: (onStories) => subscribePublicStories(onStories),
      subscribePublicLiveRooms: (onRooms) => subscribePublicLiveRooms(onRooms),
    },
    tools: createLocalToolsRepository(),
  };
}
