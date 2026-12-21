export type AppSection =
  | 'feed'
  | 'following'
  | 'explore'
  | 'live'
  | 'studio'
  | 'clubs'
  | 'inbox'
  | 'profile'
  | 'balance'
  | 'activity'
  | 'promote'
  | 'admin'
  | 'policies'
  | 'support';

export type FeedMode = 'forYou' | 'following';

export type ReelCategory = 'الكل' | 'سفر' | 'طعام' | 'سيارات' | 'أزياء' | 'تقنية' | 'موسيقى';

export type VisualMediaType = 'image' | 'video' | 'kinetic';

export type KineticTheme = 'aurora' | 'pulse' | 'prism' | 'noir';

export type VisualFilter =
  | 'none'
  | 'beauty'
  | 'golden'
  | 'warm'
  | 'cool'
  | 'dreamy'
  | 'retro'
  | 'cyber'
  | 'noir'
  | 'vivid';

export type ArLensId =
  | 'none'
  | 'puppy'
  | 'cat'
  | 'sunglasses'
  | 'crown'
  | 'butterfly'
  | 'blush_hearts'
  | 'neon_visor'
  | 'sparkles'
  | 'retro_vhs';

export interface ArLensMeta {
  id: ArLensId;
  label: string;
  category: 'face' | 'glam' | 'mood';
  accent: string;
  defaultFilter?: VisualFilter;
}

export interface TextOverlay {
  text: string;
  color: string;
  position: 'top' | 'center' | 'bottom';
}

export interface PinnedCard {
  title: string;
  items: string[];
}

export interface Creator {
  id: string;
  name: string;
  handle: string;
  avatarUrl?: string;
  avatarMonogram: string;
  avatarAccent: string;
  bio: string;
  isVerified: boolean;
  followersCount: number;
  followingCount: number;
  totalLikesCount: number;
  isFollowing: boolean;
  supportsGazaInitiative?: boolean;
}

export interface CommentReply {
  id: string;
  authorId: string;
  authorName: string;
  authorMonogram: string;
  authorAvatarUrl?: string;
  text: string;
  createdAtLabel: string;
}

export interface CommentItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorMonogram: string;
  authorAvatarUrl?: string;
  text: string;
  createdAtLabel: string;
  likesCount: number;
  isLiked: boolean;
  isPinned?: boolean;
  replies: CommentReply[];
}

export interface ReelPost {
  id: string;
  creatorId: string;
  caption: string;
  subtitleText?: string;
  category: Exclude<ReelCategory, 'الكل'>;
  hashtags: string[];
  soundTitle: string;
  soundMood: 'ambient' | 'lofi' | 'electronic' | 'acoustic';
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
  durationSeconds: number;
  createdAtLabel: string;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  sharesCount: number;
  viewsCount: number;
  giftsReceivedCoins: number;
  isLiked: boolean;
  isBookmarked: boolean;
  isReposted: boolean;
  allowDuet?: boolean;
  allowDownload?: boolean;
  allowRepost?: boolean;
  comments: CommentItem[];
}

export interface StoryItem {
  id: string;
  creatorId: string;
  headline: string;
  caption: string;
  mediaUrl?: string;
  kineticTheme?: KineticTheme;
  timeAgo: string;
  isViewed: boolean;
}

export interface NotificationItem {
  id: string;
  type: 'like' | 'comment' | 'follow' | 'repost' | 'gift';
  actorName: string;
  actorHandle: string;
  actorMonogram: string;
  actorAvatarUrl?: string;
  targetPostId?: string;
  snippet?: string;
  timeAgo: string;
  isRead: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  handle: string;
  bio: string;
  avatarUrl?: string;
  avatarMonogram: string;
  avatarAccent: string;
  followersCount: number;
  followingCount: number;
  isVerified: boolean;
  supportsGazaInitiative?: boolean;
}

export type GiftTierId = 'starter' | 'boost' | 'elite' | 'titan' | 'royal';

export type GiftAnimationLevel =
  | 'combo'
  | 'spotlight'
  | 'showcase'
  | 'epic_takeover'
  | 'legendary_finale';

export type GiftShape =
  | 'rose'
  | 'coffee'
  | 'heart'
  | 'mic'
  | 'watch'
  | 'fireworks'
  | 'rocket'
  | 'crown'
  | 'supercar'
  | 'yacht'
  | 'jet'
  | 'whale'
  | 'palace'
  | 'lion'
  | 'dragon'
  | 'universe';

export interface GiftTierMeta {
  id: GiftTierId;
  label: string;
  rangeLabel: string;
  animationLabel: string;
  animationLevel: GiftAnimationLevel;
  accentHex: string;
}

export interface GiftItem {
  id: string;
  name: string;
  egpValue?: number;
  coins: number;
  badgeText: string;
  tierId?: GiftTierId;
  tierLabel?: string;
  animationLevel?: GiftAnimationLevel;
  shape?: GiftShape;
  tagline?: string;
}

