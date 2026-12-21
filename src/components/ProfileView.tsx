import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowDownToLine,
  BarChart2,
  CheckCircle2,
  Clock,
  Coins,
  CreditCard,
  Crown,
  Edit3,
  Film,
  FolderPlus,
  Heart,
  History,
  Loader2,
  LogIn,
  LogOut,
  Megaphone,
  Play,
  QrCode,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import type {
  BookmarkCollection,
  ReelPost,
  UserProfile,
  WalletState,
} from '../types/social';
import {
  PAYMENT_METHODS,
  coinsToPayoutEgp,
  getPaymentMethodMeta,
  type PaymentMethodId,
} from '../utils/paymentEngine';
import { formatCompactCount, getTopSupporters } from '../utils/socialEngine';
import { INITIATIVE_CONTENT } from '../i18n/initiativeContent';
import { useLanguage } from '../i18n/LanguageContext';
import { AdminOrdersPanel } from './AdminOrdersPanel';
import { Avatar } from './Avatar';
import { CreatorAgreementInlineLine } from './CreatorAgreementModal';
import { KineticCanvas } from './KineticCanvas';
import { FreeLaunchBanner, GazaSupportBadge } from './PalestineInitiativeCard';

interface ProfileViewProps {
  currentUser: UserProfile;
  posts: ReelPost[];
  collections: BookmarkCollection[];
  wallet: WalletState;
  canClaimDaily: boolean;
  isSignedInCloud: boolean;
  adminEmail?: string | null;
  onSignInCloud: () => void;
  onSignOutCloud: () => void;
  onOpenPost: (postId: string) => void;
  onUpdateProfile: (updates: {
    name: string;
    handle: string;
    bio: string;
    supportsGazaInitiative?: boolean;
  }) => string | undefined;
  onOpenCreate: () => void;
  onDeletePost: (postId: string) => void;
  onUpdatePostCaption: (postId: string, caption: string) => string | undefined;
  onCreateCollection: (name: string) => string | undefined;
  onTogglePostInCollection: (collectionId: string, postId: string) => void;
  onClaimDailyReward: () => void;
  onOpenCheckout: () => void;
  onRequestPayout: (input: {
    amountCoins: number;
    method: PaymentMethodId;
    destination: string;
    holderName?: string;
    idempotencyKey?: string;
  }) => Promise<string | undefined>;
  onTransitionPayout: (
    payoutIdOrRef: string,
    nextStatus: 'approved' | 'paid' | 'rejected'
  ) => Promise<string | undefined>;
  onReviewTopUpOrder: (
    orderIdOrRef: string,
    decision: 'approved' | 'rejected'
  ) => Promise<string | undefined>;
  onOpenQrCard?: () => void;
  onOpenBalance?: () => void;
  onOpenPromote?: () => void;
  onOpenActivity?: () => void;
  onOpenPolicies?: () => void;
  onOpenAgreement?: () => void;
  initialTab?: ProfileTab;
  freeLaunchMode?: boolean;
}

type ProfileTab = 'posts' | 'collections' | 'liked' | 'analytics' | 'wallet' | 'admin';

