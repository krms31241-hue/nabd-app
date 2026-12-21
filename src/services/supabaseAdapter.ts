import {
  createLocalToolsRepository,
  type DataEnvConfig,
  type DataRepository,
} from './dataService';

/**
 * Planned Supabase PostgreSQL table mapping for Nabd when migrating from Firestore.
 * Keep Row Level Security (RLS) enabled on every table before enabling in production.
 */
export const SUPABASE_TABLES = {
  profiles: 'profiles',
  wallets: 'wallets',
  giftTransactions: 'gift_transactions',
  paymentOrders: 'payment_orders',
  posts: 'posts',
  stories: 'stories',
  liveRooms: 'live_rooms',
  clubPosts: 'club_posts',
} as const;

export function isSupabaseConfigured(env?: DataEnvConfig): boolean {
  const source =
    env ?? ((import.meta as ImportMeta & { env?: DataEnvConfig }).env ?? {});
  return Boolean(
    (source.VITE_SUPABASE_URL ?? '').trim() &&
      (source.VITE_SUPABASE_ANON_KEY ?? '').trim()
  );
}

/**
 * Ready-to-wire Supabase stub adapter implementing DataRepository.
 * No external @supabase/supabase-js package is required until migration starts.
 *
 * Activation checklist:
 * 1. Install @supabase/supabase-js and create the tables in SUPABASE_TABLES with RLS.
 * 2. Set VITE_DATA_PROVIDER="supabase", VITE_SUPABASE_URL, and VITE_SUPABASE_ANON_KEY.
 * 3. Replace each method body below with supabase.auth / supabase.from(...) calls.
 */
export function createSupabaseStubRepository(env?: DataEnvConfig): DataRepository {
  let warnedOnce = false;
  const notifyStub = (operation: string) => {
    if (warnedOnce) return;
    warnedOnce = true;
    const configured = isSupabaseConfigured(env);
    console.info(
      `[Nabd DataService] Supabase stub active (${configured ? 'env detected' : 'env missing'}) — ${operation} is running in local-only mode until @supabase/supabase-js is wired.`
    );
  };

  return {
    providerId: 'supabase',
    auth: {
      subscribeAuthState: (onChange) => {
        onChange(null);
        return () => {};
      },
      signInWithGoogle: async () => {
        notifyStub('auth.signInWithGoogle');
      },
      signOut: async () => {
        notifyStub('auth.signOut');
      },
      getIdToken: async () => null,
    },
    profile: {
      ensureProfileAndWallet: async (_user, fallbackProfile, fallbackWallet) => {
        notifyStub('profile.ensureProfileAndWallet');
        return { profile: fallbackProfile, wallet: fallbackWallet };
      },
      updateProfile: async () => {
        notifyStub('profile.updateProfile');
      },
    },
    wallet: {
      syncWallet: async () => {
        notifyStub('wallet.syncWallet');
      },
    },
    payments: {
      recordOrder: async () => {
        notifyStub('payments.recordOrder');
      },
      reviewTopUpOrder: async () => {
        notifyStub('payments.reviewTopUpOrder');
      },
      transitionPayoutOrder: async () => {
        notifyStub('payments.transitionPayoutOrder');
      },
      fetchAdminOrders: async () => {
        notifyStub('payments.fetchAdminOrders');
        return [];
      },
    },
    content: {
      publishPost: async () => {
        notifyStub('content.publishPost');
      },
      deletePost: async () => {
        notifyStub('content.deletePost');
      },
      publishStory: async () => {
        notifyStub('content.publishStory');
      },
      publishClubPost: async () => {
        notifyStub('content.publishClubPost');
      },
      publishLiveRoom: async () => {
        notifyStub('content.publishLiveRoom');
      },
      subscribePublicPosts: () => () => {},
      subscribePublicStories: () => () => {},
      subscribePublicLiveRooms: () => () => {},
    },
    tools: createLocalToolsRepository(),
  };
}
