import { CheckCircle2, Gift, MessageCircle, Play, X } from 'lucide-react';
import type { Creator, ReelPost } from '../types/social';
import { formatCompactCount } from '../utils/socialEngine';
import { Avatar } from './Avatar';
import { CreatorAgreementInlineLine } from './CreatorAgreementModal';
import { KineticCanvas } from './KineticCanvas';
import { GazaSupportBadge } from './PalestineInitiativeCard';

interface CreatorProfileModalProps {
  creator: Creator | null;
  posts: ReelPost[];
  onClose: () => void;
  onToggleFollow: (creatorId: string) => void;
  onMessageCreator: (creatorId: string) => void;
  onOpenPost: (postId: string) => void;
  onGiftPost: (postId: string) => void;
  onGiftCreator?: (creatorId: string) => void;
  onOpenAgreement?: () => void;
  freeLaunchMode?: boolean;
}

export function CreatorProfileModal({
  creator,
  posts,
  onClose,
  onToggleFollow,
  onMessageCreator,
  onOpenPost,
  onGiftPost,
  onGiftCreator,
  onOpenAgreement,
  freeLaunchMode = false,
}: CreatorProfileModalProps) {
  if (!creator) return null;

  const creatorPosts = posts.filter((p) => p.creatorId === creator.id);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`ملف المبدع ${creator.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#14161D] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="text-base font-bold text-white">حساب المبدع</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق ملف المبدع"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-4">
              <Avatar
                name={creator.name}
                monogram={creator.avatarMonogram}
                avatarUrl={creator.avatarUrl}
                accent={creator.avatarAccent}
                size="xl"
              />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="text-lg font-bold text-white">{creator.name}</h3>
                  {creator.isVerified && (
                    <CheckCircle2 className="h-4 w-4 text-sky-400" aria-label="حساب موثق" />
                  )}
                  {creator.supportsGazaInitiative && <GazaSupportBadge compact />}
                </div>
                <p className="text-xs text-slate-400">
                  <bdi dir="ltr">@{creator.handle}</bdi>
                </p>
                <p className="text-xs leading-relaxed text-slate-200 max-w-md">{creator.bio}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleFollow(creator.id)}
                className={`h-10 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
                  creator.isFollowing
                    ? 'border border-white/15 bg-[#1B1E28] text-white hover:bg-white/10'
                    : 'bg-[#FF2D55] text-white hover:bg-[#e6264b]'
                }`}
              >
                {creator.isFollowing ? 'تتابعه' : 'متابعة'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onMessageCreator(creator.id);
                }}
                className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B0C10] px-4 text-xs font-semibold text-white hover:bg-white/10 whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 text-sky-400" />
                <span>مراسلة</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onGiftCreator) {
                    onClose();
                    onGiftCreator(creator.id);
                  } else if (creatorPosts[0]) {
                    const firstId = creatorPosts[0].id;
                    onClose();
                    onGiftPost(firstId);
                  }
                }}
                className="flex h-10 items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 whitespace-nowrap"
              >
                <Gift className="h-4 w-4" />
                <span>{freeLaunchMode ? 'دعم مجاني' : 'دعم'}</span>
              </button>
            </div>
          </div>

          {onOpenAgreement && !freeLaunchMode && (
            <CreatorAgreementInlineLine onOpenAgreement={onOpenAgreement} />
          )}

          <div className="grid grid-cols-3 divide-x divide-x-reverse divide-white/10 rounded-2xl border border-white/10 bg-[#0B0C10] py-3 text-center">
            <div>
              <p className="text-base font-bold text-white tabular-nums">
                {formatCompactCount(creator.followersCount)}
              </p>
              <p className="text-[11px] text-slate-400">متابع</p>
            </div>
            <div>
              <p className="text-base font-bold text-white tabular-nums">
                {formatCompactCount(creator.followingCount)}
              </p>
              <p className="text-[11px] text-slate-400">يتابع</p>
            </div>
            <div>
              <p className="text-base font-bold text-white tabular-nums">
                {formatCompactCount(creator.totalLikesCount)}
              </p>
              <p className="text-[11px] text-slate-400">إعجاب</p>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-300">
              مقاطع {creator.name} ({creatorPosts.length})
            </h4>
            {creatorPosts.length === 0 ? (
              <p className="rounded-2xl border border-white/10 bg-[#0B0C10] p-6 text-center text-xs text-slate-400">
                لا توجد مقاطع منشورة حالياً.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {creatorPosts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPost(p.id);
                    }}
                    className="group relative aspect-[9/14] overflow-hidden rounded-2xl border border-white/10 bg-[#0B0C10] text-right"
                  >
                    {p.mediaType === 'image' && p.mediaUrl ? (
                      <img
                        src={p.mediaUrl}
                        alt={p.caption}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : p.mediaType === 'video' && p.mediaUrl ? (
                      <video src={p.mediaUrl} muted playsInline className="h-full w-full object-cover" />
                    ) : (
                      <KineticCanvas theme={p.kineticTheme ?? 'aurora'} isPlaying={false} />
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute bottom-2 right-2 flex items-center gap-1 text-xs font-semibold text-white tabular-nums">
                      <Play className="h-3.5 w-3.5 fill-white" />
                      {formatCompactCount(p.viewsCount)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
