import type {
  ClubPost,
  LiveRoom,
  PaymentOrderRecord,
  PayoutAuditEntry,
  ReelPost,
  StoryItem,
  UserProfile,
  WalletState,
} from '../types/social';
import type { ToolsPersistedState } from '../types/creatorTools';
import { safeLoadToolsState, safeSaveToolsState } from '../utils/creatorToolsEngine';

export type DataProviderId = 'firebase' | 'supabase';

export type UnsubscribeFn = () => void;

export interface AuthSessionUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface DataEnvConfig {
  VITE_DATA_PROVIDER?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}

export interface AdminPaymentOrderSummary {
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

export interface AuthRepository {
  subscribeAuthState(onChange: (user: AuthSessionUser | null) => void): UnsubscribeFn;
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
  getIdToken(): Promise<string | null>;
}

export interface ProfileRepository {
  ensureProfileAndWallet(
    user: AuthSessionUser,
    fallbackProfile: UserProfile,
    fallbackWallet: WalletState
  ): Promise<{ profile: UserProfile; wallet: WalletState }>;
  updateProfile(
    uid: string,
    updates: { name: string; handle: string; bio: string }
  ): Promise<void>;
}

export interface WalletRepository {
  syncWallet(uid: string, wallet: WalletState): Promise<void>;
}

export interface PaymentsRepository {
  recordOrder(order: PaymentOrderRecord, uid: string): Promise<void>;
  reviewTopUpOrder(
    referenceCode: string,
    decision: 'approved' | 'rejected',
    reviewerEmail: string
  ): Promise<void>;
  transitionPayoutOrder(
    referenceCode: string,
    nextStatus: 'approved' | 'paid' | 'rejected',
    reviewerEmail: string,
    auditLog?: PayoutAuditEntry[],
    disbursementRef?: string
  ): Promise<void>;
  fetchAdminOrders(): Promise<AdminPaymentOrderSummary[]>;
}

export interface ContentRepository {
  publishPost(post: ReelPost, profile: UserProfile): Promise<void>;
  deletePost(postId: string): Promise<void>;
  publishStory(story: StoryItem, profile: UserProfile): Promise<void>;
  publishClubPost(clubPost: ClubPost, profile: UserProfile): Promise<void>;
  publishLiveRoom(
    room: LiveRoom,
    profile: UserProfile,
    opponentName?: string
  ): Promise<void>;
  subscribePublicPosts(onPosts: (posts: ReelPost[]) => void): UnsubscribeFn;
  subscribePublicStories(onStories: (stories: StoryItem[]) => void): UnsubscribeFn;
  subscribePublicLiveRooms(onRooms: (rooms: LiveRoom[]) => void): UnsubscribeFn;
}

export interface ToolsRepository {
  loadState(): ToolsPersistedState;
  saveState(state: ToolsPersistedState): void;
  fetchPaymentsMode(): Promise<'demo' | 'live'>;
}

export interface DataRepository {
  readonly providerId: DataProviderId;
  readonly auth: AuthRepository;
  readonly profile: ProfileRepository;
  readonly wallet: WalletRepository;
  readonly payments: PaymentsRepository;
  readonly content: ContentRepository;
  readonly tools: ToolsRepository;
}

export function createLocalToolsRepository(): ToolsRepository {
  return {
    loadState: () => safeLoadToolsState(),
    saveState: (state) => safeSaveToolsState(state),
    fetchPaymentsMode: async () => {
      try {
        const res = await fetch('/api/payments/config');
        if (!res.ok) return 'demo';
        const data = (await res.json()) as { paymentsMode?: string };
        return data.paymentsMode === 'live' ? 'live' : 'demo';
      } catch {
        return 'demo';
      }
    },
  };
}

function readRuntimeEnv(): DataEnvConfig {
  const metaEnv = (import.meta as ImportMeta & { env?: DataEnvConfig }).env;
  return metaEnv ?? {};
}

export function resolveDataProviderId(env: DataEnvConfig = readRuntimeEnv()): DataProviderId {
  const requested = (env.VITE_DATA_PROVIDER ?? '').trim().toLowerCase();
  const hasSupabaseUrl = Boolean((env.VITE_SUPABASE_URL ?? '').trim());
  const hasSupabaseKey = Boolean((env.VITE_SUPABASE_ANON_KEY ?? '').trim());

  if (requested === 'supabase' && hasSupabaseUrl && hasSupabaseKey) {
    return 'supabase';
  }
  return 'firebase';
}

function createUnregisteredFallbackRepository(): DataRepository {
  return {
    providerId: 'firebase',
    auth: {
      subscribeAuthState: (onChange) => {
        onChange(null);
        return () => {};
      },
      signInWithGoogle: async () => {},
      signOut: async () => {},
      getIdToken: async () => null,
    },
    profile: {
      ensureProfileAndWallet: async (_user, fallbackProfile, fallbackWallet) => ({
        profile: fallbackProfile,
        wallet: fallbackWallet,
      }),
      updateProfile: async () => {},
    },
    wallet: {
      syncWallet: async () => {},
    },
    payments: {
      recordOrder: async () => {},
      reviewTopUpOrder: async () => {},
      transitionPayoutOrder: async () => {},
      fetchAdminOrders: async () => [],
    },
    content: {
      publishPost: async () => {},
      deletePost: async () => {},
      publishStory: async () => {},
      publishClubPost: async () => {},
      publishLiveRoom: async () => {},
      subscribePublicPosts: () => () => {},
      subscribePublicStories: () => () => {},
      subscribePublicLiveRooms: () => () => {},
    },
    tools: createLocalToolsRepository(),
  };
}

let activeRepository: DataRepository | null = null;
const fallbackRepository = createUnregisteredFallbackRepository();

export function registerDataRepository(repository: DataRepository): void {
  activeRepository = repository;
}

export function resetDataRepositoryForTests(): void {
  activeRepository = null;
}

export function getDataService(): DataRepository {
  return activeRepository ?? fallbackRepository;
}

export const dataService: DataRepository = {
  get providerId() {
    return getDataService().providerId;
  },
  auth: {
    subscribeAuthState: (onChange) => getDataService().auth.subscribeAuthState(onChange),
    signInWithGoogle: () => getDataService().auth.signInWithGoogle(),
    signOut: () => getDataService().auth.signOut(),
    getIdToken: () => getDataService().auth.getIdToken(),
  },
  profile: {
    ensureProfileAndWallet: (user, fallbackProfile, fallbackWallet) =>
      getDataService().profile.ensureProfileAndWallet(user, fallbackProfile, fallbackWallet),
    updateProfile: (uid, updates) => getDataService().profile.updateProfile(uid, updates),
  },
  wallet: {
    syncWallet: (uid, wallet) => getDataService().wallet.syncWallet(uid, wallet),
  },
  payments: {
    recordOrder: (order, uid) => getDataService().payments.recordOrder(order, uid),
    reviewTopUpOrder: (referenceCode, decision, reviewerEmail) =>
      getDataService().payments.reviewTopUpOrder(referenceCode, decision, reviewerEmail),
    transitionPayoutOrder: (
      referenceCode,
      nextStatus,
      reviewerEmail,
      auditLog,
      disbursementRef
    ) =>
      getDataService().payments.transitionPayoutOrder(
        referenceCode,
        nextStatus,
        reviewerEmail,
        auditLog,
        disbursementRef
      ),
    fetchAdminOrders: () => getDataService().payments.fetchAdminOrders(),
  },
  content: {
    publishPost: (post, profile) => getDataService().content.publishPost(post, profile),
    deletePost: (postId) => getDataService().content.deletePost(postId),
    publishStory: (story, profile) => getDataService().content.publishStory(story, profile),
    publishClubPost: (clubPost, profile) =>
      getDataService().content.publishClubPost(clubPost, profile),
    publishLiveRoom: (room, profile, opponentName) =>
      getDataService().content.publishLiveRoom(room, profile, opponentName),
    subscribePublicPosts: (onPosts) => getDataService().content.subscribePublicPosts(onPosts),
    subscribePublicStories: (onStories) =>
      getDataService().content.subscribePublicStories(onStories),
    subscribePublicLiveRooms: (onRooms) =>
      getDataService().content.subscribePublicLiveRooms(onRooms),
  },
  tools: {
    loadState: () => getDataService().tools.loadState(),
    saveState: (state) => getDataService().tools.saveState(state),
    fetchPaymentsMode: () => getDataService().tools.fetchPaymentsMode(),
  },
};
