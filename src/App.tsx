import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sendEmailVerification, sendPasswordResetEmail } from 'firebase/auth';
import {
  Coins,
  Flame,
  Inbox,
  Music2,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { AuthConsentModal } from './components/AuthConsentModal';
import { BanScreen } from './components/BanScreen';
import { CoinCheckoutModal } from './components/CoinCheckoutModal';
import { CommentsDrawer } from './components/CommentsDrawer';
import { CreatePostModal } from './components/CreatePostModal';
import { CreateStoryModal } from './components/CreateStoryModal';
import { CreatorAgreementModal } from './components/CreatorAgreementModal';
import { CreatorProfileModal } from './components/CreatorProfileModal';
import { FeedTunerModal } from './components/FeedTunerModal';
import { GiftModal } from './components/GiftModal';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { MobileBottomBar, MobileTopBar } from './components/MobileNav';
import { OfflineBanner } from './components/PWAInstallButton';
import { PalestineInitiativeModal } from './components/PalestineInitiativeCard';
import { ProfileQrModal } from './components/ProfileQrModal';
import { ReelPlayer } from './components/ReelPlayer';
import { ReportBlockModal, type ReportTarget } from './components/ReportBlockModal';
import { ShareModal } from './components/ShareModal';
import { SidebarNav } from './components/SidebarNav';
import { SoundDetailModal } from './components/SoundDetailModal';
import { SoundLibraryModal } from './components/SoundLibraryModal';
import { StoriesStrip } from './components/StoriesStrip';
import { StoryViewerModal } from './components/StoryViewerModal';

const ActivityCenterView = lazy(() =>
  import('./components/ActivityCenterView').then((m) => ({ default: m.ActivityCenterView }))
);
const AdminDashboardView = lazy(() =>
  import('./components/AdminDashboardView').then((m) => ({ default: m.AdminDashboardView }))
);
const BalanceView = lazy(() =>
  import('./components/BalanceView').then((m) => ({ default: m.BalanceView }))
);
const ClubsView = lazy(() =>
  import('./components/ClubsView').then((m) => ({ default: m.ClubsView }))
);
const CreatorStudioView = lazy(() =>
  import('./components/CreatorStudioView').then((m) => ({ default: m.CreatorStudioView }))
);
const ExploreView = lazy(() =>
  import('./components/ExploreView').then((m) => ({ default: m.ExploreView }))
);
const InboxView = lazy(() =>
  import('./components/InboxView').then((m) => ({ default: m.InboxView }))
);
const LiveView = lazy(() =>
  import('./components/LiveView').then((m) => ({ default: m.LiveView }))
);
const PoliciesSafetyView = lazy(() =>
  import('./components/PoliciesSafetyView').then((m) => ({ default: m.PoliciesSafetyView }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const PromoteView = lazy(() =>
  import('./components/PromoteView').then((m) => ({ default: m.PromoteView }))
);
const SupportCenterView = lazy(() =>
  import('./components/SupportCenterView').then((m) => ({ default: m.SupportCenterView }))
);
import { auth } from './firebase';
import { useLanguage } from './i18n/LanguageContext';
import { audioService } from './services/audioService';
import {
  deleteCloudAccountPersonalData,
  deleteGazaWhitelistOrgFromCloud,
  fetchUserSafetyPrefsFromCloud,
  markNotificationsReadInCloud,
  sendDmMessageToCloud,
  sendGiftCreditNotificationToCloud,
  sendLiveRoomMessageToCloud,
  subscribeAdminSafetyReports,
  subscribeAllModerationRecords,
  subscribeDmThreadMessages,
  subscribeGazaWhitelist,
  subscribeLiveRoomMessages,
  subscribeLiveRoomSupporters,
  subscribeOwnModerationRecord,
  subscribePostComments,
  subscribePublicClubPosts,
  subscribeUserDmThreads,
  subscribeUserNotifications,
  syncCommentToCloud,
  syncFollowCountToCloud,
  syncGazaWhitelistOrgToCloud,
  syncLiveSupporterToCloud,
  syncModerationRecordToCloud,
  syncSafetyReportToCloud,
  syncUserSafetyPrefsToCloud,
  updateClubPostEngagementInCloud,
  updateSafetyReportStatusInCloud,
} from './services/cloudSync';
import { moderateTextContent } from './utils/contentModeration';
import {
  loadAffinityProfile,
  rankForYouFeed,
  recordEngagementSignal,
  saveAffinityProfile,
  type AffinityProfile,
  type EngagementSignalType,
} from './utils/recommendationEngine';
import { dataService, type AuthSessionUser } from './services/dataService';
import {
  getPushSupportInfo,
  requestPushPermission,
  showLocalPushNotification,
  syncAppBadgeCount,
} from './services/pushNotifications';
import type { AudioTrack, SoundLibraryPersistedState } from './types/audio';
import type {
  PlatformPersistedState,
  SupportCategory,
} from './types/platform';
import type {
  ActivityCategory,
  PromoteCampaign,
  PromoteOrderStatus,
  ToolsPersistedState,
} from './types/creatorTools';
import type { SafetyPersistedState, ViolationCategory } from './types/safety';
import {
  appendActivityEntry,
  clearActivityByCategory,
} from './utils/creatorToolsEngine';
import {
  createSupportTicket,
  loadPlatformState,
  savePlatformState,
  transitionSupportTicketStatus,
} from './utils/platformEngine';
import {
  applyPenaltyToRecord,
  createSafetyReport,
  isUserCurrentlyBanned,
  liftBanFromRecord,
  loadSafetyState,
  saveSafetyState,
  toggleMutedUser,
} from './utils/safetyEngine';
import { applySeoMeta, getSeoMetaForView } from './utils/seoMeta';
import {
  validatePayoutAmount,
  validatePayoutInput,
  type PaymentMethodId,
} from './utils/paymentEngine';
import { INITIAL_SOCIAL_STATE, TRENDING_TOPICS } from './data/seedData';
import type {
  AppSection,
  FeedMode,
  GiftItem,
  LiveMode,
  PayoutAuditEntry,
  PersistedSocialState,
  ReelCategory,
  ReelPost,
} from './types/social';
import {
  addCommentToPost,
  addLiveChatMessage,
  addReplyToComment,
  claimDailyViewerReward,
  createClubPostItem,
  createCollectionFolder,
  createLiveRoomItem,
  createNewPost,
  createStoryItem,
  deletePostById,
  ensureLikedPost,
  filterPosts,
  formatCompactCount,
  loadPersistedState,
  markAllNotificationsRead,
  markStoryViewed,
  recordPendingTopUpOrder,
  requestCreatorPayout,
  reviewTopUpOrder,
  savePersistedState,
  sendDirectMessage,
  sendGiftTransaction,
  sendLiveGiftToRoom,
  sendOrCreateDmForCreator,
  toggleAudioSeatMute,
  toggleBookmarkPost,
  toggleCommentLike,
  toggleFollowCreator,
  toggleJoinAudioSeat,
  toggleLikePost,
  togglePinComment,
  togglePostInCollection,
  toggleRepostPost,
  topUpViewerCoins,
  transitionCreatorPayout,
  updatePostCaption,
  updateProfileData,
  voteInClubPoll,
  type CreateLiveRoomInput,
  type CreatePostInput,
} from './utils/socialEngine';

export default function App() {
  const { t } = useLanguage();
  const [socialState, setSocialState] = useState<PersistedSocialState>(() =>
    loadPersistedState(INITIAL_SOCIAL_STATE)
  );
  const [activeSection, setActiveSection] = useState<AppSection>('feed');
  const [feedMode, setFeedMode] = useState<FeedMode>('forYou');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [autoScroll, setAutoScroll] = useState(false);

  const [exploreSearch, setExploreSearch] = useState('');
  const [exploreCategory, setExploreCategory] = useState<ReelCategory>('الكل');

  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [sharePostId, setSharePostId] = useState<string | null>(null);
  const [giftPostId, setGiftPostId] = useState<string | null>(null);
  const [giftCreatorId, setGiftCreatorId] = useState<string | null>(null);
  const [isAgreementOpen, setIsAgreementOpen] = useState(false);
  const [affinityProfile, setAffinityProfile] = useState<AffinityProfile>(() =>
    loadAffinityProfile()
  );
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [isCreateStoryOpen, setIsCreateStoryOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [duetSource, setDuetSource] = useState<{
    postId: string;
    creatorHandle: string;
  } | null>(null);
  const [presetSound, setPresetSound] = useState<{
    title: string;
    mood: ReelPost['soundMood'];
    track?: AudioTrack;
  } | null>(null);
  const [isTunerOpen, setIsTunerOpen] = useState(false);
  const [activeCreatorProfileId, setActiveCreatorProfileId] = useState<string | null>(null);
  const [activeSoundTitle, setActiveSoundTitle] = useState<string | null>(null);
  const [isSoundLibraryOpen, setIsSoundLibraryOpen] = useState(false);
  const [catalogTracks, setCatalogTracks] = useState<AudioTrack[]>([]);
  const [audioCatalogMode, setAudioCatalogMode] = useState<'demo' | 'remote'>('demo');
  const [soundLibState, setSoundLibState] = useState<SoundLibraryPersistedState>(() =>
    audioService.loadState()
  );
  const [activeDmThreadId, setActiveDmThreadId] = useState<string | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isInitiativeOpen, setIsInitiativeOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isAuthConsentOpen, setIsAuthConsentOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [safetyState, setSafetyState] = useState<SafetyPersistedState>(() =>
    loadSafetyState()
  );
  const [platformState, setPlatformState] = useState<PlatformPersistedState>(() =>
    loadPlatformState()
  );
  const [supportInitialCategory, setSupportInitialCategory] =
    useState<SupportCategory>('technical');
  const [toolsState, setToolsState] = useState<ToolsPersistedState>(() =>
    dataService.tools.loadState()
  );
  const [paymentsMode, setPaymentsMode] = useState<'demo' | 'live'>('demo');
  const [pendingLiveLaunchMode, setPendingLiveLaunchMode] = useState<LiveMode | null>(null);
  const [profileInitialTab, setProfileInitialTab] = useState<
    'posts' | 'collections' | 'liked' | 'analytics' | 'wallet'
  >('posts');

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<AuthSessionUser | null>(null);
  const [activeLiveRoomId, setActiveLiveRoomId] = useState<string>('');
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);

  const wheelLockRef = useRef(0);
  const lastWatchedIdRef = useRef<string | null>(null);

  useEffect(() => {
    savePersistedState(socialState);
  }, [socialState]);

  useEffect(() => {
    dataService.tools.saveState(toolsState);
  }, [toolsState]);

  useEffect(() => {
    saveSafetyState(safetyState);
  }, [safetyState]);

  useEffect(() => {
    savePlatformState(platformState);
  }, [platformState]);

  useEffect(() => {
    let active = true;
    void dataService.tools.fetchPaymentsMode().then((mode) => {
      if (active) setPaymentsMode(mode);
    });
    return () => {
      active = false;
    };
  }, []);

  const recordActivity = useCallback(
    (category: ActivityCategory, title: string, detail?: string, targetId?: string) => {
      setToolsState((prev) => ({
        ...prev,
        activityLog: appendActivityEntry(prev.activityLog, {
          category,
          title,
          detail,
          targetId,
        }),
      }));
    },
    []
  );

  useEffect(() => {
    const unsub = dataService.auth.subscribeAuthState(async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        try {
          const synced = await dataService.profile.ensureProfileAndWallet(
            user,
            socialState.currentUser,
            socialState.wallet
          );
          setSocialState((prev) => ({
            ...prev,
            currentUser: synced.profile,
            wallet: synced.wallet,
          }));
        } catch {
          // Handled via handleFirestoreError / ErrorBoundary if permissions fail
        }
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!authReady || !authUser) return;
    const unsubPosts = dataService.content.subscribePublicPosts((cloudPosts) => {
      setSocialState((prev) => {
        const cloudIds = new Set(cloudPosts.map((p) => p.id));
        const localOnly = prev.posts.filter((p) => !cloudIds.has(p.id));
        return { ...prev, posts: [...cloudPosts, ...localOnly] };
      });
    });
    const unsubStories = dataService.content.subscribePublicStories((cloudStories) => {
      setSocialState((prev) => {
        const cloudIds = new Set(cloudStories.map((s) => s.id));
        const localOnly = prev.stories.filter((s) => !cloudIds.has(s.id));
        return { ...prev, stories: [...cloudStories, ...localOnly] };
      });
    });
    const unsubRooms = dataService.content.subscribePublicLiveRooms((cloudRooms) => {
      setSocialState((prev) => {
        const cloudIds = new Set(cloudRooms.map((r) => r.id));
        const localOnly = prev.liveRooms.filter((r) => !cloudIds.has(r.id));
        return { ...prev, liveRooms: [...cloudRooms, ...localOnly] };
      });
    });
    return () => {
      unsubPosts();
      unsubStories();
      unsubRooms();
    };
  }, [authReady, authUser]);

  // Real-time Gaza initiative official whitelist sync
  useEffect(() => {
    if (!authReady || !authUser) return;
    return subscribeGazaWhitelist((cloudList) => {
      setPlatformState((prev) => ({
        ...prev,
        gazaInitiative: {
          ...prev.gazaInitiative,
          whitelist: cloudList,
        },
      }));
    });
  }, [authReady, authUser]);

  // Real-time own moderation/ban record + owner safety prefs hydration
  useEffect(() => {
    if (!authReady || !authUser) return;
    let active = true;
    void fetchUserSafetyPrefsFromCloud(authUser.uid).then((prefs) => {
      if (!active || !prefs) return;
      setSafetyState((prev) => ({
        ...prev,
        blockedUserIds: Array.from(new Set([...prev.blockedUserIds, ...prefs.blockedUserIds])),
        mutedUserIds: Array.from(new Set([...prev.mutedUserIds, ...prefs.mutedUserIds])),
        acceptedTermsAtIso: prefs.acceptedTermsAtIso ?? prev.acceptedTermsAtIso,
      }));
    });
    const unsubBan = subscribeOwnModerationRecord(authUser.uid, (record) => {
      if (!record) return;
      setSafetyState((prev) => ({
        ...prev,
        moderationRecords: {
          ...prev.moderationRecords,
          [authUser.uid]: record,
        },
      }));
    });
    return () => {
      active = false;
      unsubBan();
    };
  }, [authReady, authUser]);

  // Admin-only real-time sync for safety reports and all moderation records
  useEffect(() => {
    if (!authReady || !authUser) return;
    if (authUser.email?.toLowerCase() !== 'krms31241@gmail.com') return;
    const unsubReports = subscribeAdminSafetyReports((cloudReports) => {
      setSafetyState((prev) => {
        const cloudIds = new Set(cloudReports.map((r) => r.id));
        const localOnly = prev.reports.filter((r) => !cloudIds.has(r.id));
        return { ...prev, reports: [...cloudReports, ...localOnly] };
      });
    });
    const unsubRecords = subscribeAllModerationRecords((cloudRecords) => {
      setSafetyState((prev) => ({
        ...prev,
        moderationRecords: { ...prev.moderationRecords, ...cloudRecords },
      }));
    });
    return () => {
      unsubReports();
      unsubRecords();
    };
  }, [authReady, authUser]);

  // Real-time Top 3 Live Supporters listener for active live room
  useEffect(() => {
    if (!authReady || !authUser || activeSection !== 'live' || !activeLiveRoomId) return;
    return subscribeLiveRoomSupporters(activeLiveRoomId, (cloudSupporters) => {
      setSocialState((prev) => ({
        ...prev,
        liveRooms: prev.liveRooms.map((room) =>
          room.id === activeLiveRoomId
            ? {
                ...room,
                supporters: {
                  ...(room.supporters ?? {}),
                  ...cloudSupporters,
                },
              }
            : room
        ),
      }));
    });
  }, [authReady, authUser, activeSection, activeLiveRoomId]);

  // Real-time comments listener while Comments drawer is open
  useEffect(() => {
    if (!authReady || !authUser || !commentsPostId) return;
    return subscribePostComments(commentsPostId, (cloudComments) => {
      setSocialState((prev) => ({
        ...prev,
        posts: prev.posts.map((post) => {
          if (post.id !== commentsPostId) return post;
          const cloudIds = new Set(cloudComments.map((c) => c.id));
          const localOnly = post.comments.filter((c) => !cloudIds.has(c.id));
          const merged = [...cloudComments, ...localOnly];
          return {
            ...post,
            comments: merged,
            commentsCount: Math.max(post.commentsCount, merged.length),
          };
        }),
      }));
    });
  }, [authReady, authUser, commentsPostId]);

  // Real-time user notifications listener (includes 70% net gift credit notifications)
  useEffect(() => {
    if (!authReady || !authUser) return;
    return subscribeUserNotifications(authUser.uid, (cloudNotifs) => {
      setSocialState((prev) => {
        const cloudIds = new Set(cloudNotifs.map((n) => n.id));
        const localOnly = prev.notifications.filter((n) => !cloudIds.has(n.id));
        return { ...prev, notifications: [...cloudNotifs, ...localOnly] };
      });
    });
  }, [authReady, authUser]);

  // Real-time public creator club posts & polls listener
  useEffect(() => {
    if (!authReady || !authUser) return;
    return subscribePublicClubPosts((cloudPosts) => {
      setSocialState((prev) => {
        const likedMap = new Map(prev.clubPosts.map((cp) => [cp.id, cp.isLiked]));
        const mergedCloud = cloudPosts.map((cp) => ({
          ...cp,
          isLiked: likedMap.get(cp.id) ?? cp.isLiked,
        }));
        const cloudIds = new Set(cloudPosts.map((cp) => cp.id));
        const localOnly = prev.clubPosts.filter((cp) => !cloudIds.has(cp.id));
        return { ...prev, clubPosts: [...mergedCloud, ...localOnly] };
      });
    });
  }, [authReady, authUser]);

  // Real-time live room chat messages listener for active room
  useEffect(() => {
    if (!authReady || !authUser || activeSection !== 'live' || !activeLiveRoomId) return;
    return subscribeLiveRoomMessages(activeLiveRoomId, (cloudMessages) => {
      setSocialState((prev) => ({
        ...prev,
        liveRooms: prev.liveRooms.map((room) => {
          if (room.id !== activeLiveRoomId) return room;
          const cloudIds = new Set(cloudMessages.map((m) => m.id));
          const localOnly = room.chatMessages.filter((m) => !cloudIds.has(m.id));
          return { ...room, chatMessages: [...localOnly, ...cloudMessages] };
        }),
      }));
    });
  }, [authReady, authUser, activeSection, activeLiveRoomId]);

  // Real-time DM thread summaries listener for signed-in user
  useEffect(() => {
    if (!authReady || !authUser) return;
    return subscribeUserDmThreads(authUser.uid, (cloudThreadEntries) => {
      setSocialState((prev) => {
        const existingMap = new Map(prev.dmThreads.map((t) => [t.id, t]));
        const cloudIds = new Set(cloudThreadEntries.map((entry) => entry.thread.id));
        const mergedCloud = cloudThreadEntries.map(({ thread }) => {
          const existing = existingMap.get(thread.id);
          return existing && existing.messages.length > thread.messages.length
            ? { ...thread, messages: existing.messages }
            : thread;
        });
        const localOnly = prev.dmThreads.filter((t) => !cloudIds.has(t.id));
        return { ...prev, dmThreads: [...mergedCloud, ...localOnly] };
      });
    });
  }, [authReady, authUser]);

  // Lazy real-time messages listener for the currently open DM thread only
  useEffect(() => {
    if (!authReady || !authUser || activeSection !== 'inbox' || !activeDmThreadId) return;
    return subscribeDmThreadMessages(activeDmThreadId, (cloudMessages) => {
      if (cloudMessages.length === 0) return;
      setSocialState((prev) => ({
        ...prev,
        dmThreads: prev.dmThreads.map((thread) => {
          if (thread.id !== activeDmThreadId) return thread;
          const cloudIds = new Set(cloudMessages.map((m) => m.id));
          const localOnly = thread.messages.filter(
            (m) => !cloudIds.has(m.id) && !m.id.endsWith('_preview')
          );
          return { ...thread, messages: [...cloudMessages, ...localOnly] };
        }),
      }));
    });
  }, [authReady, authUser, activeSection, activeDmThreadId]);

  const effectiveFeedMode: FeedMode =
    activeSection === 'following' ? 'following' : feedMode;

  const pendingAdminOrdersCount = useMemo(() => {
    const pendingTopUps = (socialState.wallet.topUpOrders ?? []).filter(
      (o) => o.status === 'pending_review'
    ).length;
    const pendingPayouts = (socialState.wallet.payouts ?? []).filter(
      (p) => !p.status || p.status === 'pending_payout' || p.status === 'approved'
    ).length;
    return pendingTopUps + pendingPayouts;
  }, [socialState.wallet.topUpOrders, socialState.wallet.payouts]);

  const currentUserModRecord = safetyState.moderationRecords[socialState.currentUser.id];
  const isCurrentUserBanned = isUserCurrentlyBanned(currentUserModRecord);

  const visibleLiveRooms = useMemo(
    () =>
      socialState.liveRooms.filter(
        (r) => !safetyState.blockedUserIds.includes(r.hostId)
      ),
    [socialState.liveRooms, safetyState.blockedUserIds]
  );

  const feedPosts = useMemo(() => {
    const filtered = filterPosts(socialState.posts, {
      feedMode: effectiveFeedMode,
      creators: socialState.creators,
      algorithmPrefs: socialState.algorithmPrefs,
    }).filter((p) => !safetyState.blockedUserIds.includes(p.creatorId));

    if (effectiveFeedMode !== 'forYou') return filtered;
    const followingIds = socialState.creators
      .filter((c) => c.isFollowing)
      .map((c) => c.id);
    return rankForYouFeed(
      filtered,
      affinityProfile,
      socialState.algorithmPrefs,
      followingIds
    );
  }, [
    socialState.posts,
    socialState.creators,
    effectiveFeedMode,
    socialState.algorithmPrefs,
    safetyState.blockedUserIds,
    affinityProfile,
  ]);

  const explorePosts = useMemo(
    () =>
      filterPosts(socialState.posts, {
        feedMode: 'forYou',
        category: exploreCategory,
        searchQuery: exploreSearch,
        creators: socialState.creators,
      }).filter((p) => !safetyState.blockedUserIds.includes(p.creatorId)),
    [
      socialState.posts,
      socialState.creators,
      exploreCategory,
      exploreSearch,
      safetyState.blockedUserIds,
    ]
  );

  const availableSounds = useMemo(() => {
    const map = new Map<string, ReelPost['soundMood']>();
    for (const p of socialState.posts) {
      if (!map.has(p.soundTitle)) map.set(p.soundTitle, p.soundMood);
    }
    return Array.from(map.entries()).map(([title, mood]) => ({ title, mood }));
  }, [socialState.posts]);

  useEffect(() => {
    let active = true;
    void audioService.fetchCatalog().then((res) => {
      if (!active) return;
      setCatalogTracks(res.tracks);
      setAudioCatalogMode(res.mode);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    audioService.saveState(soundLibState);
  }, [soundLibState]);

  const allAudioTracks = useMemo(() => {
    const byId = new Map<string, AudioTrack>();
    for (const track of soundLibState.originalTracks) {
      byId.set(track.id, track);
    }
    for (const track of catalogTracks) {
      if (!byId.has(track.id)) byId.set(track.id, track);
    }
    return Array.from(byId.values());
  }, [catalogTracks, soundLibState.originalTracks]);

  const handleToggleFavoriteSound = useCallback((trackId: string) => {
    setSoundLibState((prev) => ({
      ...prev,
      favoriteIds: audioService.toggleFavorite(prev.favoriteIds, trackId),
    }));
  }, []);

  const handleAddOriginalSound = useCallback((track: AudioTrack) => {
    setSoundLibState((prev) => ({
      ...prev,
      originalTracks: [track, ...prev.originalTracks.filter((t) => t.id !== track.id)],
    }));
  }, []);

  useEffect(() => {
    if (feedPosts.length === 0) {
      setCurrentIndex(0);
    } else if (currentIndex >= feedPosts.length) {
      setCurrentIndex(feedPosts.length - 1);
    }
  }, [feedPosts.length, currentIndex]);

  const activePost = feedPosts[currentIndex] ?? null;

  const creatorMap = useMemo(
    () =>
      new Map([
        [socialState.currentUser.id, socialState.currentUser] as const,
        ...socialState.creators.map((c) => [c.id, c] as const),
      ]),
    [socialState.creators, socialState.currentUser]
  );

  const activeCreator = activePost
    ? creatorMap.get(activePost.creatorId) ?? socialState.currentUser
    : socialState.currentUser;

  const duetSourcePostForActive = useMemo(() => {
    if (!activePost?.duetFromPostId) return undefined;
    return socialState.posts.find((p) => p.id === activePost.duetFromPostId);
  }, [activePost, socialState.posts]);

  const unreadInboxCount = useMemo(() => {
    const unreadNotifs = socialState.notifications.filter((n) => !n.isRead).length;
    const unreadDms = socialState.dmThreads.reduce((s, t) => s + t.unreadCount, 0);
    return unreadNotifs + unreadDms;
  }, [socialState.notifications, socialState.dmThreads]);

  useEffect(() => {
    applySeoMeta(
      getSeoMetaForView({
        section: activeSection,
        activePost,
        activeCreator,
      })
    );
  }, [activeSection, activePost, activeCreator]);

  useEffect(() => {
    syncAppBadgeCount(unreadInboxCount);
  }, [unreadInboxCount]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const canClaimDaily = socialState.wallet.lastDailyClaimDate !== todayKey;

  const goPrev = useCallback(() => {
    setCurrentIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setCurrentIndex((i) => Math.min(Math.max(0, feedPosts.length - 1), i + 1));
  }, [feedPosts.length]);

  useEffect(() => {
    const isModalOpen =
      Boolean(commentsPostId) ||
      Boolean(sharePostId) ||
      Boolean(giftPostId) ||
      Boolean(giftCreatorId) ||
      isAgreementOpen ||
      Boolean(activeStoryId) ||
      Boolean(activeCreatorProfileId) ||
      Boolean(activeSoundTitle) ||
      isCreateStoryOpen ||
      isCreateOpen ||
      isCheckoutOpen ||
      isTunerOpen;
    if (isModalOpen) return;
    if (activeSection !== 'feed' && activeSection !== 'following') return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeSection,
    commentsPostId,
    sharePostId,
    giftPostId,
    giftCreatorId,
    isAgreementOpen,
    activeStoryId,
    activeCreatorProfileId,
    activeSoundTitle,
    isCreateStoryOpen,
    isCreateOpen,
    isCheckoutOpen,
    isTunerOpen,
    goNext,
    goPrev,
  ]);

  const handleNavigate = (section: AppSection) => {
    setActiveSection(section);
    if (section === 'following') {
      setFeedMode('following');
      setCurrentIndex(0);
    } else if (section === 'feed') {
      setFeedMode('forYou');
    }
  };

  const handleChangeFeedMode = (mode: FeedMode) => {
    setFeedMode(mode);
    setActiveSection(mode === 'following' ? 'following' : 'feed');
    setCurrentIndex(0);
  };

  const handleOpenPostInFeed = (postId: string) => {
    setFeedMode('forYou');
    setActiveSection('feed');
    const targetIdx = feedPosts.findIndex((p) => p.id === postId);
    if (targetIdx >= 0) {
      setCurrentIndex(targetIdx);
    } else {
      setCurrentIndex(0);
    }
  };

  const handleOpenCreatorProfile = (creatorId: string) => {
    if (creatorId === socialState.currentUser.id) {
      setActiveSection('profile');
      return;
    }
    const found = socialState.creators.find((c) => c.id === creatorId);
    if (found) {
      setCommentsPostId(null);
      setActiveCreatorProfileId(found.id);
    }
  };

  const handleMessageCreator = (creatorId: string) => {
    const existing = socialState.dmThreads.find(
      (t) => t.participantCreatorId === creatorId
    );
    if (existing) {
      setActiveDmThreadId(existing.id);
      setActiveSection('inbox');
      return;
    }
    const res = sendOrCreateDmForCreator(
      socialState.dmThreads,
      creatorId,
      socialState.currentUser.id,
      'مرحباً! سعدت بمتابعتك على نبض.'
    );
    setSocialState((prev) => ({ ...prev, dmThreads: res.threads }));
    setActiveDmThreadId(res.threadId);
    setActiveSection('inbox');
  };

  const trackPostSignal = useCallback(
    (postId: string, signal: EngagementSignalType, watchSeconds = 0) => {
      const target = socialState.posts.find((p) => p.id === postId);
      if (!target) return;
      setAffinityProfile((prev) => {
        const next = recordEngagementSignal(prev, target, signal, watchSeconds);
        saveAffinityProfile(next);
        return next;
      });
    },
    [socialState.posts]
  );

  const handleToggleLike = (postId: string) => {
    setSocialState((prev) => ({
      ...prev,
      posts: toggleLikePost(prev.posts, postId),
    }));
    trackPostSignal(postId, 'like');
  };

  const handleDoubleTapLike = (postId: string) => {
    setSocialState((prev) => ({
      ...prev,
      posts: ensureLikedPost(prev.posts, postId),
    }));
    trackPostSignal(postId, 'like');
  };

  const handleToggleBookmark = (postId: string) => {
    setSocialState((prev) => ({
      ...prev,
      posts: toggleBookmarkPost(prev.posts, postId),
    }));
    trackPostSignal(postId, 'bookmark');
  };

  const handleToggleRepost = (postId: string) => {
    setSocialState((prev) => ({
      ...prev,
      posts: toggleRepostPost(prev.posts, postId),
    }));
    trackPostSignal(postId, 'share');
  };

  const handleAddComment = (postId: string, text: string): string | undefined => {
    const mod = moderateTextContent(text);
    if (!mod.allowed) return mod.message ?? 'تعذر نشر التعليق لمخالفة سياسات الأمان.';
    const res = addCommentToPost(socialState.posts, postId, socialState.currentUser, text);
    if (res.error) return res.error;
    setSocialState((prev) => ({ ...prev, posts: res.posts }));
    if (authUser) {
      const updatedPost = res.posts.find((p) => p.id === postId);
      const newestComment = updatedPost?.comments[0];
      if (newestComment) {
        void syncCommentToCloud(postId, newestComment);
      }
    }
    trackPostSignal(postId, 'comment');
    recordActivity('comments', 'علّقت على مقطع', text.slice(0, 120), postId);
    return undefined;
  };

  const handleAddReply = (
    postId: string,
    commentId: string,
    text: string
  ): string | undefined => {
    const mod = moderateTextContent(text);
    if (!mod.allowed) return mod.message ?? 'تعذر نشر الرد لمخالفة سياسات الأمان.';
    const res = addReplyToComment(
      socialState.posts,
      postId,
      commentId,
      socialState.currentUser,
      text
    );
    if (res.error) return res.error;
    setSocialState((prev) => ({ ...prev, posts: res.posts }));
    return undefined;
  };

  const handleTogglePinComment = (postId: string, commentId: string) => {
    setSocialState((prev) => ({
      ...prev,
      posts: togglePinComment(prev.posts, postId, commentId),
    }));
  };

  const handleToggleCommentLike = (postId: string, commentId: string) => {
    setSocialState((prev) => ({
      ...prev,
      posts: toggleCommentLike(prev.posts, postId, commentId),
    }));
  };

  const handleToggleFollow = (creatorId: string) => {
    const targetBefore = socialState.creators.find((c) => c.id === creatorId);
    const nextFollowing = targetBefore ? !targetBefore.isFollowing : true;
    setSocialState((prev) => {
      const target = prev.creators.find((c) => c.id === creatorId);
      const delta = target ? (target.isFollowing ? -1 : 1) : 0;
      return {
        ...prev,
        creators: toggleFollowCreator(prev.creators, creatorId),
        currentUser: {
          ...prev.currentUser,
          followingCount: Math.max(0, prev.currentUser.followingCount + delta),
        },
      };
    });
    if (authUser && targetBefore) {
      void syncFollowCountToCloud(authUser.uid, creatorId, nextFollowing);
    }
  };

  const handlePublishPost = (input: CreatePostInput): string | undefined => {
    const mod = moderateTextContent(input.caption);
    if (!mod.allowed) return mod.message ?? 'تعذر نشر المقطع لمخالفة سياسات الأمان.';
    const res = createNewPost(input, socialState.currentUser);
    if (res.error || !res.post) return res.error;
    const newPost = res.post;
    setSocialState((prev) => ({
      ...prev,
      posts: [newPost, ...prev.posts],
    }));
    if (authUser) {
      void dataService.content.publishPost(newPost, socialState.currentUser);
    }
    setFeedMode('forYou');
    setActiveSection('feed');
    setCurrentIndex(0);
    setDuetSource(null);
    setPresetSound(null);
    return undefined;
  };

  const handleSendReelGift = (postId: string, gift: GiftItem): string | undefined => {
    const targetPost = socialState.posts.find((p) => p.id === postId);
    if (!targetPost) return 'المقطع غير موجود.';
    const recipient = creatorMap.get(targetPost.creatorId) ?? socialState.currentUser;

    if (platformState.freeLaunchMode) {
      recordActivity(
        'account',
        `دعم تفاعلي مجاني: ${gift.name} ← ${recipient.name}`,
        `${gift.coins} نقطة دعم مجانية (وضع الإطلاق المجاني)`,
        postId
      );
      setSocialState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === postId
            ? { ...p, giftsReceivedCoins: p.giftsReceivedCoins + gift.coins }
            : p
        ),
      }));
      trackPostSignal(postId, 'gift');
      return undefined;
    }

    const isSelf = recipient.id === socialState.currentUser.id;
    const res = sendGiftTransaction(
      socialState.wallet,
      gift,
      recipient.name,
      `دعم مقطع: ${targetPost.caption.slice(0, 28)}`,
      isSelf,
      socialState.currentUser.name
    );
    if (res.error) return res.error;
    setSocialState((prev) => ({
      ...prev,
      wallet: res.wallet,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? { ...p, giftsReceivedCoins: p.giftsReceivedCoins + gift.coins }
          : p
      ),
    }));
    recordActivity(
      'account',
      `إرسال هدية: ${gift.name} ← ${recipient.name}`,
      `${gift.coins} عملة (70/30 صافي)`,
      postId
    );
    trackPostSignal(postId, 'gift');
    if (authUser) {
      void dataService.wallet.syncWallet(authUser.uid, res.wallet);
      if (!isSelf) {
        void sendGiftCreditNotificationToCloud({
          recipientUid: recipient.id,
          actor: socialState.currentUser,
          targetPostId: postId,
          giftName: gift.name,
          coins: gift.coins,
        });
      }
    }
    return undefined;
  };

  const handleSendDirectCreatorGift = (
    creatorId: string,
    gift: GiftItem
  ): string | undefined => {
    const recipient = creatorMap.get(creatorId);
    if (!recipient) return 'المبدع غير موجود.';

    if (platformState.freeLaunchMode) {
      recordActivity(
        'account',
        `دعم تفاعلي مجاني: ${gift.name} ← ${recipient.name}`,
        `${gift.coins} نقطة دعم مجانية (وضع الإطلاق المجاني)`,
        creatorId
      );
      return undefined;
    }

    const isSelf = recipient.id === socialState.currentUser.id;
    const res = sendGiftTransaction(
      socialState.wallet,
      gift,
      recipient.name,
      `دعم مباشر للمبدع: ${recipient.name}`,
      isSelf,
      socialState.currentUser.name
    );
    if (res.error) return res.error;
    setSocialState((prev) => ({
      ...prev,
      wallet: res.wallet,
    }));
    recordActivity(
      'account',
      `إرسال هدية: ${gift.name} ← ${recipient.name}`,
      `${gift.coins} عملة (70/30 صافي)`,
      creatorId
    );
    if (authUser) {
      void dataService.wallet.syncWallet(authUser.uid, res.wallet);
    }
    return undefined;
  };

  const handleSendLiveGift = (
    roomId: string,
    side: 'host' | 'opponent',
    gift: GiftItem,
    recipientName: string
  ): string | undefined => {
    const room = socialState.liveRooms.find((r) => r.id === roomId);
    if (!room) return 'غرفة البث غير متاحة.';

    if (platformState.freeLaunchMode) {
      setSocialState((prev) => ({
        ...prev,
        liveRooms: sendLiveGiftToRoom(
          prev.liveRooms,
          roomId,
          side,
          gift,
          prev.currentUser.name,
          { senderId: prev.currentUser.id, isFreeSupport: true }
        ),
      }));
      recordActivity(
        'account',
        `دعم بث مجاني: ${gift.name} ← ${recipientName}`,
        `${gift.coins} نقطة دعم مجانية (وضع الإطلاق المجاني)`,
        roomId
      );
      return undefined;
    }

    const isSelf = room.hostId === socialState.currentUser.id && side === 'host';
    const res = sendGiftTransaction(
      socialState.wallet,
      gift,
      recipientName,
      `بث مباشر: ${room.title.slice(0, 28)}`,
      isSelf,
      socialState.currentUser.name
    );
    if (res.error) return res.error;

    setSocialState((prev) => ({
      ...prev,
      wallet: res.wallet,
      liveRooms: sendLiveGiftToRoom(
        prev.liveRooms,
        roomId,
        side,
        gift,
        prev.currentUser.name,
        { senderId: prev.currentUser.id, isFreeSupport: false }
      ),
    }));
    recordActivity(
      'account',
      `إرسال هدية في LIVE: ${gift.name} ← ${recipientName}`,
      `${gift.coins} عملة (70/30 صافي)`,
      roomId
    );
    if (authUser) {
      void dataService.wallet.syncWallet(authUser.uid, res.wallet);
      void syncLiveSupporterToCloud(roomId, {
        uid: authUser.uid,
        name: socialState.currentUser.name,
        addedCoins: gift.coins,
      });
      void sendLiveRoomMessageToCloud({
        roomId,
        senderUid: authUser.uid,
        senderName: socialState.currentUser.name,
        text: `أرسل ${gift.name} (${gift.coins} عملة · 70% للمذيع من الصافي)`,
        isGiftEvent: true,
      });
    }
    return undefined;
  };

  const handleStartOwnLive = (input: CreateLiveRoomInput): string => {
    const newRoom = createLiveRoomItem(
      input,
      socialState.currentUser,
      socialState.creators
    );
    const opponent = newRoom.opponentId
      ? socialState.creators.find((c) => c.id === newRoom.opponentId)
      : undefined;
    setSocialState((prev) => ({
      ...prev,
      liveRooms: [newRoom, ...prev.liveRooms],
    }));
    if (authUser) {
      void dataService.content.publishLiveRoom(
        newRoom,
        socialState.currentUser,
        opponent?.name
      );
    }
    return newRoom.id;
  };

  const handleUpdateProfile = (updates: {
    name: string;
    handle: string;
    bio: string;
    supportsGazaInitiative?: boolean;
  }): string | undefined => {
    const res = updateProfileData(socialState.currentUser, updates);
    if (res.error) return res.error;
    setSocialState((prev) => ({
      ...prev,
      currentUser: res.profile,
    }));
    if (authUser) {
      void dataService.profile.updateProfile(authUser.uid, {
        name: res.profile.name,
        handle: res.profile.handle,
        bio: res.profile.bio,
      });
    }
    recordActivity('account', 'تم تحديث بيانات الملف الشخصي', `@${res.profile.handle}`);
    return undefined;
  };

  const handleSignInCloud = async () => {
    try {
      await dataService.auth.signInWithGoogle();
    } catch {
      // User closed popup or popup blocked
    }
  };

  const handleSignOutCloud = async () => {
    try {
      await dataService.auth.signOut();
    } catch {
      // Ignore signout errors
    }
  };

  const handleRequestPayout = async (input: {
    amountCoins: number;
    method: PaymentMethodId;
    destination: string;
    holderName?: string;
    idempotencyKey?: string;
  }): Promise<string | undefined> => {
    const available = Math.max(
      0,
      socialState.wallet.creatorEarningsCoins - (socialState.wallet.creatorWithdrawnCoins ?? 0)
    );
    const amountCheck = validatePayoutAmount(input.amountCoins, available);
    if (!amountCheck.valid) {
      return amountCheck.error;
    }

    const inputCheck = validatePayoutInput({
      method: input.method,
      destination: input.destination,
      holderName: input.holderName,
    });
    if (!inputCheck.valid) {
      return inputCheck.error;
    }

    const idempotencyKey =
      input.idempotencyKey ||
      `idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

    const existingPayouts = socialState.wallet.payouts ?? [];
    if (
      existingPayouts.some(
        (p) =>
          (p.status === 'pending_payout' || (!p.status && p.statusLabel.includes('معلق'))) &&
          p.methodLabel === inputCheck.maskedTarget &&
          p.amountCoins === amountCheck.amountCoins
      )
    ) {
      return 'يوجد طلب سحب معلق بالفعل بنفس المبلغ والمحفظة.';
    }

    try {
      const token = await dataService.auth.getIdToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/payments/payout', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ...input,
          amountCoins: amountCheck.amountCoins,
          availableCoins: available,
          idempotencyKey,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        order?: {
          kind: 'payout';
          method: PaymentMethodId;
          amountCoins: number;
          amountEgp: number;
          maskedTarget: string;
          referenceCode: string;
          idempotencyKey?: string;
          status: 'pending' | 'pending_payout';
          auditLog?: PayoutAuditEntry[];
        };
      };
      if (!res.ok || !data.ok || !data.order) {
        return data.error || 'تعذر تنفيذ طلب السحب.';
      }
      const localRes = requestCreatorPayout(
        socialState.wallet,
        data.order.amountCoins,
        data.order.maskedTarget,
        {
          method: data.order.method,
          amountEgp: data.order.amountEgp,
          referenceCode: data.order.referenceCode,
          idempotencyKey: data.order.idempotencyKey ?? idempotencyKey,
          auditLog: data.order.auditLog,
          status: 'pending_payout',
        }
      );
      if (localRes.error) return localRes.error;
      setSocialState((prev) => ({ ...prev, wallet: localRes.wallet }));
      if (authUser) {
        void dataService.wallet.syncWallet(authUser.uid, localRes.wallet);
        void dataService.payments.recordOrder(
          {
            kind: 'payout',
            method: data.order.method,
            amountCoins: data.order.amountCoins,
            amountEgp: data.order.amountEgp,
            maskedTarget: data.order.maskedTarget,
            referenceCode: data.order.referenceCode,
            idempotencyKey: data.order.idempotencyKey ?? idempotencyKey,
            auditLog: data.order.auditLog,
            status: 'pending_payout',
          },
          authUser.uid
        );
      }
      return undefined;
    } catch {
      return 'حدث خطأ في الاتصال بخادم السحب.';
    }
  };

  const handleTransitionPayout = async (
    payoutIdOrRef: string,
    nextStatus: 'approved' | 'paid' | 'rejected'
  ): Promise<string | undefined> => {
    const target = (socialState.wallet.payouts ?? []).find(
      (p) => p.id === payoutIdOrRef || p.referenceCode === payoutIdOrRef
    );
    if (!target) {
      return 'طلب السحب غير موجود.';
    }
    const refCode = target.referenceCode ?? target.id;
    const currentStatus = target.status ?? 'pending_payout';

    try {
      const token = await dataService.auth.getIdToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(
        `/api/payments/payouts/${encodeURIComponent(refCode)}/transition`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            nextStatus,
            currentStatus: currentStatus === 'pending_payout' ? 'pending' : currentStatus,
          }),
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        disbursementRef?: string;
        auditEntry?: PayoutAuditEntry;
      };
      if (!res.ok || !data.ok) {
        return data.error || 'تعذر تحديث حالة طلب السحب من الخادم.';
      }

      const localRes = transitionCreatorPayout(socialState.wallet, refCode, nextStatus, {
        actor: data.auditEntry?.actor,
        note: data.auditEntry?.note,
        disbursementRef: data.disbursementRef,
        timestampIso: data.auditEntry?.timestampIso,
      });
      if (localRes.error || !localRes.payout) {
        return localRes.error || 'تعذر تحديث سجل المحفظة.';
      }

      setSocialState((prev) => ({
        ...prev,
        wallet: localRes.wallet,
      }));

      if (authUser) {
        void dataService.wallet.syncWallet(authUser.uid, localRes.wallet);
        if (authUser.email === 'krms31241@gmail.com') {
          void dataService.payments.transitionPayoutOrder(
            refCode,
            nextStatus,
            authUser.email,
            localRes.payout.auditLog,
            data.disbursementRef
          );
        }
      }
      return undefined;
    } catch {
      return 'حدث خطأ في الاتصال بخادم صرف الأرباح.';
    }
  };

  const handleReviewTopUpOrder = async (
    orderIdOrRef: string,
    decision: 'approved' | 'rejected'
  ): Promise<string | undefined> => {
    try {
      const token = await dataService.auth.getIdToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch(
        `/api/payments/review-orders/${encodeURIComponent(orderIdOrRef)}`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({ decision }),
        }
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        return data.error || 'تعذر تنفيذ قرار المراجعة.';
      }

      const reviewRes = reviewTopUpOrder(socialState.wallet, orderIdOrRef, decision);
      if (reviewRes.error) {
        return reviewRes.error;
      }

      setSocialState((prev) => ({
        ...prev,
        wallet: reviewRes.wallet,
      }));

      if (authUser) {
        void dataService.wallet.syncWallet(authUser.uid, reviewRes.wallet);
        if (authUser.email === 'krms31241@gmail.com') {
          void dataService.payments.reviewTopUpOrder(
            orderIdOrRef,
            decision,
            authUser.email
          );
        }
      }
      return undefined;
    } catch {
      return 'حدث خطأ في الاتصال بخادم المراجعة.';
    }
  };

  const handleSelectStory = (storyId: string) => {
    setActiveStoryId(storyId);
    setSocialState((prev) => ({
      ...prev,
      stories: markStoryViewed(prev.stories, storyId),
    }));
  };

  const handleSelectHashtag = (tag: string) => {
    setExploreSearch(tag);
    setExploreCategory('الكل');
    setActiveSection('explore');
    recordActivity('search', `بحث عن الوسم #${tag}`, 'استكشف المقاطع الرائجة');
  };

  const handleStartDuet = (post: ReelPost, creatorHandle: string) => {
    setPresetSound(null);
    setDuetSource({ postId: post.id, creatorHandle });
    setIsCreateOpen(true);
    recordActivity('reuse', `بدأت دويتو مع @${creatorHandle}`, post.caption.slice(0, 80), post.id);
  };

  useEffect(() => {
    if (activeSection !== 'feed' && activeSection !== 'following') return;
    if (!activePost || lastWatchedIdRef.current === activePost.id) return;
    lastWatchedIdRef.current = activePost.id;
    recordActivity(
      'watch',
      activePost.caption.slice(0, 72) || 'مشاهدة مقطع',
      `#${activePost.category}`,
      activePost.id
    );
  }, [activeSection, activePost, recordActivity]);

  const commentsPost =
    socialState.posts.find((p) => p.id === commentsPostId) ?? null;
  const sharePost =
    socialState.posts.find((p) => p.id === sharePostId) ?? null;
  const giftPost =
    socialState.posts.find((p) => p.id === giftPostId) ?? null;
  const giftDirectCreator = giftCreatorId
    ? creatorMap.get(giftCreatorId) ?? null
    : null;
  const giftRecipient = giftPost
    ? creatorMap.get(giftPost.creatorId) ?? socialState.currentUser
    : giftDirectCreator ?? socialState.currentUser;

  const activeStoryIndex = socialState.stories.findIndex(
    (s) => s.id === activeStoryId
  );
  const activeStory =
    activeStoryIndex >= 0 ? socialState.stories[activeStoryIndex] : null;
  const activeStoryCreator = activeStory
    ? creatorMap.get(activeStory.creatorId)
    : undefined;

  const activeProfileCreator = activeCreatorProfileId
    ? socialState.creators.find((c) => c.id === activeCreatorProfileId) ?? null
    : null;

  const duetSourcePostForModal = duetSource
    ? socialState.posts.find((p) => p.id === duetSource.postId) ?? null
    : null;

  return (
    <div className="flex min-h-dvh w-full bg-[#0B0C10] text-slate-100">
      <OfflineBanner />
      {/* Desktop Navigation Rail */}
      <SidebarNav
        activeSection={activeSection}
        unreadInboxCount={unreadInboxCount}
        pendingAdminOrdersCount={pendingAdminOrdersCount}
        viewerCoins={socialState.wallet.viewerCoins}
        currentUser={socialState.currentUser}
        creators={socialState.creators}
        isSignedInCloud={Boolean(authUser)}
        onNavigate={handleNavigate}
        onOpenCreate={() => {
          setDuetSource(null);
          setPresetSound(null);
          setIsCreateOpen(true);
        }}
        onToggleFollow={handleToggleFollow}
        onOpenCreatorProfile={handleOpenCreatorProfile}
        onSignInCloud={() => setIsAuthConsentOpen(true)}
        onSignOutCloud={() => void handleSignOutCloud()}
      />

      {/* Mobile Top Bar on Feed */}
      <MobileTopBar
        activeSection={activeSection}
        feedMode={effectiveFeedMode}
        unreadInboxCount={unreadInboxCount}
        onChangeFeedMode={handleChangeFeedMode}
        onOpenExplore={() => setActiveSection('explore')}
        onOpenInbox={() => setActiveSection('inbox')}
        onOpenTuner={() => setIsTunerOpen(true)}
      />

      {/* Mobile Quick Search, Language & Inbox Triggers on non-feed/non-live screens */}
      {activeSection !== 'feed' && activeSection !== 'following' && activeSection !== 'live' && (
        <div className="lg:hidden fixed top-3 end-3 z-30 flex items-center gap-2">
          <LanguageSwitcher compact />
          <button
            type="button"
            onClick={() => setActiveSection('explore')}
            aria-label={t('navExplore')}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#14161D]/90 text-white backdrop-blur-md"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('inbox')}
            aria-label={t('navInbox')}
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#14161D]/90 text-white backdrop-blur-md"
          >
            <Inbox className="h-4 w-4" />
            {unreadInboxCount > 0 && (
              <span className="absolute top-2 end-2 h-2 w-2 rounded-full bg-[#FF2D55]" />
            )}
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col">
        {(activeSection === 'feed' || activeSection === 'following') && (
          <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[1fr_320px] xl:grid-cols-[1fr_340px]">
            {/* Center Video Stage */}
            <div
              onWheel={(e) => {
                if (Math.abs(e.deltaY) < 28) return;
                const now = Date.now();
                if (now - wheelLockRef.current < 450) return;
                wheelLockRef.current = now;
                if (e.deltaY > 0) goNext();
                else goPrev();
              }}
              className="flex h-[calc(100dvh-3.5rem)] lg:h-auto flex-col items-center justify-center lg:px-6 lg:py-4"
            >
              {/* Mobile Stories Strip on Following Tab */}
              {activeSection === 'following' && (
                <div className="lg:hidden shrink-0 w-full border-b border-white/10 bg-[#0E1015] px-3 pt-12 pb-1.5">
                  <StoriesStrip
                    stories={socialState.stories}
                    creators={socialState.creators}
                    currentUser={socialState.currentUser}
                    onSelectStory={handleSelectStory}
                    onAddStory={() => setIsCreateStoryOpen(true)}
                    compact
                  />
                </div>
              )}

              {/* Desktop Feed Mode Switcher + Feed Tuner */}
              <div className="hidden lg:flex w-full max-w-[500px] items-center justify-between pb-3">
                <div
                  className="flex items-center gap-2 rounded-xl bg-[#14161D] p-1 border border-white/10"
                  role="tablist"
                  aria-label="تبديل الخلاصة"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveFeedMode === 'forYou'}
                    onClick={() => handleChangeFeedMode('forYou')}
                    className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      effectiveFeedMode === 'forYou'
                        ? 'bg-[#FF2D55] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t('forYou')}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveFeedMode === 'following'}
                    onClick={() => handleChangeFeedMode('following')}
                    className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      effectiveFeedMode === 'following'
                        ? 'bg-[#FF2D55] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t('navFollowing')}
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsTunerOpen(true)}
                    className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#14161D] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-[#FF2D55]" />
                    <span>{t('customize')}</span>
                  </button>

                  <span dir="ltr" className="text-xs text-slate-400 tabular-nums">
                    {feedPosts.length > 0
                      ? `${currentIndex + 1} / ${feedPosts.length}`
                      : '0 / 0'}
                  </span>
                </div>
              </div>

              {activePost ? (
                <ReelPlayer
                  post={activePost}
                  duetSourcePost={duetSourcePostForActive}
                  creator={activeCreator}
                  collections={socialState.collections}
                  isOwnPost={activePost.creatorId === socialState.currentUser.id}
                  hasPrev={currentIndex > 0}
                  hasNext={currentIndex < feedPosts.length - 1}
                  isMuted={isMuted}
                  autoScroll={autoScroll}
                  hasTopStrip={activeSection === 'following'}
                  onToggleMute={() => setIsMuted((m) => !m)}
                  onToggleAutoScroll={() => setAutoScroll((a) => !a)}
                  onPrev={goPrev}
                  onNext={goNext}
                  onToggleLike={handleToggleLike}
                  onDoubleTapLike={handleDoubleTapLike}
                  onToggleBookmark={handleToggleBookmark}
                  onTogglePostInCollection={(colId, postId) =>
                    setSocialState((prev) => ({
                      ...prev,
                      collections: togglePostInCollection(prev.collections, colId, postId),
                    }))
                  }
                  onOpenComments={(id) => setCommentsPostId(id)}
                  onOpenShare={(id) => setSharePostId(id)}
                  onOpenGift={(id) => setGiftPostId(id)}
                  onStartDuet={handleStartDuet}
                  onToggleFollow={handleToggleFollow}
                  onSelectHashtag={handleSelectHashtag}
                  onOpenCreatorProfile={handleOpenCreatorProfile}
                  onOpenSound={(title) => setActiveSoundTitle(title)}
                  onReportPost={(post, creator) =>
                    setReportTarget({
                      targetType: 'post',
                      targetId: post.id,
                      targetLabel: post.caption,
                      targetUserId: post.creatorId,
                      targetUserName: creator.name,
                    })
                  }
                  onPostView={(postId) => trackPostSignal(postId, 'view')}
                  onPostComplete={(postId) => trackPostSignal(postId, 'complete')}
                  onPostQuickSkip={(postId) => trackPostSignal(postId, 'quick_skip')}
                />
              ) : (
                <div className="mx-auto my-auto max-w-sm rounded-3xl border border-white/10 bg-[#14161D] p-8 text-center space-y-3">
                  <p className="text-base font-bold text-white">
                    لا توجد مقاطع مطابقة لإعداداتك الحالية
                  </p>
                  <p className="text-xs leading-relaxed text-slate-400">
                    يمكنك تعديل فلاتر الخوارزمية أو الانتقال إلى خلاصة «لك» لاكتشاف أحدث المقاطع.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSocialState((prev) => ({
                        ...prev,
                        algorithmPrefs: { boostedCategories: [], mutedCategories: [] },
                      }));
                      handleChangeFeedMode('forYou');
                    }}
                    className="rounded-xl bg-[#FF2D55] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#e6264b]"
                  >
                    عرض كل المقاطع
                  </button>
                </div>
              )}
            </div>

            {/* Desktop Context Panel */}
            <aside
              aria-label={t('trendingNow')}
              className="hidden lg:flex flex-col gap-5 border-s border-white/10 bg-[#0E1015] p-6 overflow-y-auto"
            >
              <button
                type="button"
                onClick={() => setActiveSection('explore')}
                className="flex h-11 w-full items-center gap-2.5 rounded-xl border border-white/10 bg-[#14161D] px-3.5 text-sm text-slate-400 hover:border-white/20 hover:text-white transition-colors"
              >
                <Search className="h-4 w-4" />
                <span>{t('searchNabd')}</span>
              </button>

              {/* 70/30 Net Creator Economy Quick Banner */}
              <button
                type="button"
                onClick={() => setActiveSection('live')}
                className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-start hover:bg-emerald-500/15 transition-colors space-y-1"
              >
                <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                  <span>{t('creatorEconomyTitle')}</span>
                  <Coins className="h-4 w-4 text-amber-300" />
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  {t('creatorEconomyDesc')}
                </p>
              </button>

              <div className="space-y-3">
                <h2 className="text-xs font-semibold text-slate-400">
                  {t('storiesTitle')}
                </h2>
                <StoriesStrip
                  stories={socialState.stories}
                  creators={socialState.creators}
                  currentUser={socialState.currentUser}
                  onSelectStory={handleSelectStory}
                  onAddStory={() => setIsCreateStoryOpen(true)}
                />
              </div>

              <div className="space-y-3 border-t border-white/10 pt-5">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-[#FF2D55]" />
                  <h2 className="text-sm font-bold text-white">{t('trendingNow')}</h2>
                </div>
                <ul className="divide-y divide-white/10">
                  {TRENDING_TOPICS.map((topic, idx) => (
                    <li key={topic.tag}>
                      <button
                        type="button"
                        onClick={() => handleSelectHashtag(topic.tag.replace(/_/g, ' '))}
                        className="flex w-full items-center justify-between py-2.5 text-start hover:text-[#FF2D55] transition-colors group"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-100 group-hover:text-[#FF2D55]">
                            <span className="tabular-nums">0{idx + 1}.</span>{' '}
                            <bdi dir="auto">#{topic.tag}</bdi>
                          </p>
                          <p className="text-xs text-slate-400">
                            <bdi dir="auto">{topic.category}</bdi>
                          </p>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400 tabular-nums">
                          <bdi dir="auto">{topic.viewsLabel}</bdi>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 border-t border-white/10 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Music2 className="h-4 w-4 text-sky-400" />
                    <h2 className="text-sm font-bold text-white">{t('trendingSounds')}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSoundLibraryOpen(true)}
                    className="text-[11px] font-semibold text-[#FF2D55] hover:underline whitespace-nowrap"
                  >
                    {t('soundLibrary')}
                  </button>
                </div>
                <ul className="space-y-2">
                  {socialState.posts.slice(0, 3).map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => setActiveSoundTitle(p.soundTitle)}
                        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#14161D] px-3 py-2 text-start hover:border-white/20 transition-colors"
                      >
                        <span className="truncate text-xs font-medium text-slate-200">
                          {p.soundTitle}
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-400 tabular-nums">
                          {formatCompactCount(p.viewsCount)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        )}

        <Suspense
          fallback={
            <div className="flex min-h-[50dvh] items-center justify-center px-6 py-16 text-sm text-slate-400">
              <div className="flex items-center gap-3">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-[#FF2D55]" />
                <span>{t('loadingView')}</span>
              </div>
            </div>
          }
        >
        {activeSection === 'explore' && (
          <ExploreView
            posts={explorePosts}
            creators={socialState.creators}
            stories={socialState.stories}
            currentUser={socialState.currentUser}
            searchQuery={exploreSearch}
            selectedCategory={exploreCategory}
            onChangeSearch={setExploreSearch}
            onSelectCategory={setExploreCategory}
            onOpenPostInFeed={handleOpenPostInFeed}
            onToggleFollow={handleToggleFollow}
            onOpenCreatorProfile={handleOpenCreatorProfile}
            onSelectStory={handleSelectStory}
            onAddStory={() => setIsCreateStoryOpen(true)}
          />
        )}

        {activeSection === 'live' && (
          <LiveView
            rooms={visibleLiveRooms}
            creators={socialState.creators}
            currentUser={socialState.currentUser}
            viewerCoins={socialState.wallet.viewerCoins}
            onActiveRoomChange={setActiveLiveRoomId}
            onSendLiveGift={handleSendLiveGift}
            onSendChat={(roomId, text) => {
              const mod = moderateTextContent(text);
              if (!mod.allowed) return mod.message ?? 'تعذر إرسال الرسالة لمخالفة سياسات الأمان.';
              const res = addLiveChatMessage(
                socialState.liveRooms,
                roomId,
                socialState.currentUser.name,
                text
              );
              if (res.error) return res.error;
              setSocialState((prev) => ({ ...prev, liveRooms: res.rooms }));
              if (authUser) {
                void sendLiveRoomMessageToCloud({
                  roomId,
                  senderUid: authUser.uid,
                  senderName: socialState.currentUser.name,
                  text,
                });
              }
              return undefined;
            }}
            onStartOwnLive={handleStartOwnLive}
            onToggleJoinAudioSeat={(roomId, seatId) =>
              setSocialState((prev) => ({
                ...prev,
                liveRooms: toggleJoinAudioSeat(
                  prev.liveRooms,
                  roomId,
                  seatId,
                  prev.currentUser
                ),
              }))
            }
            onToggleAudioSeatMute={(roomId, seatId) =>
              setSocialState((prev) => ({
                ...prev,
                liveRooms: toggleAudioSeatMute(
                  prev.liveRooms,
                  roomId,
                  seatId,
                  prev.currentUser.id
                ),
              }))
            }
            onOpenCreatorProfile={handleOpenCreatorProfile}
            onOpenStudio={() => setActiveSection('studio')}
            initialLaunchMode={pendingLiveLaunchMode}
            onClearLaunchMode={() => setPendingLiveLaunchMode(null)}
            onReportLive={(room, hostName) =>
              setReportTarget({
                targetType: 'live',
                targetId: room.id,
                targetLabel: room.title,
                targetUserId: room.hostId,
                targetUserName: hostName,
              })
            }
            livePaused={platformState.maintenance.livePaused}
            maintenanceNotice={platformState.maintenance.notice}
            freeLaunchMode={platformState.freeLaunchMode}
            onOpenInitiative={() => setIsInitiativeOpen(true)}
            onOpenAgreement={() => setIsAgreementOpen(true)}
          />
        )}

        {activeSection === 'studio' && (
          <CreatorStudioView
            currentUser={socialState.currentUser}
            posts={socialState.posts}
            wallet={socialState.wallet}
            liveRooms={socialState.liveRooms}
            onOpenCreate={() => {
              setDuetSource(null);
              setPresetSound(null);
              setIsCreateOpen(true);
            }}
            onOpenPost={handleOpenPostInFeed}
            onUpdatePostCaption={(postId, caption) => {
              const res = updatePostCaption(
                socialState.posts,
                postId,
                socialState.currentUser.id,
                caption
              );
              if (res.error) return res.error;
              setSocialState((prev) => ({ ...prev, posts: res.posts }));
              return undefined;
            }}
            onDeletePost={(postId) => {
              setSocialState((prev) => ({
                ...prev,
                posts: deletePostById(prev.posts, postId, prev.currentUser.id),
              }));
              if (authUser) {
                void dataService.content.deletePost(postId);
              }
            }}
            onLaunchLiveMode={(mode) => {
              setPendingLiveLaunchMode(mode);
              setActiveSection('live');
            }}
            onOpenWallet={() => {
              setProfileInitialTab('wallet');
              setActiveSection('profile');
            }}
            onOpenAgreement={() => setIsAgreementOpen(true)}
            privacyControls={platformState.privacy}
            onUpdatePrivacyControls={(patch) =>
              setPlatformState((prev) => ({
                ...prev,
                privacy: { ...prev.privacy, ...patch },
              }))
            }
          />
        )}

        {activeSection === 'clubs' && (
          <ClubsView
            clubPosts={socialState.clubPosts}
            creators={socialState.creators}
            currentUser={socialState.currentUser}
            onVotePoll={(postId, optionId) => {
              const nextClubPosts = voteInClubPoll(socialState.clubPosts, postId, optionId);
              setSocialState((prev) => ({
                ...prev,
                clubPosts: nextClubPosts,
              }));
              const updated = nextClubPosts.find((cp) => cp.id === postId);
              if (authUser && updated?.poll) {
                void updateClubPostEngagementInCloud(postId, { poll: updated.poll });
              }
            }}
            onToggleLikeClub={(postId) => {
              const current = socialState.clubPosts.find((cp) => cp.id === postId);
              const nextLikes = current
                ? Math.max(0, current.likesCount + (current.isLiked ? -1 : 1))
                : 0;
              setSocialState((prev) => ({
                ...prev,
                clubPosts: prev.clubPosts.map((cp) =>
                  cp.id === postId
                    ? {
                        ...cp,
                        isLiked: !cp.isLiked,
                        likesCount: Math.max(0, cp.likesCount + (cp.isLiked ? -1 : 1)),
                      }
                    : cp
                ),
              }));
              if (authUser && current) {
                void updateClubPostEngagementInCloud(postId, { likesCount: nextLikes });
              }
            }}
            onCreateClubPost={(text, pollQuestion, pollOptions) => {
              const res = createClubPostItem(
                text,
                pollQuestion,
                pollOptions,
                socialState.currentUser
              );
              if (res.error || !res.clubPost) return res.error;
              const created = res.clubPost;
              setSocialState((prev) => ({
                ...prev,
                clubPosts: [created, ...prev.clubPosts],
              }));
              if (authUser) {
                void dataService.content.publishClubPost(created, socialState.currentUser);
              }
              return undefined;
            }}
            onOpenCreatorProfile={handleOpenCreatorProfile}
          />
        )}

        {activeSection === 'inbox' && (
          <InboxView
            notifications={socialState.notifications}
            threads={socialState.dmThreads}
            creators={socialState.creators}
            posts={socialState.posts}
            currentUser={socialState.currentUser}
            initialThreadId={activeDmThreadId}
            onActiveThreadChange={setActiveDmThreadId}
            blockedUserIds={safetyState.blockedUserIds}
            mutedUserIds={safetyState.mutedUserIds}
            dmPermission={platformState.privacy.dmPermission}
            onMarkAllRead={() => {
              const unreadIds = socialState.notifications
                .filter((n) => !n.isRead)
                .map((n) => n.id);
              setSocialState((prev) => ({
                ...prev,
                notifications: markAllNotificationsRead(prev.notifications),
              }));
              if (authUser && unreadIds.length > 0) {
                void markNotificationsReadInCloud(authUser.uid, unreadIds);
              }
            }}
            onSendDm={(threadId, text) => {
              const mod = moderateTextContent(text);
              if (!mod.allowed) return mod.message ?? 'تعذر إرسال الرسالة لمخالفة سياسات الأمان.';
              const res = sendDirectMessage(
                socialState.dmThreads,
                threadId,
                socialState.currentUser.id,
                text
              );
              if (res.error) return res.error;
              setSocialState((prev) => ({ ...prev, dmThreads: res.threads }));
              if (authUser) {
                const thread = socialState.dmThreads.find((t) => t.id === threadId);
                const recipient = thread
                  ? socialState.creators.find((c) => c.id === thread.participantCreatorId)
                  : undefined;
                if (thread && recipient) {
                  void sendDmMessageToCloud({
                    threadId,
                    senderUid: authUser.uid,
                    recipientUid: recipient.id,
                    senderName: socialState.currentUser.name,
                    recipientName: recipient.name,
                    text,
                  });
                }
              }
              return undefined;
            }}
            onOpenPost={handleOpenPostInFeed}
            onOpenCreatorProfile={handleOpenCreatorProfile}
            onReportMessage={({ messageId, messageText, senderId, senderName }) =>
              setReportTarget({
                targetType: 'message',
                targetId: messageId,
                targetLabel: messageText,
                targetUserId: senderId,
                targetUserName: senderName,
              })
            }
            onToggleMuteUser={(userId, userName) => {
              setSafetyState((prev) => ({
                ...prev,
                mutedUserIds: toggleMutedUser(prev.mutedUserIds, userId),
              }));
              recordActivity('account', `تبديل كتم المستخدم: ${userName}`, userId);
            }}
            onBlockUser={(userId, userName) => {
              setSafetyState((prev) => ({
                ...prev,
                blockedUserIds: prev.blockedUserIds.includes(userId)
                  ? prev.blockedUserIds
                  : [...prev.blockedUserIds, userId],
              }));
              recordActivity('account', `تم حظر المستخدم: ${userName}`, userId);
            }}
          />
        )}

        {activeSection === 'profile' && (
          <ProfileView
            currentUser={socialState.currentUser}
            posts={socialState.posts}
            collections={socialState.collections}
            wallet={socialState.wallet}
            canClaimDaily={canClaimDaily}
            isSignedInCloud={Boolean(authUser)}
            adminEmail={authUser?.email ?? null}
            onSignInCloud={() => setIsAuthConsentOpen(true)}
            onSignOutCloud={() => void handleSignOutCloud()}
            onOpenPost={handleOpenPostInFeed}
            onUpdateProfile={handleUpdateProfile}
            onOpenCreate={() => {
              setDuetSource(null);
              setPresetSound(null);
              setIsCreateOpen(true);
            }}
            onDeletePost={(postId) => {
              setSocialState((prev) => ({
                ...prev,
                posts: deletePostById(prev.posts, postId, prev.currentUser.id),
              }));
              if (authUser) {
                void dataService.content.deletePost(postId);
              }
            }}
            onUpdatePostCaption={(postId, caption) => {
              const res = updatePostCaption(
                socialState.posts,
                postId,
                socialState.currentUser.id,
                caption
              );
              if (res.error) return res.error;
              setSocialState((prev) => ({ ...prev, posts: res.posts }));
              return undefined;
            }}
            onCreateCollection={(name) => {
              const res = createCollectionFolder(socialState.collections, name);
              if (res.error) return res.error;
              setSocialState((prev) => ({ ...prev, collections: res.collections }));
              return undefined;
            }}
            onTogglePostInCollection={(colId, postId) =>
              setSocialState((prev) => ({
                ...prev,
                collections: togglePostInCollection(prev.collections, colId, postId),
              }))
            }
            onClaimDailyReward={() => {
              const res = claimDailyViewerReward(socialState.wallet, todayKey);
              if (res.claimed) {
                setSocialState((prev) => ({ ...prev, wallet: res.wallet }));
                if (authUser) {
                  void dataService.wallet.syncWallet(authUser.uid, res.wallet);
                }
              }
            }}
            onOpenCheckout={() => setIsCheckoutOpen(true)}
            onRequestPayout={handleRequestPayout}
            onTransitionPayout={handleTransitionPayout}
            onReviewTopUpOrder={handleReviewTopUpOrder}
            onOpenQrCard={() => setIsQrModalOpen(true)}
            onOpenBalance={() => setActiveSection('balance')}
            onOpenPromote={() => setActiveSection('promote')}
            onOpenActivity={() => setActiveSection('activity')}
            onOpenPolicies={() => setActiveSection('policies')}
            onOpenAgreement={() => setIsAgreementOpen(true)}
            initialTab={profileInitialTab}
            freeLaunchMode={platformState.freeLaunchMode}
          />
        )}

        {activeSection === 'balance' && (
          <BalanceView
            wallet={socialState.wallet}
            paymentsMode={paymentsMode}
            canClaimDaily={canClaimDaily}
            events={toolsState.balanceEvents}
            subscriptions={toolsState.subscriptions}
            promoteBalanceEgp={toolsState.promote.promoteBalanceEgp}
            onClaimDailyReward={() => {
              const res = claimDailyViewerReward(socialState.wallet, todayKey);
              if (res.claimed) {
                setSocialState((prev) => ({ ...prev, wallet: res.wallet }));
                if (authUser) {
                  void dataService.wallet.syncWallet(authUser.uid, res.wallet);
                }
                recordActivity('account', 'تم استلام المكافأة اليومية', '+50 عملة');
              }
            }}
            onClaimBalanceEvent={(eventId) => {
              const evt = toolsState.balanceEvents.find((e) => e.id === eventId);
              if (!evt || evt.claimed) return;
              setToolsState((prev) => ({
                ...prev,
                balanceEvents: prev.balanceEvents.map((e) =>
                  e.id === eventId ? { ...e, claimed: true } : e
                ),
              }));
              setSocialState((prev) => ({
                ...prev,
                wallet: topUpViewerCoins(prev.wallet, evt.rewardCoins),
              }));
              recordActivity('account', `استلام مكافأة: ${evt.title}`, `+${evt.rewardCoins} عملة`);
            }}
            onToggleSubscription={(subscriptionId) => {
              setToolsState((prev) => ({
                ...prev,
                subscriptions: prev.subscriptions.map((sub) =>
                  sub.id === subscriptionId
                    ? {
                        ...sub,
                        status: sub.status === 'active' ? 'paused' : 'active',
                        renewsAtLabel:
                          sub.status === 'active'
                            ? 'متوقف مؤقتاً'
                            : 'يتجدد شهرياً (عرض تجريبي)',
                      }
                    : sub
                ),
              }));
            }}
            onOpenCheckout={() => setIsCheckoutOpen(true)}
            onOpenWalletTab={() => {
              setProfileInitialTab('wallet');
              setActiveSection('profile');
            }}
            onOpenPromote={() => setActiveSection('promote')}
            campaigns={toolsState.promote.campaigns}
            maintenance={platformState.maintenance}
            gazaWhitelist={platformState.gazaInitiative.whitelist}
            freeLaunchMode={platformState.freeLaunchMode}
            onOpenPolicies={() => setActiveSection('policies')}
            onOpenAgreement={() => setIsAgreementOpen(true)}
          />
        )}

        {activeSection === 'activity' && (
          <ActivityCenterView
            entries={toolsState.activityLog}
            onDeleteEntry={(entryId) =>
              setToolsState((prev) => ({
                ...prev,
                activityLog: prev.activityLog.filter((item) => item.id !== entryId),
              }))
            }
            onClearCategory={(category) =>
              setToolsState((prev) => ({
                ...prev,
                activityLog: clearActivityByCategory(prev.activityLog, category),
              }))
            }
            onOpenPost={handleOpenPostInFeed}
          />
        )}

        {activeSection === 'promote' && (
          <PromoteView
            currentUser={socialState.currentUser}
            posts={socialState.posts}
            liveRooms={socialState.liveRooms}
            promoteState={toolsState.promote}
            paymentsMode={paymentsMode}
            onCreateCampaign={(campaign: PromoteCampaign, usedVoucherId?: string) => {
              setToolsState((prev) => ({
                ...prev,
                promote: {
                  ...prev.promote,
                  promoteBalanceEgp:
                    campaign.paymentMethod === 'card_fawry_demo'
                      ? Math.max(0, Number((prev.promote.promoteBalanceEgp - campaign.invoice.totalEgp).toFixed(2)))
                      : prev.promote.promoteBalanceEgp,
                  vouchers: usedVoucherId
                    ? prev.promote.vouchers.map((v) =>
                        v.id === usedVoucherId ? { ...v, used: true } : v
                      )
                    : prev.promote.vouchers,
                  campaigns: [campaign, ...prev.promote.campaigns],
                  transactions: [
                    {
                      id: `ptx_${Date.now()}`,
                      label: `حملة ${campaign.creativeTitle} — #${campaign.invoice.invoiceNumber}`,
                      amountEgp: -campaign.invoice.totalEgp,
                      kind: 'charge',
                      createdAtIso: campaign.createdAtIso,
                    },
                    ...prev.promote.transactions,
                  ],
                },
              }));
              recordActivity(
                'ads',
                `إنشاء حملة ترويج (${campaign.invoice.invoiceNumber})`,
                `${campaign.creativeTitle} · ${campaign.invoice.totalEgp.toFixed(2)} ج.م · ${campaign.maskedPaymentRef}`
              );
            }}
            onUpdateCampaignStatus={(campaignId: string, nextStatus: PromoteOrderStatus) => {
              setToolsState((prev) => ({
                ...prev,
                promote: {
                  ...prev.promote,
                  campaigns: prev.promote.campaigns.map((c) =>
                    c.id === campaignId
                      ? {
                          ...c,
                          status: nextStatus,
                          invoice: {
                            ...c.invoice,
                            status: nextStatus === 'closed' ? 'closed' : 'demo_paid',
                          },
                        }
                      : c
                  ),
                },
              }));
              recordActivity('ads', 'تحديث حالة حملة ترويج', `الحالة الجديدة: ${nextStatus}`);
            }}
            onClaimPromoteReward={() => {
              setToolsState((prev) => ({
                ...prev,
                promote: {
                  ...prev.promote,
                  rewardsPoints: prev.promote.rewardsPoints + 20,
                },
              }));
              recordActivity('ads', 'استلام مكافأة ترويج', '+20 نقطة مكافآت');
            }}
          />
        )}

        {activeSection === 'policies' && (
          <PoliciesSafetyView
            creators={socialState.creators}
            blockedUserIds={safetyState.blockedUserIds}
            mutedUserIds={safetyState.mutedUserIds}
            reports={safetyState.reports}
            acceptedTermsAtIso={safetyState.acceptedTermsAtIso}
            onAcceptTerms={() => {
              setSafetyState((prev) => ({
                ...prev,
                acceptedTermsAtIso: new Date().toISOString(),
              }));
              recordActivity('account', 'الموافقة على شروط الاستخدام وإرشادات المجتمع');
            }}
            onUnblockUser={(userId) => {
              setSafetyState((prev) => ({
                ...prev,
                blockedUserIds: prev.blockedUserIds.filter((id) => id !== userId),
              }));
              recordActivity('account', 'إلغاء حظر مستخدم', userId);
            }}
            onUnmuteUser={(userId) => {
              setSafetyState((prev) => ({
                ...prev,
                mutedUserIds: prev.mutedUserIds.filter((id) => id !== userId),
              }));
              recordActivity('account', 'إلغاء كتم مستخدم', userId);
            }}
            onDeleteAccount={() => {
              const uidToDelete = authUser?.uid;
              setDeleteNotice(null);
              if (uidToDelete) {
                void deleteCloudAccountPersonalData(uidToDelete).then((result) => {
                  if (result.requiresRecentLogin) {
                    setDeleteNotice(
                      'تم حذف بيانات الملف الشخصي من السحابة وإخراجك بنجاح. لحذف حساب Google بالكامل من المصادقة يلزم تسجيل الدخول مجدداً ثم إعادة التأكيد.'
                    );
                  } else if (result.authDeleted) {
                    setDeleteNotice('تم حذف بيانات الملف الشخصي وحساب المصادقة من السحابة بنجاح.');
                  }
                  void handleSignOutCloud();
                });
              }
              setSocialState((prev) => ({
                ...prev,
                currentUser: {
                  ...prev.currentUser,
                  name: 'حساب محذوف',
                  handle: `deleted_${Date.now().toString(36)}`,
                  bio: '',
                  avatarUrl: undefined,
                  avatarMonogram: '×',
                },
                dmThreads: [],
                notifications: [],
                collections: [],
                // Financial audit records (wallet.transactions, payouts, topUpOrders) are preserved for anti-fraud compliance
              }));
              setSafetyState((prev) => ({
                ...prev,
                accountDeleted: true,
                deletedAtIso: new Date().toISOString(),
              }));
              recordActivity('account', 'تم تنفيذ طلب حذف الحساب ومسح البيانات الشخصية');
            }}
            privacyControls={platformState.privacy}
            onUpdatePrivacyControls={(patch) =>
              setPlatformState((prev) => ({
                ...prev,
                privacy: { ...prev.privacy, ...patch },
              }))
            }
            userEmail={authUser?.email ?? null}
            emailVerified={Boolean(auth.currentUser?.emailVerified)}
            onSendEmailVerification={async () => {
              if (!auth.currentUser) {
                return 'يرجى تسجيل الدخول السحابي أولاً لتأكيد بريدك الإلكتروني.';
              }
              try {
                await sendEmailVerification(auth.currentUser);
                return 'تم إرسال رابط تأكيد البريد الإلكتروني بنجاح.';
              } catch {
                return 'تعذر إرسال رابط التأكيد الآن. يرجى المحاولة لاحقاً.';
              }
            }}
            onSendPasswordReset={async () => {
              const targetEmail = auth.currentUser?.email;
              if (!targetEmail) {
                return 'يرجى تسجيل الدخول بحساب بريد إلكتروني لإعادة تعيين كلمة المرور.';
              }
              try {
                await sendPasswordResetEmail(auth, targetEmail);
                return 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.';
              } catch {
                return 'هذا الحساب يستخدم تسجيل دخول Google أو تعذر الإرسال حالياً.';
              }
            }}
            onSignOutAllDevices={async () => {
              if (!auth.currentUser) {
                return 'أنت غير مسجل دخول سحابي حالياً.';
              }
              try {
                await handleSignOutCloud();
                return 'تم تسجيل الخروج من هذا الجهاز بنجاح.';
              } catch {
                return 'تعذر إتمام تسجيل الخروج حالياً.';
              }
            }}
            pushEnabled={platformState.pushEnabled}
            onTogglePush={async () => {
              if (platformState.pushEnabled) {
                setPlatformState((prev) => ({ ...prev, pushEnabled: false }));
                return;
              }
              const info = getPushSupportInfo();
              if (!info.supported) return;
              const perm = await requestPushPermission();
              if (perm === 'granted') {
                setPlatformState((prev) => ({ ...prev, pushEnabled: true }));
                void showLocalPushNotification(
                  'نبض | Nabd',
                  'تم تفعيل إشعارات المتصفح لتنبيهات الرسائل والطلبات.'
                );
              }
            }}
            onOpenSupport={() => {
              setSupportInitialCategory('technical');
              setActiveSection('support');
            }}
          />
        )}

        {activeSection === 'support' && (
          <SupportCenterView
            tickets={platformState.supportTickets}
            initialCategory={supportInitialCategory}
            isBanAppealContext={isCurrentUserBanned}
            onCreateTicket={(input) => {
              const res = createSupportTicket({
                ...input,
                userName: socialState.currentUser.name,
                userHandle: socialState.currentUser.handle,
                userEmail: authUser?.email ?? undefined,
              });
              if (res.ticket) {
                setPlatformState((prev) => ({
                  ...prev,
                  supportTickets: [res.ticket!, ...prev.supportTickets],
                }));
                recordActivity(
                  'account',
                  `تذكرة دعم جديدة (${res.ticket.referenceCode})`,
                  res.ticket.subject
                );
                if (platformState.pushEnabled) {
                  void showLocalPushNotification(
                    'تم استلام تذكرة الدعم',
                    `الرقم المرجعي: ${res.ticket.referenceCode}`
                  );
                }
              }
              return res;
            }}
          />
        )}

        {activeSection === 'admin' && (
          <AdminDashboardView
            currentUser={socialState.currentUser}
            creators={socialState.creators}
            posts={socialState.posts}
            liveRooms={socialState.liveRooms}
            wallet={socialState.wallet}
            campaigns={toolsState.promote.campaigns}
            audioTracks={allAudioTracks}
            audioCatalogMode={audioCatalogMode}
            paymentsMode={paymentsMode}
            isSignedInCloud={Boolean(authUser)}
            adminEmail={authUser?.email ?? null}
            safetyReports={safetyState.reports}
            moderationRecords={safetyState.moderationRecords}
            onApplyPenalty={(user, category, note, linkedReportId) => {
              const actorEmail = authUser?.email ?? 'demo-admin@nabd';
              const { record, outcome } = applyPenaltyToRecord(
                safetyState.moderationRecords[user.userId],
                user,
                category,
                actorEmail,
                note
              );
              setSafetyState((prev) => ({
                ...prev,
                moderationRecords: {
                  ...prev.moderationRecords,
                  [user.userId]: record,
                },
                reports: linkedReportId
                  ? prev.reports.map((r) =>
                      r.id === linkedReportId
                        ? {
                            ...r,
                            status: outcome.allowed ? 'dismissed' : 'action_taken',
                            resolutionNote: outcome.label,
                          }
                        : r
                    )
                  : prev.reports,
              }));
              if (authUser && authUser.email?.toLowerCase() === 'krms31241@gmail.com') {
                void syncModerationRecordToCloud(record);
                if (linkedReportId) {
                  void updateSafetyReportStatusInCloud(
                    linkedReportId,
                    outcome.allowed ? 'dismissed' : 'action_taken',
                    outcome.label
                  );
                }
              }
              recordActivity('account', `قرار إدارة على ${user.userName}`, category);
            }}
            onDismissReport={(reportId, note) => {
              setSafetyState((prev) => ({
                ...prev,
                reports: prev.reports.map((r) =>
                  r.id === reportId
                    ? { ...r, status: 'dismissed', resolutionNote: note }
                    : r
                ),
              }));
              if (authUser && authUser.email?.toLowerCase() === 'krms31241@gmail.com') {
                void updateSafetyReportStatusInCloud(reportId, 'dismissed', note);
              }
            }}
            onLiftBan={(userId) => {
              const actorEmail = authUser?.email ?? 'demo-admin@nabd';
              const existing = safetyState.moderationRecords[userId];
              if (!existing) return;
              const lifted = liftBanFromRecord(existing, actorEmail);
              setSafetyState((prev) => ({
                ...prev,
                moderationRecords: {
                  ...prev.moderationRecords,
                  [userId]: lifted,
                },
              }));
              if (authUser && authUser.email?.toLowerCase() === 'krms31241@gmail.com') {
                void syncModerationRecordToCloud(lifted);
              }
              recordActivity('account', 'رفع الحظر عن مستخدم من لوحة الإدارة', userId);
            }}
            onOpenPostInFeed={handleOpenPostInFeed}
            onDeletePost={(postId) => {
              setSocialState((prev) => ({
                ...prev,
                posts: prev.posts.filter((p) => p.id !== postId),
              }));
              if (authUser) {
                void dataService.content.deletePost(postId);
              }
              recordActivity('account', 'تم حذف مقطع من لوحة الإدارة', postId);
            }}
            onEndLiveRoom={(roomId) => {
              setSocialState((prev) => ({
                ...prev,
                liveRooms: prev.liveRooms.filter((r) => r.id !== roomId),
              }));
              recordActivity('account', 'تم إنهاء غرفة بث مباشر من لوحة الإدارة', roomId);
            }}
            onUpdateCampaignStatus={(campaignId: string, nextStatus: PromoteOrderStatus) => {
              setToolsState((prev) => ({
                ...prev,
                promote: {
                  ...prev.promote,
                  campaigns: prev.promote.campaigns.map((c) =>
                    c.id === campaignId
                      ? {
                          ...c,
                          status: nextStatus,
                          invoice: {
                            ...c.invoice,
                            status: nextStatus === 'closed' ? 'closed' : 'demo_paid',
                          },
                        }
                      : c
                  ),
                },
              }));
              recordActivity('ads', 'تحديث حالة حملة ترويج', `الحالة الجديدة: ${nextStatus}`);
            }}
            onOpenSoundLibrary={() => setIsSoundLibraryOpen(true)}
            onTransitionPayout={handleTransitionPayout}
            onReviewTopUpOrder={handleReviewTopUpOrder}
            supportTickets={platformState.supportTickets}
            onTransitionSupportTicket={(ticketId, nextStatus, adminNote) => {
              setPlatformState((prev) => ({
                ...prev,
                supportTickets: transitionSupportTicketStatus(
                  prev.supportTickets,
                  ticketId,
                  nextStatus,
                  adminNote
                ),
              }));
              recordActivity('account', 'تحديث حالة تذكرة دعم من لوحة الإدارة', nextStatus);
            }}
            maintenance={platformState.maintenance}
            onUpdateMaintenance={(patch) => {
              setPlatformState((prev) => ({
                ...prev,
                maintenance: {
                  ...prev.maintenance,
                  ...patch,
                  updatedAtIso: new Date().toISOString(),
                  updatedBy: authUser?.email ?? 'demo-admin@nabd',
                },
              }));
              recordActivity('account', 'تحديث إعدادات وضع الصيانة');
            }}
            gazaWhitelist={platformState.gazaInitiative.whitelist}
            onChangeGazaWhitelist={(nextList) => {
              const prevList = platformState.gazaInitiative.whitelist;
              setPlatformState((prev) => ({
                ...prev,
                gazaInitiative: {
                  ...prev.gazaInitiative,
                  whitelist: nextList,
                },
              }));
              if (authUser && authUser.email?.toLowerCase() === 'krms31241@gmail.com') {
                const nextIds = new Set(nextList.map((o) => o.id));
                for (const org of nextList) {
                  void syncGazaWhitelistOrgToCloud(org);
                }
                for (const oldOrg of prevList) {
                  if (!nextIds.has(oldOrg.id)) {
                    void deleteGazaWhitelistOrgFromCloud(oldOrg.id);
                  }
                }
              }
              recordActivity('account', 'تحديث القائمة البيضاء لمبادرة دعم فلسطين وغزة');
            }}
            freeLaunchMode={platformState.freeLaunchMode}
            onToggleFreeLaunchMode={(enabled) => {
              setPlatformState((prev) => ({
                ...prev,
                freeLaunchMode: enabled,
              }));
              recordActivity(
                'account',
                enabled
                  ? 'تفعيل وضع الإطلاق المجاني (بدون بوابة دفع)'
                  : 'إيقاف وضع الإطلاق المجاني والعودة للوضع القياسي'
              );
            }}
          />
        )}
        </Suspense>
      </main>

      {/* Mobile Bottom Navigation */}
      <MobileBottomBar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onOpenCreate={() => {
          setDuetSource(null);
          setPresetSound(null);
          setIsCreateOpen(true);
        }}
      />

      {/* Interactive Modals & Drawers */}
      <CommentsDrawer
        post={commentsPost}
        blockedUserIds={safetyState.blockedUserIds}
        mutedUserIds={safetyState.mutedUserIds}
        onClose={() => setCommentsPostId(null)}
        onAddComment={handleAddComment}
        onAddReply={handleAddReply}
        onTogglePinComment={handleTogglePinComment}
        onToggleCommentLike={handleToggleCommentLike}
        onOpenCreatorProfile={handleOpenCreatorProfile}
        onReportComment={(post, cmt) =>
          setReportTarget({
            targetType: 'comment',
            targetId: cmt.id,
            targetLabel: cmt.text,
            targetUserId: cmt.authorId,
            targetUserName: cmt.authorName,
          })
        }
      />

      <ReportBlockModal
        target={reportTarget}
        isAlreadyBlocked={
          reportTarget
            ? safetyState.blockedUserIds.includes(reportTarget.targetUserId)
            : false
        }
        isAlreadyMuted={
          reportTarget
            ? safetyState.mutedUserIds.includes(reportTarget.targetUserId)
            : false
        }
        onClose={() => setReportTarget(null)}
        onSubmitReport={({ target, category, note }) => {
          const rep = createSafetyReport({
            targetType: target.targetType,
            targetId: target.targetId,
            targetLabel: target.targetLabel,
            targetUserId: target.targetUserId,
            targetUserName: target.targetUserName,
            category,
            note,
            reporterId: authUser?.uid ?? socialState.currentUser.id,
          });
          setSafetyState((prev) => ({
            ...prev,
            reports: [rep, ...prev.reports],
          }));
          if (authUser) {
            void syncSafetyReportToCloud(rep);
          }
          recordActivity('account', `إرسال بلاغ: ${target.targetLabel}`, category);
        }}
        onBlockUser={(userId, userName) => {
          const nextBlocked = safetyState.blockedUserIds.includes(userId)
            ? safetyState.blockedUserIds
            : [...safetyState.blockedUserIds, userId];
          setSafetyState((prev) => ({
            ...prev,
            blockedUserIds: nextBlocked,
          }));
          if (authUser) {
            void syncUserSafetyPrefsToCloud(authUser.uid, {
              blockedUserIds: nextBlocked,
              mutedUserIds: safetyState.mutedUserIds,
              acceptedTermsAtIso: safetyState.acceptedTermsAtIso,
            });
          }
          recordActivity('account', `تم حظر المستخدم: ${userName}`);
        }}
        onMuteUser={(userId, userName) => {
          const nextMuted = toggleMutedUser(safetyState.mutedUserIds, userId);
          setSafetyState((prev) => ({
            ...prev,
            mutedUserIds: nextMuted,
          }));
          if (authUser) {
            void syncUserSafetyPrefsToCloud(authUser.uid, {
              blockedUserIds: safetyState.blockedUserIds,
              mutedUserIds: nextMuted,
              acceptedTermsAtIso: safetyState.acceptedTermsAtIso,
            });
          }
          recordActivity('account', `تبديل كتم المستخدم: ${userName}`);
        }}
      />

      <AuthConsentModal
        open={isAuthConsentOpen}
        onClose={() => setIsAuthConsentOpen(false)}
        onOpenFullPolicies={() => setActiveSection('policies')}
        onConfirmSignIn={() => {
          setSafetyState((prev) => ({
            ...prev,
            acceptedTermsAtIso: new Date().toISOString(),
          }));
          void handleSignInCloud();
        }}
      />

      {isCurrentUserBanned &&
        currentUserModRecord?.activeBan &&
        activeSection !== 'policies' &&
        activeSection !== 'support' &&
        activeSection !== 'admin' && (
          <BanScreen
            ban={currentUserModRecord.activeBan}
            userName={socialState.currentUser.name}
            strikeCount={currentUserModRecord.violationCount ?? currentUserModRecord.strikeCount}
            isIslamicInsultBan={currentUserModRecord.isIslamicInsultBan}
            onSignOut={() => {
              void handleSignOutCloud();
              setActiveSection('policies');
            }}
            onViewPolicies={() => setActiveSection('policies')}
            onOpenSupport={() => {
              setSupportInitialCategory('ban_appeal');
              setActiveSection('support');
            }}
            onOpenAdminDemo={
              paymentsMode === 'demo' ? () => setActiveSection('admin') : undefined
            }
          />
        )}

      {safetyState.accountDeleted && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تم حذف الحساب"
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#0B0C10]/95 p-4 backdrop-blur-md"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#14161D] p-6 text-center space-y-4">
            <h1 className="text-xl font-bold text-white">تم حذف حسابك بنجاح</h1>
            <p className="text-xs leading-relaxed text-slate-300">
              {deleteNotice ??
                'تم مسح بيانات الحساب الشخصية وفقاً لسياسة الخصوصية، مع الاحتفاظ بسجلات التدقيق المالي الضرورية فقط.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setDeleteNotice(null);
                setSafetyState((prev) => ({ ...prev, accountDeleted: false }));
                setSocialState(loadPersistedState(INITIAL_SOCIAL_STATE));
                setActiveSection('feed');
              }}
              className="rounded-xl bg-[#FF2D55] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#e6264b]"
            >
              إنشاء حساب جديد (وضع التجربة)
            </button>
          </div>
        </div>
      )}

      <ShareModal
        post={sharePost}
        creators={socialState.creators}
        onClose={() => setSharePostId(null)}
        onToggleRepost={handleToggleRepost}
        onSendPostToCreator={(creatorId, postId) => {
          const res = sendOrCreateDmForCreator(
            socialState.dmThreads,
            creatorId,
            socialState.currentUser.id,
            'شاهد هذا المقطع على نبض!',
            { sharedPostId: postId }
          );
          setSocialState((prev) => ({ ...prev, dmThreads: res.threads }));
        }}
      />

      <GiftModal
        isOpen={Boolean(giftPost || giftDirectCreator)}
        recipientName={giftRecipient.name}
        contextLabel={
          giftPost
            ? 'دعم مباشر على المقطع (70% للمبدع من الصافي بعد الرسوم)'
            : 'دعم مباشر للمبدع (70% للمبدع من الصافي بعد الرسوم)'
        }
        viewerCoins={socialState.wallet.viewerCoins}
        canClaimDaily={canClaimDaily}
        onClose={() => {
          setGiftPostId(null);
          setGiftCreatorId(null);
        }}
        onSendGift={(gift) =>
          giftPost
            ? handleSendReelGift(giftPost.id, gift)
            : giftDirectCreator
            ? handleSendDirectCreatorGift(giftDirectCreator.id, gift)
            : undefined
        }
        onClaimDaily={() => {
          const res = claimDailyViewerReward(socialState.wallet, todayKey);
          if (res.claimed) {
            setSocialState((prev) => ({ ...prev, wallet: res.wallet }));
            if (authUser) {
              void dataService.wallet.syncWallet(authUser.uid, res.wallet);
            }
          }
        }}
        onOpenCheckout={() => setIsCheckoutOpen(true)}
        freeLaunchMode={platformState.freeLaunchMode}
        onOpenInitiative={() => setIsInitiativeOpen(true)}
        onOpenAgreement={() => setIsAgreementOpen(true)}
      />

      <CreatorAgreementModal
        isOpen={isAgreementOpen}
        onClose={() => setIsAgreementOpen(false)}
      />

      <PalestineInitiativeModal
        isOpen={isInitiativeOpen}
        whitelist={platformState.gazaInitiative.whitelist}
        paymentsMode={paymentsMode}
        onClose={() => setIsInitiativeOpen(false)}
      />

      <CoinCheckoutModal
        isOpen={isCheckoutOpen}
        viewerCoins={socialState.wallet.viewerCoins}
        getAuthToken={dataService.auth.getIdToken}
        onClose={() => setIsCheckoutOpen(false)}
        onOpenReviewQueue={() => {
          setProfileInitialTab('wallet');
          setActiveSection('profile');
        }}
        maintenancePaused={platformState.maintenance.topupsPaused}
        maintenanceNotice={platformState.maintenance.notice}
        freeLaunchMode={platformState.freeLaunchMode}
        onPendingOrderCreated={(payload) => {
          const pendingRes = recordPendingTopUpOrder(socialState.wallet, {
            ownerUid: authUser?.uid,
            method: payload.method,
            amountCoins: payload.coins,
            amountEgp: payload.amountEgp,
            maskedTarget: payload.maskedTarget,
            receiptRef: payload.receiptRef,
            referenceCode: payload.referenceCode,
          });
          setSocialState((prev) => ({
            ...prev,
            wallet: pendingRes.wallet,
          }));
          if (authUser) {
            void dataService.wallet.syncWallet(authUser.uid, pendingRes.wallet);
            void dataService.payments.recordOrder(
              {
                kind: 'topup',
                method: payload.method,
                amountCoins: payload.coins,
                amountEgp: payload.amountEgp,
                maskedTarget: payload.maskedTarget,
                receiptRef: payload.receiptRef,
                referenceCode: payload.referenceCode,
                status: 'pending_review',
              },
              authUser.uid
            );
          }
        }}
        onTopUpSuccess={(payload) => {
          const updatedWallet = topUpViewerCoins(socialState.wallet, payload.coins);
          setSocialState((prev) => ({
            ...prev,
            wallet: updatedWallet,
          }));
          if (authUser) {
            void dataService.wallet.syncWallet(authUser.uid, updatedWallet);
          }
        }}
      />

      <FeedTunerModal
        isOpen={isTunerOpen}
        prefs={socialState.algorithmPrefs}
        onClose={() => setIsTunerOpen(false)}
        onChangePrefs={(nextPrefs) =>
          setSocialState((prev) => ({ ...prev, algorithmPrefs: nextPrefs }))
        }
      />

      <CreatePostModal
        isOpen={isCreateOpen}
        duetSource={duetSource}
        duetSourcePost={duetSourcePostForModal}
        presetSound={presetSound}
        availableSounds={availableSounds}
        audioTracks={allAudioTracks}
        favoriteTrackIds={soundLibState.favoriteIds}
        audioCatalogMode={audioCatalogMode}
        currentUserName={socialState.currentUser.name}
        onToggleFavoriteTrack={handleToggleFavoriteSound}
        onAddOriginalTrack={handleAddOriginalSound}
        defaultPrivacy={{
          allowDuet: platformState.privacy.defaultAllowDuet,
          allowDownload: platformState.privacy.defaultAllowDownload,
          allowRepost: platformState.privacy.defaultAllowRepost,
        }}
        onClose={() => {
          setIsCreateOpen(false);
          setDuetSource(null);
          setPresetSound(null);
        }}
        onPublish={handlePublishPost}
        onStartLive={(input) => {
          const roomId = handleStartOwnLive(input);
          setIsCreateOpen(false);
          setActiveSection('live');
          return roomId;
        }}
      />

      <CreateStoryModal
        isOpen={isCreateStoryOpen}
        onClose={() => setIsCreateStoryOpen(false)}
        onPublishStory={(input) => {
          const res = createStoryItem(socialState.stories, socialState.currentUser, input);
          if (res.error || !res.story) return res.error;
          setSocialState((prev) => ({ ...prev, stories: res.stories }));
          if (authUser) {
            void dataService.content.publishStory(res.story, socialState.currentUser);
          }
          return undefined;
        }}
      />

      <StoryViewerModal
        story={activeStory}
        creator={activeStoryCreator}
        isOwnStory={activeStory?.creatorId === socialState.currentUser.id}
        hasPrev={activeStoryIndex > 0}
        hasNext={
          activeStoryIndex >= 0 &&
          activeStoryIndex < socialState.stories.length - 1
        }
        onClose={() => setActiveStoryId(null)}
        onPrev={() => {
          if (activeStoryIndex > 0) {
            handleSelectStory(socialState.stories[activeStoryIndex - 1].id);
          }
        }}
        onNext={() => {
          if (
            activeStoryIndex >= 0 &&
            activeStoryIndex < socialState.stories.length - 1
          ) {
            handleSelectStory(socialState.stories[activeStoryIndex + 1].id);
          }
        }}
        onReplyStory={(creatorId, storyHeadline, text) => {
          const res = sendOrCreateDmForCreator(
            socialState.dmThreads,
            creatorId,
            socialState.currentUser.id,
            text,
            { storyHeadline }
          );
          setSocialState((prev) => ({ ...prev, dmThreads: res.threads }));
        }}
      />

      <CreatorProfileModal
        creator={activeProfileCreator}
        posts={socialState.posts}
        onClose={() => setActiveCreatorProfileId(null)}
        onToggleFollow={handleToggleFollow}
        onMessageCreator={handleMessageCreator}
        onOpenPost={handleOpenPostInFeed}
        onGiftPost={(postId) => setGiftPostId(postId)}
        onGiftCreator={(creatorId) => setGiftCreatorId(creatorId)}
        onOpenAgreement={() => setIsAgreementOpen(true)}
        freeLaunchMode={platformState.freeLaunchMode}
      />

      <SoundDetailModal
        soundTitle={activeSoundTitle}
        posts={socialState.posts}
        audioTracks={allAudioTracks}
        favoriteIds={soundLibState.favoriteIds}
        onToggleFavorite={handleToggleFavoriteSound}
        onClose={() => setActiveSoundTitle(null)}
        onOpenPost={handleOpenPostInFeed}
        onUseSound={(title, mood, track) => {
          setDuetSource(null);
          setPresetSound({ title, mood, track });
          setIsCreateOpen(true);
        }}
      />
      <SoundLibraryModal
        isOpen={isSoundLibraryOpen}
        tracks={allAudioTracks}
        favoriteIds={soundLibState.favoriteIds}
        catalogMode={audioCatalogMode}
        currentUserName={socialState.currentUser.name}
        initialMix={{
          soundTitle: presetSound?.title ?? '',
          soundArtist: presetSound?.track?.artist,
          soundMood: presetSound?.mood ?? 'electronic',
          soundAudioUrl: presetSound?.track?.audioUrl,
          soundLicense: presetSound?.track?.license,
          startSeconds: 0,
          musicVolume: 0.85,
          cameraVolume: 0.8,
          muteCamera: false,
        }}
        onClose={() => setIsSoundLibraryOpen(false)}
        onToggleFavorite={handleToggleFavoriteSound}
        onAddOriginalTrack={handleAddOriginalSound}
        onConfirmSelection={(mix) => {
          const matched = allAudioTracks.find((t) => t.id === mix.trackId);
          setDuetSource(null);
          setPresetSound({
            title: mix.soundTitle,
            mood: mix.soundMood,
            track: matched,
          });
          setIsCreateOpen(true);
        }}
      />
      <ProfileQrModal
        isOpen={isQrModalOpen}
        user={socialState.currentUser}
        onClose={() => setIsQrModalOpen(false)}
      />
    </div>
  );
}
