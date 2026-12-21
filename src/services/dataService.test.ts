import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  dataService,
  getDataService,
  registerDataRepository,
  resetDataRepositoryForTests,
  resolveDataProviderId,
  type AuthSessionUser,
  type DataRepository,
} from './dataService';
import {
  createSupabaseStubRepository,
  isSupabaseConfigured,
  SUPABASE_TABLES,
} from './supabaseAdapter';
import { INITIAL_SOCIAL_STATE } from '../data/seedData';

afterEach(() => {
  resetDataRepositoryForTests();
});

describe('resolveDataProviderId', () => {
  it('defaults to firebase when no env vars are provided', () => {
    assert.equal(resolveDataProviderId({}), 'firebase');
  });

  it('falls back to firebase if supabase is requested without complete credentials', () => {
    assert.equal(
      resolveDataProviderId({
        VITE_DATA_PROVIDER: 'supabase',
        VITE_SUPABASE_URL: 'https://example.supabase.co',
      }),
      'firebase'
    );
    assert.equal(
      resolveDataProviderId({
        VITE_DATA_PROVIDER: 'supabase',
        VITE_SUPABASE_ANON_KEY: 'anon-key',
      }),
      'firebase'
    );
  });

  it('selects supabase when explicitly requested with URL and anon key', () => {
    assert.equal(
      resolveDataProviderId({
        VITE_DATA_PROVIDER: 'supabase',
        VITE_SUPABASE_URL: 'https://example.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'public-anon-key',
      }),
      'supabase'
    );
  });
});

describe('createSupabaseStubRepository', () => {
  it('exposes expected SQL table mappings and configuration check', () => {
    assert.equal(SUPABASE_TABLES.profiles, 'profiles');
    assert.equal(SUPABASE_TABLES.paymentOrders, 'payment_orders');
    assert.equal(isSupabaseConfigured({}), false);
    assert.equal(
      isSupabaseConfigured({
        VITE_SUPABASE_URL: 'https://example.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'public-anon-key',
      }),
      true
    );
  });

  it('implements all DataRepository methods safely without mutating local fallback state', async () => {
    const repo = createSupabaseStubRepository({
      VITE_DATA_PROVIDER: 'supabase',
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'public-anon-key',
    });

    assert.equal(repo.providerId, 'supabase');

    let emittedUser: AuthSessionUser | null | undefined;
    const unsubAuth = repo.auth.subscribeAuthState((u) => {
      emittedUser = u;
    });
    assert.equal(emittedUser, null);
    unsubAuth();

    assert.equal(await repo.auth.getIdToken(), null);

    const synced = await repo.profile.ensureProfileAndWallet(
      { uid: 'u1', email: 'test@example.com', displayName: 'Test', photoURL: null },
      INITIAL_SOCIAL_STATE.currentUser,
      INITIAL_SOCIAL_STATE.wallet
    );
    assert.deepEqual(synced.profile, INITIAL_SOCIAL_STATE.currentUser);
    assert.deepEqual(synced.wallet, INITIAL_SOCIAL_STATE.wallet);

    await repo.profile.updateProfile('u1', {
      name: 'New',
      handle: 'new_handle',
      bio: 'Bio',
    });
    await repo.wallet.syncWallet('u1', INITIAL_SOCIAL_STATE.wallet);
    await repo.payments.recordOrder(
      {
        kind: 'topup',
        method: 'etisalat_cash',
        amountCoins: 100,
        amountEgp: 10,
        maskedTarget: '011****1234',
        referenceCode: 'REF-1',
        status: 'pending_review',
      },
      'u1'
    );
    await repo.payments.reviewTopUpOrder('REF-1', 'approved', 'admin@example.com');
    await repo.payments.transitionPayoutOrder('PAY-1', 'approved', 'admin@example.com');
    assert.deepEqual(await repo.payments.fetchAdminOrders(), []);

    const samplePost = INITIAL_SOCIAL_STATE.posts[0];
    const sampleStory = INITIAL_SOCIAL_STATE.stories[0];
    const sampleClub = INITIAL_SOCIAL_STATE.clubPosts[0];
    const sampleRoom = INITIAL_SOCIAL_STATE.liveRooms[0];
    await repo.content.publishPost(samplePost, INITIAL_SOCIAL_STATE.currentUser);
    await repo.content.deletePost(samplePost.id);
    await repo.content.publishStory(sampleStory, INITIAL_SOCIAL_STATE.currentUser);
    await repo.content.publishClubPost(sampleClub, INITIAL_SOCIAL_STATE.currentUser);
    await repo.content.publishLiveRoom(sampleRoom, INITIAL_SOCIAL_STATE.currentUser);
    repo.content.subscribePublicPosts(() => {})();
    repo.content.subscribePublicStories(() => {})();
    repo.content.subscribePublicLiveRooms(() => {})();
  });
});

describe('registerDataRepository and dataService facade', () => {
  it('delegates calls cleanly to the registered adapter', async () => {
    const calls: string[] = [];
    const customRepo: DataRepository = {
      ...createSupabaseStubRepository(),
      auth: {
        subscribeAuthState: (onChange) => {
          calls.push('subscribeAuthState');
          onChange({
            uid: 'custom-uid',
            email: 'custom@example.com',
            displayName: 'Custom',
            photoURL: null,
          });
          return () => calls.push('unsubAuth');
        },
        signInWithGoogle: async () => {
          calls.push('signInWithGoogle');
        },
        signOut: async () => {
          calls.push('signOut');
        },
        getIdToken: async () => {
          calls.push('getIdToken');
          return 'fake-token';
        },
      },
      wallet: {
        syncWallet: async (uid) => {
          calls.push(`syncWallet:${uid}`);
        },
      },
      payments: {
        ...createSupabaseStubRepository().payments,
        fetchAdminOrders: async () => {
          calls.push('fetchAdminOrders');
          return [
            {
              id: 'ORD-1',
              ownerUid: 'custom-uid',
              kind: 'topup',
              method: 'etisalat_cash',
              amountCoins: 250,
              amountEgp: 25,
              maskedTarget: '011****9999',
              referenceCode: 'ORD-1',
              status: 'pending_review',
              createdAtIso: '2026-01-01T00:00:00.000Z',
            },
          ];
        },
      },
    };

    registerDataRepository(customRepo);
    assert.equal(getDataService().providerId, 'supabase');
    assert.equal(dataService.providerId, 'supabase');

    const unsub = dataService.auth.subscribeAuthState((u) => {
      assert.equal(u?.uid, 'custom-uid');
    });
    unsub();

    assert.equal(await dataService.auth.getIdToken(), 'fake-token');
    await dataService.auth.signInWithGoogle();
    await dataService.auth.signOut();
    await dataService.wallet.syncWallet('custom-uid', INITIAL_SOCIAL_STATE.wallet);
    const orders = await dataService.payments.fetchAdminOrders();
    assert.equal(orders.length, 1);
    assert.equal(orders[0].referenceCode, 'ORD-1');

    assert.deepEqual(calls, [
      'subscribeAuthState',
      'unsubAuth',
      'getIdToken',
      'signInWithGoogle',
      'signOut',
      'syncWallet:custom-uid',
      'fetchAdminOrders',
    ]);
  });
});