export function ProfileView({
  currentUser,
  posts,
  collections,
  wallet,
  canClaimDaily,
  isSignedInCloud,
  adminEmail,
  onSignInCloud,
  onSignOutCloud,
  onOpenPost,
  onUpdateProfile,
  onOpenCreate,
  onDeletePost,
  onUpdatePostCaption,
  onCreateCollection,
  onTogglePostInCollection,
  onClaimDailyReward,
  onOpenCheckout,
  onRequestPayout,
  onTransitionPayout,
  onReviewTopUpOrder,
  onOpenQrCard,
  onOpenBalance,
  onOpenPromote,
  onOpenActivity,
  onOpenPolicies,
  onOpenAgreement,
  initialTab = 'posts',
  freeLaunchMode = false,
}: ProfileViewProps) {
  const { locale } = useLanguage();
  const initCopy = INITIATIVE_CONTENT[locale];
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(currentUser.name);
  const [editHandle, setEditHandle] = useState(currentUser.handle);
  const [editBio, setEditBio] = useState(currentUser.bio);
  const [editGazaBadge, setEditGazaBadge] = useState(Boolean(currentUser.supportsGazaInitiative));
  const [editError, setEditError] = useState<string | null>(null);

  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editingPostCaption, setEditingPostCaption] = useState('');
  const [postActionErr, setPostActionErr] = useState<string | null>(null);

  const [newColName, setNewColName] = useState('');
  const [colError, setColError] = useState<string | null>(null);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>(
    collections[0]?.id ?? ''
  );

  const [payoutAmount, setPayoutAmount] = useState('100');
  const [payoutMethod, setPayoutMethod] = useState<PaymentMethodId>('etisalat_cash');
  const [payoutDestination, setPayoutDestination] = useState('');
  const [payoutHolderName, setPayoutHolderName] = useState('');
  const [isPayoutSubmitting, setIsPayoutSubmitting] = useState(false);
  const [payoutFeedback, setPayoutFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );
  const [transitioningPayoutId, setTransitioningPayoutId] = useState<string | null>(null);
  const [payoutAuditFeedback, setPayoutAuditFeedback] = useState<{
    type: 'ok' | 'err';
    msg: string;
  } | null>(null);
  const [reviewingOrderId, setReviewingOrderId] = useState<string | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(
    null
  );

  const userPosts = posts.filter((p) => p.creatorId === currentUser.id);
  const bookmarkedPosts = posts.filter((p) => p.isBookmarked);
  const likedPosts = posts.filter((p) => p.isLiked);

  const totalUserLikes = userPosts.reduce((acc, p) => acc + p.likesCount, 0);
  const totalUserViews = userPosts.reduce((acc, p) => acc + p.viewsCount, 0);
  const totalEngagement = userPosts.reduce(
    (acc, p) => acc + p.likesCount + p.commentsCount + p.sharesCount,
    0
  );
  const engagementRate =
    totalUserViews > 0 ? ((totalEngagement / totalUserViews) * 100).toFixed(1) : '0.0';

  const withdrawnCoins = wallet.creatorWithdrawnCoins ?? 0;
  const availableCreatorCoins = Math.max(0, wallet.creatorEarningsCoins - withdrawnCoins);
  const topSupporters = getTopSupporters(wallet.transactions);
  const payouts = wallet.payouts ?? [];
  const pendingPayoutCoins = payouts
    .filter((p) => !p.status || p.status === 'pending_payout' || p.status === 'approved')
    .reduce((acc, p) => acc + p.amountCoins, 0);
  const pendingPayoutCount = payouts.filter(
    (p) => !p.status || p.status === 'pending_payout'
  ).length;
  const topUpOrders = wallet.topUpOrders ?? [];
  const pendingReviewCount = topUpOrders.filter((o) => o.status === 'pending_review').length;

  const activeCollection =
    collections.find((c) => c.id === selectedCollectionId) ?? collections[0];
  const collectionPosts = activeCollection
    ? posts.filter((p) => activeCollection.postIds.includes(p.id))
    : [];

  const openEditModal = () => {
    setEditName(currentUser.name);
    setEditHandle(currentUser.handle);
    setEditBio(currentUser.bio);
    setEditGazaBadge(Boolean(currentUser.supportsGazaInitiative));
    setEditError(null);
    setIsEditing(true);
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    const err = onUpdateProfile({
      name: editName,
      handle: editHandle,
      bio: editBio,
      supportsGazaInitiative: editGazaBadge,
    });
    if (err) {
      setEditError(err);
      return;
    }
    setIsEditing(false);
  };

  const handleAddCollection = (e: FormEvent) => {
    e.preventDefault();
    const err = onCreateCollection(newColName);
    if (err) {
      setColError(err);
      return;
    }
    setNewColName('');
    setColError(null);
  };

  const handlePayoutSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isPayoutSubmitting) return;
    setPayoutFeedback(null);
    setIsPayoutSubmitting(true);
    try {
      const amountCoins = Number(payoutAmount);
      const idempotencyKey = `payout_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 7)}`;
      const err = await onRequestPayout({
        amountCoins,
        method: payoutMethod,
        destination: payoutDestination,
        holderName: payoutHolderName,
        idempotencyKey,
      });
      if (err) {
        setPayoutFeedback({ type: 'err', msg: err });
        return;
      }
      const egp = coinsToPayoutEgp(amountCoins);
      const meta = getPaymentMethodMeta(payoutMethod);
      setPayoutFeedback({
        type: 'ok',
        msg: `تم حجز ${amountCoins} عملة (${egp} ج.م) بحالة pending_payout عبر ${meta.shortLabel} للمراجعة والصرف من السيرفر.`,
      });
      setPayoutDestination('');
      setPayoutHolderName('');
    } finally {
      setIsPayoutSubmitting(false);
    }
  };

  const handlePayoutLifecycleAction = async (
    payoutIdOrRef: string,
    nextStatus: 'approved' | 'paid' | 'rejected'
  ) => {
    setPayoutAuditFeedback(null);
    setTransitioningPayoutId(payoutIdOrRef);
    try {
      const err = await onTransitionPayout(payoutIdOrRef, nextStatus);
      if (err) {
        setPayoutAuditFeedback({ type: 'err', msg: err });
        return;
      }
      setPayoutAuditFeedback({
        type: 'ok',
        msg:
          nextStatus === 'approved'
            ? 'تم اعتماد طلب السحب وتحديث سجل التدقيق.'
            : nextStatus === 'paid'
            ? 'تم تنفيذ الصرف من السيرفر وتوثيقه في سجل التدقيق.'
            : 'تم رفض طلب السحب وإرجاع العملات المحجوزة إلى الرصيد المتاح.',
      });
    } finally {
      setTransitioningPayoutId(null);
    }
  };

  const handleReviewOrder = async (
    orderIdOrRef: string,
    decision: 'approved' | 'rejected'
  ) => {
    setReviewFeedback(null);
    setReviewingOrderId(orderIdOrRef);
    try {
      const err = await onReviewTopUpOrder(orderIdOrRef, decision);
      if (err) {
        setReviewFeedback({ type: 'err', msg: err });
        return;
      }
      setReviewFeedback({
        type: 'ok',
        msg:
          decision === 'approved'
            ? 'تم اعتماد طلب الشحن وإضافة العملات إلى الرصيد بنجاح.'
            : 'تم رفض طلب الشحن دون إضافة رصيد.',
      });
    } finally {
      setReviewingOrderId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 pb-24 lg:px-8 lg:pb-10 space-y-6">
      {/* Profile Header */}
      <section className="flex flex-col gap-6 rounded-3xl border border-white/10 bg-[#14161D] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <Avatar
            name={currentUser.name}
            monogram={currentUser.avatarMonogram}
            avatarUrl={currentUser.avatarUrl}
            accent={currentUser.avatarAccent}
            size="xl"
          />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-white">{currentUser.name}</h1>
              {currentUser.isVerified && (
                <CheckCircle2 className="h-4 w-4 text-sky-400" aria-label="موثق" />
              )}
              {currentUser.supportsGazaInitiative && <GazaSupportBadge />}
            </div>
            <p className="text-sm text-slate-400">
              <bdi dir="ltr">@{currentUser.handle}</bdi>
            </p>
            <p className="max-w-md text-sm leading-relaxed text-slate-200">
              {currentUser.bio}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isSignedInCloud ? (
            <button
              type="button"
              onClick={onSignInCloud}
              className="flex h-10 items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
            >
              <LogIn className="h-4 w-4" />
              <span>دخول بحساب جوجل</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignOutCloud}
              className="flex h-10 items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" />
              <span>حساب متزامن (خروج)</span>
            </button>
          )}
          {onOpenQrCard && (
            <button
              type="button"
              onClick={onOpenQrCard}
              className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#1B1E28] px-3.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <QrCode className="h-4 w-4 text-[#FF2D55]" />
              <span>بطاقة QR</span>
            </button>
          )}
          {onOpenBalance && (
            <button
              type="button"
              onClick={onOpenBalance}
              className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#1B1E28] px-3.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <Wallet className="h-4 w-4 text-emerald-400" />
              <span>الرصيد</span>
            </button>
          )}
          {onOpenPromote && (
            <button
              type="button"
              onClick={onOpenPromote}
              className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#1B1E28] px-3.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <Megaphone className="h-4 w-4 text-amber-400" />
              <span>ترويج</span>
            </button>
          )}
          {onOpenActivity && (
            <button
              type="button"
              onClick={onOpenActivity}
              className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#1B1E28] px-3.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <History className="h-4 w-4 text-sky-400" />
              <span>الأنشطة</span>
            </button>
          )}
          {onOpenPolicies && (
            <button
              type="button"
              onClick={onOpenPolicies}
              className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#1B1E28] px-3.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <Scale className="h-4 w-4 text-rose-400" />
              <span>السياسات والأمان</span>
            </button>
          )}
          <button
            type="button"
            onClick={openEditModal}
            className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#1B1E28] px-4 text-xs font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            <Edit3 className="h-4 w-4" />
            <span>تعديل الملف الشخصي</span>
          </button>
          <button
            type="button"
            onClick={onOpenCreate}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#FF2D55] px-4 text-xs font-semibold text-white hover:bg-[#e6264b] transition-colors whitespace-nowrap"
          >
            <Film className="h-4 w-4" />
            <span>مقطع جديد</span>
          </button>
        </div>
      </section>

      {/* Metrics Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-x-reverse divide-white/10 rounded-2xl border border-white/10 bg-[#14161D] py-4 text-center">
        <div>
          <p className="text-lg font-bold text-white tabular-nums">
            {formatCompactCount(currentUser.followingCount)}
          </p>
          <p className="text-xs text-slate-400">يتابع</p>
        </div>
        <div>
          <p className="text-lg font-bold text-white tabular-nums">
            {formatCompactCount(currentUser.followersCount)}
          </p>
          <p className="text-xs text-slate-400">المتابِعون</p>
        </div>
        <div>
          <p className="text-lg font-bold text-white tabular-nums">
            {formatCompactCount(totalUserLikes)}
          </p>
          <p className="text-xs text-slate-400">الإعجابات</p>
        </div>
        <div>
          <p className="text-lg font-bold text-emerald-400 tabular-nums">
            {formatCompactCount(availableCreatorCoins)}
          </p>
          <p className="text-xs text-slate-400">متاح للسحب (70% صافي)</p>
        </div>
      </section>

      {/* Profile Content Tabs */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 overflow-x-auto border-b border-white/10" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'posts'}
            onClick={() => setActiveTab('posts')}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'posts'
                ? 'border-[#FF2D55] text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Film className="h-4 w-4" />
            <span>منشوراتي ({userPosts.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'collections'}
            onClick={() => setActiveTab('collections')}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'collections'
                ? 'border-[#FF2D55] text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <FolderPlus className="h-4 w-4" />
            <span>مجلدات الحفظ ({collections.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'liked'}
            onClick={() => setActiveTab('liked')}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'liked'
                ? 'border-[#FF2D55] text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Heart className="h-4 w-4" />
            <span>الإعجابات ({likedPosts.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'analytics'}
            onClick={() => setActiveTab('analytics')}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'analytics'
                ? 'border-[#FF2D55] text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <BarChart2 className="h-4 w-4" />
            <span>تحليلات المبدع</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'wallet'}
            onClick={() => setActiveTab('wallet')}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'wallet'
                ? 'border-[#FF2D55] text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Wallet className="h-4 w-4" />
            <span>محفظة 70/30</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'admin'}
            onClick={() => setActiveTab('admin')}
            className={`flex min-h-[44px] shrink-0 items-center gap-2 border-b-2 px-4 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'admin'
                ? 'border-[#FF2D55] text-white'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>لوحة الأدمن</span>
            {pendingPayoutCount + pendingReviewCount > 0 && (
              <span className="rounded-md bg-[#FF2D55] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                {pendingPayoutCount + pendingReviewCount}
              </span>
            )}
          </button>
        </div>

        {/* My Posts with Edit / Delete Controls */}
        {activeTab === 'posts' && (
          <div className="space-y-4">
            {postActionErr && (
              <p className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
                {postActionErr}
              </p>
            )}
            <PostThumbnailGrid
              items={userPosts}
              emptyTitle="لم تنشر أي مقطع بعد"
              emptyHint="ابدأ بصناعة أول مقطع لك وشاركه مع الجمهور."
              actionLabel="إنشاء أول مقطع"
              onAction={onOpenCreate}
              onOpenPost={onOpenPost}
              renderActions={(post) => (
                <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-[#0E1015] px-2.5 py-2">
                  {editingPostId === post.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const err = onUpdatePostCaption(post.id, editingPostCaption);
                        if (err) {
                          setPostActionErr(err);
                          return;
                        }
                        setPostActionErr(null);
                        setEditingPostId(null);
                      }}
                      className="flex w-full items-center gap-1"
                    >
                      <input
                        type="text"
                        value={editingPostCaption}
                        onChange={(e) => setEditingPostCaption(e.target.value)}
                        aria-label="تعديل وصف المقطع"
                        className="h-7 flex-1 rounded-lg border border-white/15 bg-[#14161D] px-2 text-[11px] text-white"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-[#FF2D55] px-2 py-1 text-[10px] font-bold text-white"
                      >
                        حفظ
                      </button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPostId(post.id);
                          setEditingPostCaption(post.caption);
                        }}
                        className="flex items-center gap-1 text-[11px] text-slate-300 hover:text-white"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>تعديل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePost(post.id)}
                        className="flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>حذف</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            />
          </div>
        )}

        {/* Liked Posts Grid */}
        {activeTab === 'liked' && (
          <PostThumbnailGrid
            items={likedPosts}
            emptyTitle="لم تعجب بأي مقطع بعد"
            emptyHint="اضغط على أيقونة القلب أثناء التصفح لتجد المقاطع هنا."
            onOpenPost={onOpenPost}
          />
        )}

        {/* Collections Tab */}
        {activeTab === 'collections' && (
          <div className="space-y-5">
            <form
              onSubmit={handleAddCollection}
              className="flex flex-col sm:flex-row gap-2.5 rounded-2xl border border-white/10 bg-[#14161D] p-4"
            >
              <input
                type="text"
                value={newColName}
                onChange={(e) => {
                  setNewColName(e.target.value);
                  if (colError) setColError(null);
                }}
                placeholder="اسم مجلد جديد (مثلاً: أفكار مونتاج)"
                aria-label="اسم مجلد جديد"
                className="h-10 flex-1 rounded-xl border border-white/10 bg-[#0B0C10] px-3.5 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 rounded-xl bg-[#FF2D55] px-4 text-xs font-semibold text-white hover:bg-[#e6264b] whitespace-nowrap"
              >
                إنشاء مجلد
              </button>
            </form>
            {colError && <p className="text-xs text-rose-400">{colError}</p>}

            <div className="flex flex-wrap items-center gap-2">
              {collections.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setSelectedCollectionId(col.id)}
                  className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                    activeCollection?.id === col.id
                      ? 'border-[#FF2D55] bg-[#FF2D55]/15 text-white'
                      : 'border-white/10 bg-[#14161D] text-slate-300 hover:text-white'
                  }`}
                >
                  {col.name} ({col.postIds.length})
                </button>
              ))}
            </div>

            {activeCollection && bookmarkedPosts.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-2.5">
                <p className="text-xs font-semibold text-slate-300">
                  أضف أو أزل من المحفوظات داخل «{activeCollection.name}»:
                </p>
                <div className="flex flex-wrap gap-2">
                  {bookmarkedPosts.map((bp) => {
                    const inside = activeCollection.postIds.includes(bp.id);
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        onClick={() => onTogglePostInCollection(activeCollection.id, bp.id)}
                        className={`rounded-xl border px-3 py-1.5 text-xs transition-colors ${
                          inside
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-white/10 bg-[#0B0C10] text-slate-400 hover:text-white'
                        }`}
                      >
                        {inside ? '✓ ' : '+ '}
                        {bp.caption.slice(0, 26)}...
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <PostThumbnailGrid
              items={collectionPosts}
              emptyTitle="هذا المجلد فارغ حالياً"
              emptyHint="احفظ مقاطع من الخلاصة ثم أضفها إلى هذا المجلد."
              onOpenPost={onOpenPost}
            />
          </div>
        )}

        {/* Creator Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5">
                <p className="text-xs text-slate-400">إجمالي المشاهدات</p>
                <p className="mt-2 text-2xl font-bold text-white tabular-nums">
                  {formatCompactCount(totalUserViews)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5">
                <p className="text-xs text-slate-400">معدل التفاعل</p>
                <p className="mt-2 text-2xl font-bold text-emerald-400 tabular-nums">
                  {engagementRate}%
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5">
                <p className="text-xs text-slate-400">مقاطع منشورة</p>
                <p className="mt-2 text-2xl font-bold text-white tabular-nums">
                  {userPosts.length}
                </p>
              </div>
            </div>

            {userPosts.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#14161D] p-8 text-center text-xs text-slate-400">
                انشر مقطعك الأول لعرض تقارير الأداء التفصيلية لكل فيديو.
              </div>
            ) : (
              <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#14161D]">
                {userPosts.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-4 p-4">
                    <button
                      type="button"
                      onClick={() => onOpenPost(p.id)}
                      className="min-w-0 text-right hover:text-[#FF2D55]"
                    >
                      <p className="truncate text-sm font-semibold text-white">{p.caption}</p>
                      <p className="text-xs text-slate-400">
                        {p.category} · {p.createdAtLabel}
                      </p>
                    </button>
                    <div className="flex shrink-0 items-center gap-4 text-xs text-slate-300 tabular-nums">
                      <span>{formatCompactCount(p.viewsCount)} مشاهدة</span>
                      <span>{formatCompactCount(p.likesCount)} إعجاب</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* 70/30 Wallet, Top Supporters & Payout Tab */}
        {activeTab === 'wallet' && (
          <div className="space-y-5">
            {freeLaunchMode && <FreeLaunchBanner />}
            {!freeLaunchMode && onOpenAgreement && (
              <CreatorAgreementInlineLine onOpenAgreement={onOpenAgreement} />
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-amber-400/25 bg-[#14161D] p-5 space-y-1">
                <p className="text-xs text-slate-400">رصيد العملات المتاح للدعم</p>
                <p className="text-2xl font-bold text-amber-300 tabular-nums flex items-center gap-2">
                  <Coins className="h-5 w-5" />
                  {wallet.viewerCoins}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/25 bg-[#14161D] p-5 space-y-1">
                <p className="text-xs text-slate-400">أرباحك القابلة للسحب (70% صافي)</p>
                <p className="text-2xl font-bold text-emerald-400 tabular-nums">
                  {availableCreatorCoins} عملة
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  إجمالي المكتسب: {wallet.creatorEarningsCoins} · محجوز/منصرف: {withdrawnCoins}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-1">
                <p className="text-xs text-slate-400">صافي المنصة بعد الرسوم (30%)</p>
                <p className="text-2xl font-bold text-slate-200 tabular-nums">
                  {wallet.platformFeesCoins} عملة
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={freeLaunchMode}
                title={freeLaunchMode ? initCopy.freeLaunchTopupDisabled : undefined}
                onClick={onOpenCheckout}
                className="flex h-11 items-center gap-2 rounded-xl bg-[#FF2D55] px-5 text-xs font-bold text-white hover:bg-[#e6264b] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                <CreditCard className="h-4 w-4" />
                <span>شحن رصيد (إنستا باي · اتصالات كاش · ميزة · فيزا)</span>
              </button>

              <button
                type="button"
                disabled={!canClaimDaily}
                onClick={onClaimDailyReward}
                className="flex h-11 items-center gap-2 rounded-xl bg-amber-500 px-5 text-xs font-bold text-[#0B0C10] hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {canClaimDaily
                    ? 'مكافأة المشاهد اليومية (+100 عملة)'
                    : 'تم استلام مكافأة اليوم'}
                </span>
              </button>
            </div>

            {/* Payout & Top Supporters Split Grid */}
            <div className="grid gap-4 md:grid-cols-2">
              <form
                noValidate
                onSubmit={handlePayoutSubmit}
                className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ArrowDownToLine className="h-4 w-4 text-emerald-400" />
                    <h3 className="text-sm font-bold text-white">سحب أرباح المبدع (70% صافي)</h3>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-300 tabular-nums">
                    = {coinsToPayoutEgp(Number(payoutAmount) || 0)} ج.م
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[11px] rounded-xl bg-[#0B0C10] px-3 py-2">
                  <span className="text-slate-300">
                    المتاح: <strong className="text-emerald-400 tabular-nums">{availableCreatorCoins}</strong> عملة
                  </span>
                  <span className="text-amber-300 tabular-nums">
                    محجوز (pending_payout): <strong>{pendingPayoutCoins}</strong> عملة
                  </span>
                </div>

                {payoutFeedback && (
                  <p
                    role={payoutFeedback.type === 'err' ? 'alert' : 'status'}
                    className={`rounded-xl px-3 py-2 text-xs ${
                      payoutFeedback.type === 'err'
                        ? 'bg-rose-500/15 text-rose-300'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {payoutFeedback.msg}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  {PAYMENT_METHODS.map((pm) => {
                    const active = pm.id === payoutMethod;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => {
                          setPayoutMethod(pm.id);
                          setPayoutDestination('');
                          setPayoutFeedback(null);
                        }}
                        className={`rounded-xl border px-2.5 py-2 text-right text-[11px] font-bold transition-colors ${
                          active
                            ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                            : 'border-white/10 bg-[#0B0C10] text-slate-300 hover:text-white'
                        }`}
                      >
                        {pm.shortLabel}
                      </button>
                    );
                  })}
                </div>

                <div className="grid gap-2 sm:grid-cols-[120px_1fr]">
                  <input
                    type="number"
                    min={50}
                    value={payoutAmount}
                    onChange={(e) => setPayoutAmount(e.target.value)}
                    aria-label="المبلغ بالعملات"
                    className="h-10 rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={payoutDestination}
                    onChange={(e) => setPayoutDestination(e.target.value)}
                    placeholder={getPaymentMethodMeta(payoutMethod).placeholder}
                    aria-label="بيانات استلام السحب"
                    className="h-10 rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-left text-xs text-white placeholder:text-slate-500"
                  />
                </div>

                {payoutMethod === 'visa_card' && (
                  <input
                    type="text"
                    value={payoutHolderName}
                    onChange={(e) => setPayoutHolderName(e.target.value)}
                    placeholder="اسم صاحب بطاقة الفيزا / الماستركارد"
                    aria-label="اسم صاحب البطاقة"
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white placeholder:text-slate-500"
                  />
                )}

                <button
                  type="submit"
                  disabled={isPayoutSubmitting || freeLaunchMode}
                  title={freeLaunchMode ? initCopy.freeLaunchPayoutDisabled : undefined}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-xs font-bold text-[#0B0C10] hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {isPayoutSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {freeLaunchMode
                      ? initCopy.freeLaunchPayoutDisabled
                      : 'حجز وطلب السحب للمراجعة (pending_payout)'}
                  </span>
                </button>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  يتم حجز المبلغ مؤقتاً ومنع التكرار؛ والصرف الفعلي يتم عبر الخادم فقط بعد المراجعة.
                </p>
              </form>

              <div className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Crown className="h-4 w-4 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">أكثر الداعمين</h3>
                </div>
                {topSupporters.length === 0 ? (
                  <p className="text-xs text-slate-400">لا يوجد داعمون مسجلون بعد.</p>
                ) : (
                  <ul className="space-y-2">
                    {topSupporters.map((sup, idx) => (
                      <li
                        key={sup.name}
                        className="flex items-center justify-between rounded-xl bg-[#0B0C10] px-3.5 py-2 text-xs"
                      >
                        <span className="font-semibold text-white">
                          #{idx + 1} {sup.name}
                        </span>
                        <span className="font-bold text-amber-300 tabular-nums">
                          {sup.totalCoins} عملة ({sup.giftsCount} هدايا)
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Payout Lifecycle & Server Audit Log Panel */}
            <section
              aria-label="إدارة طلبات السحب وسجل التدقيق"
              className="rounded-2xl border border-emerald-500/20 bg-[#14161D] overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">
                    إدارة طلبات السحب وسجل التدقيق (Payout Lifecycle & Audit Log)
                  </h3>
                </div>
                <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300 tabular-nums">
                  {pendingPayoutCount} معلق بحالة pending_payout
                </span>
              </div>

              {payoutAuditFeedback && (
                <p
                  role={payoutAuditFeedback.type === 'err' ? 'alert' : 'status'}
                  className={`mx-5 mt-3 rounded-xl px-3 py-2 text-xs ${
                    payoutAuditFeedback.type === 'err'
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {payoutAuditFeedback.msg}
                </p>
              )}

              {payouts.length === 0 ? (
                <p className="p-5 text-center text-xs text-slate-400">
                  لا توجد طلبات سحب مسجلة حتى الآن. عند إرسال طلب سحب سيُحجز المبلغ بحالة pending_payout ويظهر هنا مع سجل التدقيق الكامل.
                </p>
              ) : (
                <ul className="divide-y divide-white/10">
                  {payouts.map((po) => {
                    const status = po.status ?? 'pending_payout';
                    const refKey = po.referenceCode ?? po.id;
                    const busy = transitioningPayoutId === refKey;
                    const auditEntries = po.auditLog ?? [];
                    return (
                      <li key={po.id} className="px-5 py-4 space-y-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-white tabular-nums">
                                {po.amountCoins} عملة
                                {po.amountEgp ? ` (${po.amountEgp} ج.م)` : ''}
                              </span>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  status === 'pending_payout'
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : status === 'approved'
                                    ? 'bg-sky-500/20 text-sky-300'
                                    : status === 'paid'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-rose-500/20 text-rose-300'
                                }`}
                              >
                                {po.statusLabel}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                              <bdi dir="ltr">{po.methodLabel}</bdi> · مرجع:{' '}
                              <bdi dir="ltr" className="font-mono text-slate-200">
                                {refKey}
                              </bdi>
                              {po.disbursementRef ? (
                                <>
                                  {' '}
                                  · صرف الخادم:{' '}
                                  <bdi dir="ltr" className="font-mono text-emerald-300">
                                    {po.disbursementRef}
                                  </bdi>
                                </>
                              ) : null}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {status === 'pending_payout' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handlePayoutLifecycleAction(refKey, 'approved')}
                                aria-label={`اعتماد سحب ${refKey}`}
                                className="flex h-9 items-center gap-1.5 rounded-xl bg-sky-500 px-3 text-[11px] font-bold text-[#0B0C10] hover:bg-sky-400 disabled:opacity-50"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>اعتماد (Approve)</span>
                              </button>
                            )}
                            {status === 'approved' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handlePayoutLifecycleAction(refKey, 'paid')}
                                aria-label={`صرف سحب ${refKey}`}
                                className="flex h-9 items-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-[11px] font-bold text-[#0B0C10] hover:bg-emerald-400 disabled:opacity-50"
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                <span>تأكيد الصرف من السيرفر (Mark Paid)</span>
                              </button>
                            )}
                            {(status === 'pending_payout' || status === 'approved') && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handlePayoutLifecycleAction(refKey, 'rejected')}
                                aria-label={`رفض سحب ${refKey}`}
                                className="flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 text-[11px] font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>رفض وإرجاع الرصيد (Reject)</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {auditEntries.length > 0 && (
                          <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-3 space-y-1.5">
                            <p className="text-[10px] font-bold text-slate-400">
                              سجل التدقيق (Audit Log — {auditEntries.length} أحداث)
                            </p>
                            <ul className="space-y-1">
                              {auditEntries.map((entry) => (
                                <li
                                  key={entry.id}
                                  className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300"
                                >
                                  <span>
                                    <bdi dir="ltr" className="font-mono text-emerald-300">
                                      {entry.fromStatus} → {entry.toStatus}
                                    </bdi>{' '}
                                    · {entry.note}
                                  </span>
                                  <span className="text-[10px] text-slate-500">
                                    <bdi dir="ltr">{entry.actor}</bdi>
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Manual Etisalat Cash Top-Up Review Queue (Approve / Reject) */}
            <section
              aria-label="مراجعة طلبات الشحن اليدوي"
              className="rounded-2xl border border-amber-400/20 bg-[#14161D] overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">
                    مراجعة طلبات الشحن اليدوي (اتصالات كاش)
                  </h3>
                </div>
                <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300 tabular-nums">
                  {pendingReviewCount} بانتظار المراجعة
                </span>
              </div>

              {reviewFeedback && (
                <p
                  role={reviewFeedback.type === 'err' ? 'alert' : 'status'}
                  className={`mx-5 mt-3 rounded-xl px-3 py-2 text-xs ${
                    reviewFeedback.type === 'err'
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {reviewFeedback.msg}
                </p>
              )}

              {topUpOrders.length === 0 ? (
                <p className="p-5 text-center text-xs text-slate-400">
                  لا توجد طلبات شحن يدوي عبر اتصالات كاش حالياً. عند إرسال طلب شحن يدوي سيظهر هنا بحالة «بانتظار المراجعة».
                </p>
              ) : (
                <ul className="divide-y divide-white/10">
                  {topUpOrders.map((order) => (
                    <li
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-white tabular-nums">
                            {order.amountCoins} عملة ({order.amountEgp} ج.م)
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              order.status === 'pending_review'
                                ? 'bg-amber-500/20 text-amber-300'
                                : order.status === 'approved' || order.status === 'completed'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-rose-500/20 text-rose-300'
                            }`}
                          >
                            {order.status === 'pending_review'
                              ? 'بانتظار المراجعة (pending_review)'
                              : order.status === 'approved' || order.status === 'completed'
                              ? 'معتمد (Approved)'
                              : 'مرفوض (Rejected)'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          <bdi dir="ltr">{order.maskedTarget}</bdi>
                          {order.receiptRef ? (
                            <>
                              {' '}
                              · إيصال:{' '}
                              <bdi dir="ltr" className="font-mono text-slate-200">
                                {order.receiptRef}
                              </bdi>
                            </>
                          ) : null}{' '}
                          · مرجع:{' '}
                          <bdi dir="ltr" className="font-mono text-slate-200">
                            {order.referenceCode}
                          </bdi>
                        </p>
                      </div>

                      {order.status === 'pending_review' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={reviewingOrderId === order.referenceCode}
                            onClick={() => handleReviewOrder(order.referenceCode, 'approved')}
                            aria-label={`اعتماد طلب ${order.referenceCode}`}
                            className="flex h-9 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-[11px] font-bold text-[#0B0C10] hover:bg-emerald-400 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>اعتماد (Approve)</span>
                          </button>
                          <button
                            type="button"
                            disabled={reviewingOrderId === order.referenceCode}
                            onClick={() => handleReviewOrder(order.referenceCode, 'rejected')}
                            aria-label={`رفض طلب ${order.referenceCode}`}
                            className="flex h-9 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 text-[11px] font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>رفض (Reject)</span>
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="rounded-2xl border border-white/10 bg-[#14161D] overflow-hidden">
              <div className="border-b border-white/10 px-5 py-3">
                <h3 className="text-sm font-bold text-white">سجل معاملات الشفافية (70 / 30 صافي بعد الرسوم)</h3>
              </div>
              {wallet.transactions.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-400">
                  لا توجد معاملات بعد.
                </p>
              ) : (
                <ul className="divide-y divide-white/10">
                  {wallet.transactions.map((tx) => (
                    <li
                      key={tx.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {tx.giftName} ← {tx.recipientName}
                        </p>
                        <p className="text-slate-400">
                          {tx.contextLabel} · {tx.createdAtLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 tabular-nums">
                        <span className="text-slate-300">الإجمالي: {tx.totalCoins}</span>
                        <span className="font-bold text-emerald-400">
                          للمبدع (70% صافي): {tx.creatorShare}
                        </span>
                        <span className="text-slate-400">
                          للمنصة (30% صافي): {tx.platformFee}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Admin Review & Disbursement Panel */}
        {activeTab === 'admin' && (
          <AdminOrdersPanel
            wallet={wallet}
            isSignedInCloud={isSignedInCloud}
            adminEmail={adminEmail}
            onTransitionPayout={onTransitionPayout}
            onReviewTopUpOrder={onReviewTopUpOrder}
          />
        )}
      </section>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تعديل الملف الشخصي"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md rounded-3xl border border-white/10 bg-[#14161D] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-base font-bold text-white">تعديل الملف الشخصي</h2>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                aria-label="إغلاق تعديل الملف"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
              >
                {editError}
              </p>
            )}

            <div className="space-y-1.5">
              <label htmlFor="profile-name" className="block text-xs font-semibold text-slate-300">
                الاسم المعروض
              </label>
              <input
                id="profile-name"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-11 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-sm text-white focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-handle" className="block text-xs font-semibold text-slate-300">
                اسم المستخدم (@handle)
              </label>
              <input
                id="profile-handle"
                type="text"
                dir="ltr"
                value={editHandle}
                onChange={(e) => setEditHandle(e.target.value)}
                className="h-11 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-left text-sm text-white focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="profile-bio" className="block text-xs font-semibold text-slate-300">
                النبذة التعريفية
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0C10] p-3 text-sm text-white focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs">
              <div className="space-y-0.5">
                <p className="font-bold text-emerald-200">{initCopy.profileToggleTitle}</p>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  {initCopy.profileToggleDesc}
                </p>
              </div>
              <input
                type="checkbox"
                checked={editGazaBadge}
                onChange={(e) => setEditGazaBadge(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-emerald-500"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="h-10 rounded-xl border border-white/10 px-4 text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="h-10 rounded-xl bg-[#FF2D55] px-5 text-xs font-semibold text-white hover:bg-[#e6264b]"
              >
                حفظ التغييرات
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface PostThumbnailGridProps {
  items: ReelPost[];
  emptyTitle: string;
  emptyHint: string;
  actionLabel?: string;
  onAction?: () => void;
  onOpenPost: (postId: string) => void;
  renderActions?: (post: ReelPost) => React.ReactNode;
}

function PostThumbnailGrid({
  items,
  emptyTitle,
  emptyHint,
  actionLabel,
  onAction,
  onOpenPost,
  renderActions,
}: PostThumbnailGridProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#14161D] p-12 text-center space-y-3">
        <p className="text-sm font-semibold text-white">{emptyTitle}</p>
        <p className="text-xs text-slate-400">{emptyHint}</p>
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="rounded-xl bg-[#FF2D55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e6264b]"
          >
            {actionLabel}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {items.map((post) => (
        <div
          key={post.id}
          className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#14161D]"
        >
          <button
            type="button"
            onClick={() => onOpenPost(post.id)}
            aria-label={`عرض مقطع: ${post.caption}`}
            className="group relative aspect-[9/14] w-full overflow-hidden bg-[#0B0C10] text-right"
          >
            {post.mediaType === 'video' && post.mediaUrl ? (
              <video
                src={post.mediaUrl}
                muted
                playsInline
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : post.mediaType === 'image' && post.mediaUrl ? (
              <img
                src={post.mediaUrl}
                alt={post.caption}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <KineticCanvas theme={post.kineticTheme ?? 'aurora'} isPlaying={false} />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-xs text-white">
              <span className="flex items-center gap-1 tabular-nums font-semibold">
                <Play className="h-3.5 w-3.5 fill-white" />
                {formatCompactCount(post.viewsCount)}
              </span>
              <span className="truncate max-w-[60%] text-[11px] text-slate-200">
                {post.category}
              </span>
            </div>
          </button>
          {renderActions && renderActions(post)}
        </div>
      ))}
    </div>
  );
}
