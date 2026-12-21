import { useState } from 'react';
import {
  BarChart3,
  Camera,
  Check,
  Clapperboard,
  Coins,
  ExternalLink,
  Eye,
  Gamepad2,
  Gift,
  Headphones,
  Heart,
  Lock,
  Pencil,
  PlusSquare,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { GIFT_CATALOG } from '../data/seedData';
import type { DmPermission, PrivacyControlsState } from '../types/platform';
import type { LiveMode, LiveRoom, ReelPost, UserProfile, WalletState } from '../types/social';
import {
  calculateGiftSplit,
  computeStudioMetrics,
  formatCompactCount,
} from '../utils/socialEngine';
import { CreatorAgreementInlineLine } from './CreatorAgreementModal';
import { GiftArtwork } from './GiftArtwork';

interface CreatorStudioViewProps {
  currentUser: UserProfile;
  posts: ReelPost[];
  wallet: WalletState;
  liveRooms: LiveRoom[];
  onOpenCreate: () => void;
  onOpenPost: (postId: string) => void;
  onUpdatePostCaption: (postId: string, caption: string) => string | undefined;
  onDeletePost: (postId: string) => void;
  onLaunchLiveMode: (mode: LiveMode) => void;
  onOpenWallet: () => void;
  onOpenAgreement?: () => void;
  privacyControls?: PrivacyControlsState;
  onUpdatePrivacyControls?: (patch: Partial<PrivacyControlsState>) => void;
}

export function CreatorStudioView({
  currentUser,
  posts,
  wallet,
  liveRooms,
  onOpenCreate,
  onOpenPost,
  onUpdatePostCaption,
  onDeletePost,
  onLaunchLiveMode,
  onOpenWallet,
  onOpenAgreement,
  privacyControls,
  onUpdatePrivacyControls,
}: CreatorStudioViewProps) {
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [selectedGiftId, setSelectedGiftId] = useState<string>(
    GIFT_CATALOG.find((g) => g.shape === 'lion')?.id ?? GIFT_CATALOG[0].id
  );
  const [giftQty, setGiftQty] = useState<number>(3);

  const metrics = computeStudioMetrics(posts, currentUser.id, wallet);
  const ownPosts = posts.filter((p) => p.creatorId === currentUser.id);
  const chartPosts = ownPosts.slice(0, 6);
  const maxViews = Math.max(100, ...chartPosts.map((p) => p.viewsCount));

  const selectedGift =
    GIFT_CATALOG.find((g) => g.id === selectedGiftId) ?? GIFT_CATALOG[0];
  const totalEstCoins = selectedGift.coins * giftQty;
  const estSplit = calculateGiftSplit(totalEstCoins);
  const estTotalEgp = Math.round((selectedGift.egpValue ?? selectedGift.coins / 2) * giftQty);
  const estCreatorEgp = Math.round(estTotalEgp * 0.7);
  const estPlatformEgp = estTotalEgp - estCreatorEgp;

  const liveCounts = {
    camera: liveRooms.filter((r) => (r.mode ?? 'camera') === 'camera').length,
    audio: liveRooms.filter((r) => r.mode === 'audio').length,
    gaming: liveRooms.filter((r) => r.mode === 'gaming').length,
  };

  const launcherCards: Array<{
    mode: LiveMode;
    title: string;
    desc: string;
    activeLabel: string;
    icon: typeof Camera;
    accentClass: string;
    buttonClass: string;
  }> = [
    {
      mode: 'camera',
      title: 'لايف كاميرا',
      desc: 'بث مباشر بالكاميرا مع تحديات PK والتفاعل الفوري بالهدايا.',
      activeLabel: `${liveCounts.camera} بث نشط`,
      icon: Camera,
      accentClass: 'border-[#FF2D55]/35 bg-[#FF2D55]/10 text-[#FF2D55]',
      buttonClass: 'bg-[#FF2D55] hover:bg-[#e6264b] text-white',
    },
    {
      mode: 'audio',
      title: 'لايف صوتي',
      desc: 'غرفة بودكاست تفاعلية تضم 6 مقاعد صوتية مع كتم وتحكم كامل.',
      activeLabel: `${liveCounts.audio} غرفة نشطة`,
      icon: Headphones,
      accentClass: 'border-amber-400/35 bg-amber-500/10 text-amber-300',
      buttonClass: 'bg-amber-500 hover:bg-amber-400 text-[#0B0C10]',
    },
    {
      mode: 'gaming',
      title: 'لايف ألعاب',
      desc: 'مسرح عرضي 16:9 بدقة 1080p · 60fps مع مشاركة شاشة اللعبة مباشرة.',
      activeLabel: `${liveCounts.gaming} بث نشط`,
      icon: Gamepad2,
      accentClass: 'border-sky-400/35 bg-sky-500/10 text-sky-300',
      buttonClass: 'bg-sky-500 hover:bg-sky-400 text-[#0B0C10]',
    },
  ];

  const handleSaveEdit = (postId: string) => {
    const err = onUpdatePostCaption(postId, editDraft);
    if (err) {
      setEditError(err);
      return;
    }
    setEditingPostId(null);
    setEditError(null);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 pb-24 lg:px-8 lg:pb-12 space-y-6">
      {/* Studio Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Clapperboard className="h-6 w-6 text-[#FF2D55]" />
            <span>استوديو المبدعين</span>
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            إدارة مقاطعك، تحليلات الأداء، إطلاق البث المتعدد، وحاسبة أرباحك بنسبة 70% من الصافي بعد الرسوم.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenWallet}
            className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#14161D] px-4 text-xs font-semibold text-white hover:bg-[#1C1F29] whitespace-nowrap"
          >
            <Wallet className="h-4 w-4 text-emerald-400" />
            <span>المحفظة والسحب</span>
          </button>
          <button
            type="button"
            onClick={onOpenCreate}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#FF2D55] px-4 text-xs font-semibold text-white hover:bg-[#e6264b] whitespace-nowrap"
          >
            <PlusSquare className="h-4 w-4" />
            <span>إنشاء مقطع جديد</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <section aria-label="ملخص أداء المبدع" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>إجمالي المشاهدات</span>
            <Eye className="h-4 w-4 text-sky-400" />
          </div>
          <p className="text-2xl font-bold text-white tabular-nums">
            {formatCompactCount(metrics.totalViews)}
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            عبر {metrics.postsCount} مقطع منشور
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>إجمالي الإعجابات</span>
            <Heart className="h-4 w-4 text-[#FF2D55]" />
          </div>
          <p className="text-2xl font-bold text-white tabular-nums">
            {formatCompactCount(metrics.totalLikes)}
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            {formatCompactCount(metrics.totalComments)} تعليق · {formatCompactCount(metrics.totalShares)} مشاركة
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-emerald-200">
            <span>صافي أرباحك المتاحة (70% صافي)</span>
            <Coins className="h-4 w-4 text-amber-300" />
          </div>
          <p className="text-2xl font-bold text-white tabular-nums">
            {metrics.availableEarningsEgp.toLocaleString('en-US')} ج.م
          </p>
          <p className="text-[11px] text-emerald-200/80 tabular-nums">
            {metrics.availableEarningsCoins.toLocaleString('en-US')} عملة قابلة للسحب
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>معدل التفاعل</span>
            <Sparkles className="h-4 w-4 text-amber-300" />
          </div>
          <p className="text-2xl font-bold text-white tabular-nums">
            {metrics.engagementRatePct}%
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            هدايا المقاطع: {metrics.totalGiftsCoins.toLocaleString('en-US')} عملة
          </p>
        </div>
      </section>

      {/* Live Broadcast Multi-Mode Launcher */}
      <section aria-label="إطلاق بث مباشر جديد" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">إطلاق بث مباشر</h2>
          <span className="text-xs text-slate-400">اختر وضع البث المناسب لجمهورك</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {launcherCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.mode}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4 hover:border-white/25 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border ${card.accentClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                      {card.activeLabel}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{card.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{card.desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchLiveMode(card.mode)}
                  className={`h-10 w-full rounded-xl text-xs font-bold transition-colors ${card.buttonClass}`}
                >
                  تشغيل {card.title}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Chart + 70/30 Gift Earnings Estimator */}
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        {/* Performance SVG Column Chart */}
        <section
          aria-label="رسم بياني لمشاهدات المقاطع"
          className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-sky-400" />
              <span>أداء المشاهدات لأحدث مقاطعك</span>
            </h2>
            <span className="text-[11px] text-slate-400 tabular-nums">
              أعلى مشاهدة: {formatCompactCount(maxViews)}
            </span>
          </div>

          {chartPosts.length > 0 ? (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 560 220"
                className="h-56 w-full min-w-[320px]"
                role="img"
                aria-label="مخطط أعمدة لمشاهدات أحدث المقاطع"
              >
                {[0.25, 0.5, 0.75, 1].map((step) => {
                  const y = 175 - step * 140;
                  return (
                    <g key={step}>
                      <line
                        x1="28"
                        x2="540"
                        y1={y}
                        y2={y}
                        stroke="rgba(255,255,255,0.08)"
                        strokeDasharray="4 4"
                      />
                      <text
                        x="22"
                        y={y + 4}
                        fill="#94a3b8"
                        fontSize="10"
                        textAnchor="end"
                      >
                        {formatCompactCount(maxViews * step)}
                      </text>
                    </g>
                  );
                })}
                {chartPosts.map((post, idx) => {
                  const slotW = 500 / chartPosts.length;
                  const barW = Math.min(48, slotW * 0.55);
                  const x = 34 + idx * slotW + (slotW - barW) / 2;
                  const barH = Math.max(8, (post.viewsCount / maxViews) * 140);
                  const y = 175 - barH;
                  return (
                    <g key={post.id} onClick={() => onOpenPost(post.id)} className="cursor-pointer">
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={barH}
                        rx="8"
                        fill={idx === 0 ? '#FF2D55' : '#38bdf8'}
                        opacity={idx === 0 ? '0.95' : '0.8'}
                      />
                      <text
                        x={x + barW / 2}
                        y={y - 6}
                        fill="#e2e8f0"
                        fontSize="11"
                        fontWeight="700"
                        textAnchor="middle"
                      >
                        {formatCompactCount(post.viewsCount)}
                      </text>
                      <text
                        x={x + barW / 2}
                        y="198"
                        fill="#94a3b8"
                        fontSize="10"
                        textAnchor="middle"
                      >
                        {post.caption.slice(0, 9)}
                        {post.caption.length > 9 ? '…' : ''}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/15 bg-[#0B0C10] py-12 text-center">
              <BarChart3 className="h-7 w-7 text-slate-500" />
              <p className="text-xs text-slate-400">
                انشر أول مقطع لك لتبدأ متابعة إحصائيات المشاهدات والتفاعل هنا.
              </p>
              <button
                type="button"
                onClick={onOpenCreate}
                className="rounded-xl bg-[#FF2D55] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e6264b]"
              >
                انشر مقطعاً الآن
              </button>
            </div>
          )}
        </section>

        {/* Interactive 70/30 Gift Earnings Estimator */}
        <section
          aria-label="حاسبة أرباح الهدايا"
          className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Gift className="h-4 w-4 text-emerald-400" />
              <span>حاسبة أرباح الهدايا (70/30 صافي)</span>
            </h2>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#0B0C10] p-3">
            <GiftArtwork shape={selectedGift.shape} className="h-14 w-14 shrink-0" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <select
                value={selectedGiftId}
                onChange={(e) => setSelectedGiftId(e.target.value)}
                aria-label="اختيار الهدية للحساب"
                className="h-9 w-full rounded-lg border border-white/10 bg-[#14161D] px-2.5 text-xs font-semibold text-white focus:border-[#FF2D55] focus:outline-none"
              >
                {GIFT_CATALOG.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} — {(g.egpValue ?? Math.round(g.coins / 2)).toLocaleString('en-US')} ج.م
                  </option>
                ))}
              </select>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>عدد الهدايا في البث:</span>
                <span className="font-bold text-white tabular-nums">{giftQty}x</span>
              </div>
            </div>
          </div>

          <input
            type="range"
            min={1}
            max={20}
            value={giftQty}
            onChange={(e) => setGiftQty(Number(e.target.value))}
            aria-label="عدد الهدايا المتوقع"
            className="w-full accent-[#FF2D55]"
          />

          <div className="space-y-2 rounded-xl border border-white/10 bg-[#0B0C10] p-3.5 text-xs">
            <div className="flex items-center justify-between text-slate-300">
              <span>إجمالي قيمة الدعم</span>
              <span className="font-bold text-white tabular-nums">
                {estTotalEgp.toLocaleString('en-US')} ج.م ({totalEstCoins.toLocaleString('en-US')} عملة)
              </span>
            </div>
            <div className="flex items-center justify-between text-emerald-300">
              <span>صافي ربحك (70% بعد الرسوم)</span>
              <span className="font-bold tabular-nums">
                {estCreatorEgp.toLocaleString('en-US')} ج.م ({estSplit.creatorShare.toLocaleString('en-US')} عملة)
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>صافي المنصة (30% بعد الرسوم)</span>
              <span className="tabular-nums">
                {estPlatformEgp.toLocaleString('en-US')} ج.م ({estSplit.platformFee.toLocaleString('en-US')} عملة)
              </span>
            </div>
          </div>
          {onOpenAgreement && (
            <CreatorAgreementInlineLine onOpenAgreement={onOpenAgreement} />
          )}
        </section>
      </div>

      {/* Content Manager Table / List */}
      <section aria-label="إدارة محتوى المبدع" className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">إدارة مقاطعك ({ownPosts.length})</h2>
          <button
            type="button"
            onClick={onOpenCreate}
            className="text-xs font-semibold text-[#FF2D55] hover:underline"
          >
            + رفع مقطع جديد
          </button>
        </div>

        {ownPosts.length === 0 ? (
          <p className="rounded-xl bg-[#0B0C10] px-4 py-8 text-center text-xs text-slate-400">
            لا توجد مقاطع منشورة باسمك بعد — اضغط على «إنشاء مقطع جديد» للبدء.
          </p>
        ) : (
          <div className="divide-y divide-white/10">
            {ownPosts.map((post) => {
              const isEditing = editingPostId === post.id;
              return (
                <div
                  key={post.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    {isEditing ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            aria-label="تعديل وصف المقطع"
                            className="h-9 flex-1 rounded-lg border border-[#FF2D55] bg-[#0B0C10] px-3 text-xs text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(post.id)}
                            aria-label="حفظ التعديل"
                            className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500 text-white hover:bg-emerald-600"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPostId(null);
                              setEditError(null);
                            }}
                            aria-label="إلغاء التعديل"
                            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-white/20"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        {editError && (
                          <p className="text-[11px] text-rose-400">{editError}</p>
                        )}
                      </div>
                    ) : (
                      <>
                        <p className="truncate text-sm font-semibold text-white">{post.caption}</p>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 tabular-nums">
                          <span>{post.category}</span>
                          <span>{formatCompactCount(post.viewsCount)} مشاهدة</span>
                          <span>{formatCompactCount(post.likesCount)} إعجاب</span>
                          <span>{formatCompactCount(post.commentsCount)} تعليق</span>
                          <span className="text-amber-300">
                            {post.giftsReceivedCoins} عملة هدايا
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenPost(post.id)}
                        className="flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-[#0B0C10] px-2.5 text-xs text-slate-200 hover:border-white/25 hover:text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>عرض</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPostId(post.id);
                          setEditDraft(post.caption);
                          setEditError(null);
                        }}
                        aria-label={`تعديل وصف ${post.caption}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#0B0C10] text-slate-300 hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePost(post.id)}
                        aria-label={`حذف ${post.caption}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/25"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Privacy & Content Defaults */}
      {privacyControls && onUpdatePrivacyControls && (
        <section
          aria-label="إعدادات الخصوصية والافتراضيات للمحتوى"
          className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Lock className="h-4 w-4 text-sky-400" />
              <span>إعدادات الخصوصية والافتراضيات للمحتوى</span>
            </h2>
            <span className="text-[11px] text-slate-400">
              تُطبّق تلقائياً على كل مقطع جديد
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0C10] p-3.5 text-xs">
              <div className="space-y-0.5">
                <p className="font-bold text-white">حساب خاص (Private Account)</p>
                <p className="text-slate-400">يقتصر المحتوى الجديد والرسائل على المتابعين فقط.</p>
              </div>
              <input
                type="checkbox"
                checked={privacyControls.isPrivateAccount}
                onChange={(e) =>
                  onUpdatePrivacyControls({ isPrivateAccount: e.target.checked })
                }
                className="h-4 w-4 accent-[#FF2D55]"
              />
            </label>

            <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-3.5 space-y-1.5 text-xs">
              <label htmlFor="studio-dm-perm" className="block font-bold text-white">
                من يمكنه مراسلتك؟
              </label>
              <select
                id="studio-dm-perm"
                value={privacyControls.dmPermission}
                onChange={(e) =>
                  onUpdatePrivacyControls({ dmPermission: e.target.value as DmPermission })
                }
                className="h-9 w-full rounded-lg border border-white/15 bg-[#14161D] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
              >
                <option value="everyone">الجميع</option>
                <option value="followers">المتابعون فقط</option>
                <option value="none">لا أحد (إغلاق الرسائل الخاصة)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3 text-xs">
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0C10] px-3.5 py-2.5 text-slate-200">
              <span>السماح بالدويتو افتراضياً</span>
              <input
                type="checkbox"
                checked={privacyControls.defaultAllowDuet}
                onChange={(e) =>
                  onUpdatePrivacyControls({ defaultAllowDuet: e.target.checked })
                }
                className="h-4 w-4 accent-[#FF2D55]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0C10] px-3.5 py-2.5 text-slate-200">
              <span>السماح بالتحميل افتراضياً</span>
              <input
                type="checkbox"
                checked={privacyControls.defaultAllowDownload}
                onChange={(e) =>
                  onUpdatePrivacyControls({ defaultAllowDownload: e.target.checked })
                }
                className="h-4 w-4 accent-[#FF2D55]"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0C10] px-3.5 py-2.5 text-slate-200">
              <span>السماح بإعادة النشر افتراضياً</span>
              <input
                type="checkbox"
                checked={privacyControls.defaultAllowRepost}
                onChange={(e) =>
                  onUpdatePrivacyControls({ defaultAllowRepost: e.target.checked })
                }
                className="h-4 w-4 accent-[#FF2D55]"
              />
            </label>
          </div>
        </section>
      )}
    </div>
  );
}