export interface GiftTransaction {
  id: string;
  giftName: string;
  senderName?: string;
  recipientName: string;
  contextLabel: string;
  totalCoins: number;
  creatorShare: number;
  platformFee: number;
  createdAtLabel: string;
}

export type PayoutLifecycleStatus = 'pending_payout' | 'approved' | 'paid' | 'rejected';

export interface PayoutAuditEntry {
  id: string;
  payoutId: string;
  fromStatus: string;
  toStatus: string;
  actor: string;
  note: string;
  timestampIso: string;
}

export interface PayoutRecord {
  id: string;
  amountCoins: number;
  amountEgp?: number;
  method?: 'meeza' | 'etisalat_cash' | 'instapay' | 'visa_card';
  methodLabel: string;
  referenceCode?: string;
  idempotencyKey?: string;
  status?: PayoutLifecycleStatus;
  statusLabel: string;
  disbursementRef?: string;
  auditLog?: PayoutAuditEntry[];
  createdAtLabel: string;
}

export type TopUpOrderStatus =
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'completed';

export interface TopUpOrderRecord {
  id: string;
  ownerUid?: string;
  method: 'meeza' | 'etisalat_cash' | 'instapay' | 'visa_card';
  amountCoins: number;
  amountEgp: number;
  maskedTarget: string;
  receiptRef?: string;
  referenceCode: string;
  status: TopUpOrderStatus;
  createdAtLabel: string;
}

export interface PaymentOrderRecord {
  kind: 'topup' | 'payout';
  method: 'meeza' | 'etisalat_cash' | 'instapay' | 'visa_card';
  amountCoins: number;
  amountEgp: number;
  maskedTarget: string;
  receiptRef?: string;
  referenceCode: string;
  idempotencyKey?: string;
  auditLog?: PayoutAuditEntry[];
  status:
    | 'pending_review'
    | 'pending_payout'
    | 'pending'
    | 'approved'
    | 'paid'
    | 'rejected'
    | 'completed'
    | 'processing'
    | 'pending_redirect';
}

export interface WalletState {
  viewerCoins: number;
  creatorEarningsCoins: number;
  creatorWithdrawnCoins?: number;
  platformFeesCoins: number;
  lastDailyClaimDate: string | null;
  transactions: GiftTransaction[];
  payouts?: PayoutRecord[];
  topUpOrders?: TopUpOrderRecord[];
}

export interface LiveChatMessage {
  id: string;
  senderName: string;
  text: string;
  isGiftEvent?: boolean;
}

export type LiveMode = 'camera' | 'audio' | 'gaming';

export interface AudioSeat {
  id: string;
  label: string;
  userId?: string;
  name?: string;
  avatarMonogram?: string;
  avatarUrl?: string;
  avatarAccent?: string;
  isHost?: boolean;
  isMuted?: boolean;
  isSpeaking?: boolean;
}

export interface LiveSupporterEntry {
  userId: string;
  name: string;
  totalCoins: number;
  giftCount: number;
}

export interface LiveRoom {
  id: string;
  title: string;
  category: Exclude<ReelCategory, 'الكل'>;
  mode?: LiveMode;
  hostId: string;
  opponentId?: string;
  isPkBattle: boolean;
  hostScore: number;
  opponentScore: number;
  pkSecondsRemaining: number;
  viewerCount: number;
  kineticTheme: KineticTheme;
  mediaUrl?: string;
  opponentMediaUrl?: string;
  gameTitle?: string;
  resolutionLabel?: string;
  audioTopic?: string;
  audioSeats?: AudioSeat[];
  supporters?: Record<string, LiveSupporterEntry>;
  chatMessages: LiveChatMessage[];
}

export interface DirectMessage {
  id: string;
  senderId: string;
  text: string;
  sharedPostId?: string;
  storyHeadline?: string;
  timeLabel: string;
}

export interface DirectMessageThread {
  id: string;
  participantCreatorId: string;
  unreadCount: number;
  messages: DirectMessage[];
}

export interface ClubPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface ClubPost {
  id: string;
  creatorId: string;
  text: string;
  createdAtLabel: string;
  likesCount: number;
  isLiked: boolean;
  poll?: {
    question: string;
    votedOptionId: string | null;
    options: ClubPollOption[];
  };
}

export interface BookmarkCollection {
  id: string;
  name: string;
  postIds: string[];
}

export interface AlgorithmPreferences {
  boostedCategories: Array<Exclude<ReelCategory, 'الكل'>>;
  mutedCategories: Array<Exclude<ReelCategory, 'الكل'>>;
}

export interface PersistedSocialState {
  posts: ReelPost[];
  creators: Creator[];
  stories: StoryItem[];
  notifications: NotificationItem[];
  currentUser: UserProfile;
  wallet: WalletState;
  liveRooms: LiveRoom[];
  dmThreads: DirectMessageThread[];
  clubPosts: ClubPost[];
  collections: BookmarkCollection[];
  algorithmPrefs: AlgorithmPreferences;
}
