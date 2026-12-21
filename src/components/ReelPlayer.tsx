import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Captions,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  FileText,
  Flag,
  FolderPlus,
  Gift,
  Heart,
  MessageCircle,
  Music2,
  Pause,
  Play,
  Repeat2,
  Share2,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getCssFilter } from '../data/seedData';
import type { BookmarkCollection, Creator, ReelPost, UserProfile } from '../types/social';
import { soundEngine } from '../utils/audioSynth';
import { formatCompactCount } from '../utils/socialEngine';
import { Avatar } from './Avatar';
import { KineticCanvas } from './KineticCanvas';
import { GazaSupportBadge } from './PalestineInitiativeCard';
import { SnapLensOverlay } from './SnapLensOverlay';

interface ReelPlayerProps {
  post: ReelPost;
  duetSourcePost?: ReelPost;
  creator: Creator | UserProfile;
  collections: BookmarkCollection[];
  isOwnPost: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  isMuted: boolean;
  autoScroll: boolean;
  hasTopStrip?: boolean;
  onToggleMute: () => void;
  onToggleAutoScroll: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleLike: (postId: string) => void;
  onDoubleTapLike: (postId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onTogglePostInCollection: (collectionId: string, postId: string) => void;
  onOpenComments: (postId: string) => void;
  onOpenShare: (postId: string) => void;
  onOpenGift: (postId: string) => void;
  onStartDuet: (post: ReelPost, creatorHandle: string) => void;
  onToggleFollow: (creatorId: string) => void;
  onSelectHashtag: (tag: string) => void;
  onOpenCreatorProfile: (creatorId: string) => void;
  onOpenSound: (soundTitle: string) => void;
  onReportPost?: (post: ReelPost, creator: Creator | UserProfile) => void;
  onPostView?: (postId: string) => void;
  onPostComplete?: (postId: string) => void;
  onPostQuickSkip?: (postId: string) => void;
}

function formatSeconds(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ReelPlayer({
  post,
  duetSourcePost,
  creator,
  collections,
  isOwnPost,
  hasPrev,
  hasNext,
  isMuted,
  autoScroll,
  hasTopStrip = false,
  onToggleMute,
  onToggleAutoScroll,
  onPrev,
  onNext,
  onToggleLike,
  onDoubleTapLike,
  onToggleBookmark,
  onTogglePostInCollection,
  onOpenComments,
  onOpenShare,
  onOpenGift,
  onStartDuet,
  onToggleFollow,
  onSelectHashtag,
  onOpenCreatorProfile,
  onOpenSound,
  onReportPost,
  onPostView,
  onPostComplete,
  onPostQuickSkip,
}: ReelPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [clearMode, setClearMode] = useState(false);
  const [showPinnedCard, setShowPinnedCard] = useState(false);
  const [showCaptions, setShowCaptions] = useState(false);
  const [showFolderPicker, setShowFolderPicker] = useState(false);
  const [progress, setProgress] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5 | 2>(post.playbackSpeed ?? 1);
  const [imgFailed, setImgFailed] = useState(false);
  const [heartBurstKey, setHeartBurstKey] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const duetVideoRef = useRef<HTMLVideoElement | null>(null);
  const lastTapRef = useRef<number>(0);
  const touchStartYRef = useRef<number | null>(null);
  const autoAdvanceLockRef = useRef(false);
  const watchStartRef = useRef<number>(Date.now());
  const maxProgressRef = useRef<number>(0);
  const viewFiredRef = useRef<boolean>(false);
  const completeFiredRef = useRef<boolean>(false);

  useEffect(() => {
    const currentId = post.id;
    watchStartRef.current = Date.now();
    maxProgressRef.current = 0;
    viewFiredRef.current = false;
    completeFiredRef.current = false;

    setProgress(0);
    setIsPlaying(true);
    setImgFailed(false);
    setHeartBurstKey(null);
    setShowPinnedCard(false);
    setShowFolderPicker(false);
    setPlaybackRate(post.playbackSpeed ?? 1);
    autoAdvanceLockRef.current = false;

    const viewTimer = window.setTimeout(() => {
      if (!viewFiredRef.current) {
        viewFiredRef.current = true;
        onPostView?.(currentId);
      }
    }, 1500);

    return () => {
      window.clearTimeout(viewTimer);
      const elapsed = Date.now() - watchStartRef.current;
      if (elapsed < 2500 && maxProgressRef.current < 25 && !completeFiredRef.current) {
        onPostQuickSkip?.(currentId);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.id, post.playbackSpeed]);

  useEffect(() => {
    if (progress > maxProgressRef.current) {
      maxProgressRef.current = progress;
    }
    if (progress >= 85 && !completeFiredRef.current) {
      completeFiredRef.current = true;
      onPostComplete?.(post.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, post.id]);

  useEffect(() => {
    const shouldPlayMusic =
      !isMuted && isPlaying && (post.mediaType !== 'video' || Boolean(post.soundAudioUrl));
    if (shouldPlayMusic) {
      soundEngine.start(post.soundMood, {
        audioUrl: post.soundAudioUrl,
        startSeconds: post.soundStartSeconds,
        volume: post.soundMixVolume ?? 0.85,
      });
    } else {
      soundEngine.stop();
    }
    return () => {
      soundEngine.stop();
    };
  }, [
    isMuted,
    isPlaying,
    post.id,
    post.mediaType,
    post.soundMood,
    post.soundAudioUrl,
    post.soundStartSeconds,
    post.soundMixVolume,
  ]);

  useEffect(() => {
    const vid = videoRef.current;
    if (vid && post.mediaType === 'video') {
      vid.muted = isMuted || Boolean(post.cameraAudioMuted);
      vid.playbackRate = playbackRate;
      if (isPlaying) vid.play().catch(() => {});
      else vid.pause();
    }
    const duetVid = duetVideoRef.current;
    if (duetVid && duetSourcePost?.mediaType === 'video') {
      duetVid.muted = true;
      duetVid.playbackRate = playbackRate;
      if (isPlaying) duetVid.play().catch(() => {});
      else duetVid.pause();
    }
  }, [
    isPlaying,
    isMuted,
    playbackRate,
    post.mediaType,
    post.id,
    post.cameraAudioMuted,
    duetSourcePost?.mediaType,
  ]);

  useEffect(() => {
    if (!isPlaying || post.mediaType === 'video') return;
    const durationMs = Math.max(8, post.durationSeconds) * 1000;
    const tickMs = 100;
    const increment = (tickMs * playbackRate * 100) / durationMs;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + increment >= 100) {
          if (autoScroll && hasNext && !autoAdvanceLockRef.current) {
            autoAdvanceLockRef.current = true;
            window.setTimeout(() => onNext(), 120);
            return 100;
          }
          return 0;
        }
        return prev + increment;
      });
    }, tickMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, playbackRate, post.mediaType, post.durationSeconds, autoScroll, hasNext, onNext]);

  const handleStageTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      setHeartBurstKey(now);
      onDoubleTapLike(post.id);
      lastTapRef.current = 0;
      return;
    }
    lastTapRef.current = now;
    setIsPlaying((prev) => !prev);
  };

  const handleScrub = (val: number) => {
    setProgress(val);
    if (videoRef.current && post.mediaType === 'video' && videoRef.current.duration) {
      videoRef.current.currentTime = (val / 100) * videoRef.current.duration;
    }
  };

  const cycleSpeed = () => {
    setPlaybackRate((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
  };

  const handleBookmarkPress = () => {
    const becomingBookmarked = !post.isBookmarked;
    onToggleBookmark(post.id);
    if (becomingBookmarked) {
      setShowFolderPicker(true);
    } else {
      setShowFolderPicker(false);
    }
  };

  const isFollowing = 'isFollowing' in creator ? creator.isFollowing : false;
  const cssFilter = getCssFilter(post.visualFilter, post.filterIntensity ?? 100);
  const currentSec = (progress / 100) * post.durationSeconds;

  const renderPrimaryMedia = () => {
    if (post.mediaType === 'video' && post.mediaUrl) {
      return (
        <video
          ref={videoRef}
          src={post.mediaUrl}
          loop={!autoScroll}
          playsInline
          muted={isMuted || Boolean(post.cameraAudioMuted)}
          onEnded={() => {
            if (!completeFiredRef.current) {
              completeFiredRef.current = true;
              onPostComplete?.(post.id);
            }
            if (autoScroll && hasNext) onNext();
          }}
          onTimeUpdate={() => {
            const vid = videoRef.current;
            if (vid && vid.duration) {
              setProgress((vid.currentTime / vid.duration) * 100);
            }
          }}
          className="h-full w-full object-cover"
        />
      );
    }
    if (post.mediaType === 'image' && post.mediaUrl && !imgFailed) {
      return (
        <img
          src={post.mediaUrl}
          alt={post.caption}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover ${
            isPlaying ? 'animate-ken-burns' : 'animate-ken-burns-paused'
          }`}
        />
      );
    }
    return <KineticCanvas theme={post.kineticTheme ?? 'aurora'} isPlaying={isPlaying} />;
  };

  const renderDuetOriginalMedia = (source: ReelPost) => {
    if (source.mediaType === 'video' && source.mediaUrl) {
      return (
        <video
          ref={duetVideoRef}
          src={source.mediaUrl}
          loop
          playsInline
          muted
          className="h-full w-full object-cover"
        />
      );
    }
    if (source.mediaType === 'image' && source.mediaUrl) {
      return (
        <img
          src={source.mediaUrl}
          alt={source.caption}
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover ${
            isPlaying ? 'animate-ken-burns' : 'animate-ken-burns-paused'
          }`}
        />
      );
    }
    return <KineticCanvas theme={source.kineticTheme ?? 'pulse'} isPlaying={isPlaying} />;
  };

  return (
    <div
      data-testid="reel-stage"
      data-post-id={post.id}
      onTouchStart={(e) => {
        touchStartYRef.current = e.touches[0]?.clientY ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartYRef.current === null) return;
        const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
        const delta = touchStartYRef.current - endY;
        touchStartYRef.current = null;
        if (delta > 60 && hasNext) onNext();
        else if (delta < -60 && hasPrev) onPrev();
      }}
      className="relative flex w-full flex-1 min-h-0 lg:flex-initial items-center justify-center gap-4 lg:gap-5"
    >
      {/* 9:16 Cinema Video Frame */}
      <div className="relative h-full w-full max-w-[430px] lg:h-[min(82vh,760px)] lg:w-[min(420px,46vh)] overflow-hidden lg:rounded-3xl bg-[#14161D] lg:border lg:border-white/10 shadow-2xl">
        {/* Media Layer (Single or Split-Screen Duet) */}
        {duetSourcePost ? (
          <div className="grid h-full w-full grid-cols-2 gap-0.5 bg-black">
            <div className="relative h-full w-full overflow-hidden">
              <div style={{ filter: cssFilter }} className="h-full w-full">
                {renderPrimaryMedia()}
              </div>
              <SnapLensOverlay
                lens={post.arLens}
                scale={post.lensScale}
                offsetY={post.lensOffsetY}
              />
              <span
                className={`pointer-events-none absolute ${
                  hasTopStrip ? 'top-14 lg:top-24' : 'top-24'
                } right-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white`}
              >
                ردك
              </span>
            </div>
            <div className="relative h-full w-full overflow-hidden">
              <div
                style={{
                  filter: getCssFilter(
                    duetSourcePost.visualFilter,
                    duetSourcePost.filterIntensity ?? 100
                  ),
                }}
                className="h-full w-full"
              >
                {renderDuetOriginalMedia(duetSourcePost)}
              </div>
              <SnapLensOverlay
                lens={duetSourcePost.arLens}
                scale={duetSourcePost.lensScale}
                offsetY={duetSourcePost.lensOffsetY}
              />
              <span
                className={`pointer-events-none absolute ${
                  hasTopStrip ? 'top-14 lg:top-24' : 'top-24'
                } left-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-amber-300`}
              >
                الأصلي
              </span>
            </div>
          </div>
        ) : (
          <div className="relative h-full w-full">
            <div style={{ filter: cssFilter }} className="h-full w-full">
              {renderPrimaryMedia()}
            </div>
            <SnapLensOverlay
              lens={post.arLens}
              scale={post.lensScale}
              offsetY={post.lensOffsetY}
            />
          </div>
        )}

        {/* Custom Creator Text Overlay */}
        {post.textOverlay && (
          <div
            className={`pointer-events-none absolute inset-x-6 z-10 flex justify-center ${
              post.textOverlay.position === 'top'
                ? 'top-24'
                : post.textOverlay.position === 'center'
                ? 'top-1/2 -translate-y-1/2'
                : 'bottom-44'
            }`}
          >
            <p
              style={{ color: post.textOverlay.color }}
              className="rounded-xl bg-black/50 px-3.5 py-1.5 text-center text-base font-bold backdrop-blur-sm shadow-lg"
            >
              {post.textOverlay.text}
            </p>
          </div>
        )}

        {/* Measured Contrast Scrims (hidden in Clear Mode) */}
        {!clearMode && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/95 via-black/50 to-transparent" />
          </>
        )}

        {/* Interactive Play/Pause & Double-Tap Surface */}
        <button
          type="button"
          onClick={handleStageTap}
          aria-label={isPlaying ? 'إيقاف المقطع مؤقتاً' : 'تشغيل المقطع'}
          className="absolute inset-0 z-10 flex items-center justify-center focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#FF2D55]"
        >
          {!isPlaying && (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md ring-1 ring-white/20">
              <Play className="h-7 w-7 fill-white translate-x-[-1px]" />
            </span>
          )}
        </button>

        {/* Double-tap heart burst feedback */}
        {heartBurstKey !== null && (
          <div
            key={heartBurstKey}
            aria-hidden="true"
            onAnimationEnd={() => setHeartBurstKey(null)}
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
          >
            <Heart className="h-24 w-24 fill-[#FF2D55] text-[#FF2D55] animate-heart-burst drop-shadow-lg" />
          </div>
        )}

        {/* Top Controls inside Reel Frame */}
        <div
          className={`absolute ${
            hasTopStrip ? 'top-3 lg:top-4' : 'top-12 lg:top-4'
          } left-3 right-3 z-20 flex items-center justify-between gap-2`}
        >
          {!clearMode ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md hover:bg-black/70 transition-colors"
              >
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md hover:bg-black/70 transition-colors"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={cycleSpeed}
                aria-label="تغيير سرعة التشغيل"
                className="h-9 rounded-full bg-black/50 px-2.5 text-[11px] font-semibold tabular-nums text-white backdrop-blur-md hover:bg-black/70 transition-colors"
              >
                {playbackRate}x
              </button>
              <button
                type="button"
                onClick={() => setShowCaptions((c) => !c)}
                aria-label={showCaptions ? 'إخفاء الترجمة النصية' : 'إظهار الترجمة النصية'}
                aria-pressed={showCaptions}
                className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                  showCaptions
                    ? 'bg-[#FF2D55] text-white'
                    : 'bg-black/50 text-white hover:bg-black/70'
                }`}
              >
                <Captions className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onToggleAutoScroll}
                aria-label={autoScroll ? 'إيقاف التمرير التلقائي' : 'تفعيل التمرير التلقائي'}
                aria-pressed={autoScroll}
                title="التشغيل التلقائي للمقطع التالي"
                className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                  autoScroll
                    ? 'bg-emerald-500 text-[#0B0C10]'
                    : 'bg-black/50 text-white hover:bg-black/70'
                }`}
              >
                <SkipForward className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setClearMode(true)}
                aria-label="تفعيل الوضع الصافي"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md hover:bg-black/70 transition-colors"
              >
                <EyeOff className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setClearMode(false)}
              aria-label="إلغاء الوضع الصافي"
              className="flex h-9 items-center gap-1.5 rounded-full bg-black/65 px-3.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-black/80"
            >
              <Eye className="h-4 w-4" />
              <span>إظهار الواجهة</span>
            </button>
          )}

          {!clearMode && (
            <span className="truncate text-[11px] font-medium text-slate-200 drop-shadow">
              {post.category} · {formatCompactCount(post.viewsCount)}
            </span>
          )}
        </div>

        {/* CC Subtitles Overlay */}
        {!clearMode && showCaptions && (
          <div className="pointer-events-none absolute bottom-44 left-16 right-4 lg:left-4 z-20 flex justify-center">
            <p className="rounded-xl bg-black/75 px-3.5 py-2 text-center text-xs leading-relaxed text-white backdrop-blur-md border border-white/10">
              {post.subtitleText || post.caption}
            </p>
          </div>
        )}

        {/* Quick Collection Picker after Bookmark */}
        {!clearMode && showFolderPicker && collections.length > 0 && (
          <div className="absolute bottom-28 left-4 right-4 z-30 rounded-2xl border border-white/15 bg-[#14161D]/95 p-3 backdrop-blur-md shadow-2xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <FolderPlus className="h-3.5 w-3.5" />
                حفظ في مجلد مفضلة:
              </span>
              <button
                type="button"
                onClick={() => setShowFolderPicker(false)}
                aria-label="إغلاق قائمة المجلدات"
                className="text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {collections.map((col) => {
                const inside = col.postIds.includes(post.id);
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => onTogglePostInCollection(col.id, post.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      inside
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                        : 'border-white/10 bg-[#0B0C10] text-slate-300 hover:text-white'
                    }`}
                  >
                    {inside ? '✓ ' : '+ '}
                    {col.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Pinned Info Card Drawer (if post has pinnedCard) */}
        {!clearMode && showPinnedCard && post.pinnedCard && (
          <div className="absolute bottom-24 left-4 right-4 z-30 rounded-2xl border border-white/15 bg-[#14161D]/95 p-4 backdrop-blur-md shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">{post.pinnedCard.title}</h3>
              <button
                type="button"
                onClick={() => setShowPinnedCard(false)}
                aria-label="إغلاق البطاقة"
                className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-slate-200">
              {post.pinnedCard.items.map((item, idx) => (
                <li key={idx}>• {item}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Bottom Creator & Caption Overlay */}
        {!clearMode && (
          <div className="absolute bottom-7 left-16 right-4 lg:left-4 z-20 space-y-2">
            {post.duetCreatorHandle && (
              <p className="text-xs font-semibold text-amber-300">
                رد دويتو على <bdi dir="ltr">@{post.duetCreatorHandle}</bdi>
              </p>
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenCreatorProfile(creator.id)}
                className="flex min-w-0 items-center gap-2.5 text-right group focus-visible:outline-2 focus-visible:outline-[#FF2D55] rounded-xl"
              >
                <Avatar
                  name={creator.name}
                  monogram={creator.avatarMonogram}
                  avatarUrl={creator.avatarUrl}
                  accent={creator.avatarAccent}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-white group-hover:underline">
                      {creator.name}
                    </span>
                    {creator.isVerified && (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-sky-400"
                        aria-label="حساب موثق"
                      />
                    )}
                    {creator.supportsGazaInitiative && <GazaSupportBadge compact />}
                  </div>
                  <p className="text-xs text-slate-300">
                    <bdi dir="ltr">@{creator.handle}</bdi> · {post.createdAtLabel}
                  </p>
                </div>
              </button>

              {!isOwnPost && (
                <button
                  type="button"
                  onClick={() => onToggleFollow(creator.id)}
                  className={`mr-1 shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isFollowing
                      ? 'bg-white/15 text-white hover:bg-white/25'
                      : 'bg-[#FF2D55] text-white hover:bg-[#e6264b]'
                  }`}
                >
                  {isFollowing ? 'تتابعه' : 'متابعة'}
                </button>
              )}
            </div>

            <p className="text-sm leading-relaxed text-slate-100 line-clamp-2">{post.caption}</p>

            {/* Unboxed typographic hashtags + Pinned Card trigger */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-300">
              {post.hashtags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelectHashtag(tag)}
                  className="hover:text-white hover:underline transition-colors"
                >
                  #{tag}
                </button>
              ))}
              {post.pinnedCard && (
                <button
                  type="button"
                  onClick={() => setShowPinnedCard((s) => !s)}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-300 hover:text-emerald-200"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{post.pinnedCard.title}</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenSound(post.soundTitle)}
              aria-label={`فتح صفحة الصوت: ${post.soundTitle}`}
              className="flex items-center gap-2 rounded-lg bg-black/35 px-2.5 py-1 text-xs text-slate-100 hover:bg-black/55 hover:text-white transition-colors max-w-[260px] overflow-hidden backdrop-blur-sm"
            >
              <Music2
                className={`h-3.5 w-3.5 shrink-0 text-[#FF2D55] ${
                  isPlaying ? 'animate-spin-disc' : ''
                }`}
              />
              <span className="relative flex-1 min-w-0 overflow-hidden">
                <span
                  className={`gap-6 text-xs font-medium ${
                    isPlaying ? 'animate-sound-ticker' : 'animate-sound-ticker-paused'
                  }`}
                >
                  <span>
                    {post.soundTitle}
                    {post.soundArtist ? ` — ${post.soundArtist}` : ''}
                  </span>
                  <span aria-hidden="true">
                    {post.soundTitle}
                    {post.soundArtist ? ` — ${post.soundArtist}` : ''}
                  </span>
                </span>
              </span>
            </button>
          </div>
        )}

        {/* Mobile Floating Action Rail inside frame */}
        {!clearMode && (
          <div className="lg:hidden absolute bottom-7 left-2.5 z-20 flex flex-col items-center gap-1.5 sm:gap-2">
            <ActionRailButtons
              post={post}
              creator={creator}
              isPlaying={isPlaying}
              onToggleLike={() => onToggleLike(post.id)}
              onOpenComments={() => onOpenComments(post.id)}
              onToggleBookmark={handleBookmarkPress}
              onOpenGift={() => onOpenGift(post.id)}
              onStartDuet={() => onStartDuet(post, creator.handle)}
              onOpenShare={() => onOpenShare(post.id)}
              onOpenSound={() => onOpenSound(post.soundTitle)}
              onReport={
                !isOwnPost && onReportPost ? () => onReportPost(post, creator) : undefined
              }
            />
          </div>
        )}

        {/* LTR Video Progress Scrubber + Time Readout */}
        {!clearMode && (
          <div
            dir="ltr"
            className="absolute bottom-0 left-0 right-0 z-20 flex items-center gap-2 px-3 pb-1.5"
          >
            <input
              type="range"
              min={0}
              max={100}
              step={0.5}
              value={progress}
              onChange={(e) => handleScrub(Number(e.target.value))}
              aria-label="شريط تقدم المقطع"
              style={{
                background: `linear-gradient(to right, #FF2D55 ${progress}%, rgba(255,255,255,0.22) ${progress}%)`,
              }}
              className="reel-scrubber flex-1 cursor-pointer"
            />
            <span className="shrink-0 font-mono text-[10px] font-semibold text-slate-200 tabular-nums">
              {formatSeconds(currentSec)} / {formatSeconds(post.durationSeconds)}
            </span>
          </div>
        )}
      </div>

      {/* Desktop Action Rail + Up/Down Navigation */}
      {!clearMode && (
        <div className="hidden lg:flex flex-col items-center justify-between h-[min(82vh,760px)] py-3">
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              disabled={!hasPrev}
              aria-label="المقطع السابق"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#14161D] text-white transition-colors hover:bg-[#1E222D] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!hasNext}
              aria-label="المقطع التالي"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#14161D] text-white transition-colors hover:bg-[#1E222D] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-col items-center gap-3">
            <ActionRailButtons
              post={post}
              creator={creator}
              isPlaying={isPlaying}
              onToggleLike={() => onToggleLike(post.id)}
              onOpenComments={() => onOpenComments(post.id)}
              onToggleBookmark={handleBookmarkPress}
              onOpenGift={() => onOpenGift(post.id)}
              onStartDuet={() => onStartDuet(post, creator.handle)}
              onOpenShare={() => onOpenShare(post.id)}
              onOpenSound={() => onOpenSound(post.soundTitle)}
              onReport={
                !isOwnPost && onReportPost ? () => onReportPost(post, creator) : undefined
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}

interface ActionRailButtonsProps {
  post: ReelPost;
  creator: Creator | UserProfile;
  isPlaying: boolean;
  onToggleLike: () => void;
  onOpenComments: () => void;
  onToggleBookmark: () => void;
  onOpenGift: () => void;
  onStartDuet: () => void;
  onOpenShare: () => void;
  onOpenSound: () => void;
  onReport?: () => void;
}

function ActionRailButtons({
  post,
  creator,
  isPlaying,
  onToggleLike,
  onOpenComments,
  onToggleBookmark,
  onOpenGift,
  onStartDuet,
  onOpenShare,
  onOpenSound,
  onReport,
}: ActionRailButtonsProps) {
  return (
    <>
      <button
        type="button"
        onClick={onToggleLike}
        aria-label={post.isLiked ? 'إلغاء الإعجاب' : 'إعجاب بالمقطع'}
        aria-pressed={post.isLiked}
        className="flex min-w-[44px] flex-col items-center gap-0.5 text-white group"
      >
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-full border transition-transform active:scale-90 ${
            post.isLiked
              ? 'border-[#FF2D55]/50 bg-[#FF2D55]/15 text-[#FF2D55]'
              : 'border-white/10 bg-[#14161D]/85 text-white group-hover:bg-[#1E222D]'
          }`}
        >
          <Heart className={`h-5 w-5 ${post.isLiked ? 'fill-[#FF2D55]' : ''}`} />
        </span>
        <span className="text-[11px] font-semibold tabular-nums" data-testid="like-count">
          {formatCompactCount(post.likesCount)}
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenComments}
        aria-label="عرض التعليقات"
        className="flex min-w-[44px] flex-col items-center gap-0.5 text-white group"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#14161D]/85 text-white transition-transform group-hover:bg-[#1E222D] active:scale-90">
          <MessageCircle className="h-5 w-5" />
        </span>
        <span className="text-[11px] font-semibold tabular-nums" data-testid="comment-count">
          {formatCompactCount(post.commentsCount)}
        </span>
      </button>

      <button
        type="button"
        onClick={onOpenGift}
        aria-label="دعم المبدع بنسبة 70% من الصافي"
        className="flex min-w-[44px] flex-col items-center gap-0.5 text-white group"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 transition-transform group-hover:bg-emerald-500/25 active:scale-90">
          <Gift className="h-4 w-4" />
        </span>
        <span className="text-[11px] font-semibold tabular-nums text-emerald-300">
          {formatCompactCount(post.giftsReceivedCoins)}
        </span>
      </button>

      <button
        type="button"
        onClick={onToggleBookmark}
        aria-label={post.isBookmarked ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
        aria-pressed={post.isBookmarked}
        className="flex min-w-[44px] flex-col items-center gap-0.5 text-white group"
      >
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-full border transition-transform active:scale-90 ${
            post.isBookmarked
              ? 'border-amber-400/50 bg-amber-400/15 text-amber-400'
              : 'border-white/10 bg-[#14161D]/85 text-white group-hover:bg-[#1E222D]'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${post.isBookmarked ? 'fill-amber-400' : ''}`} />
        </span>
        <span className="text-[11px] font-semibold tabular-nums">
          {formatCompactCount(post.bookmarksCount)}
        </span>
      </button>

      <button
        type="button"
        disabled={post.allowDuet === false}
        onClick={onStartDuet}
        aria-label={post.allowDuet === false ? 'الدويتو معطّل لهذا المقطع' : 'إنشاء رد دويتو'}
        title={post.allowDuet === false ? 'عطّل المبدع ميزة الدويتو لهذا المقطع' : 'دويتو'}
        className="flex min-w-[44px] flex-col items-center gap-0.5 text-white group disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#14161D]/85 text-white transition-transform group-hover:bg-[#1E222D] active:scale-90">
          <Repeat2 className="h-4 w-4" />
        </span>
        <span className="text-[11px] font-medium text-slate-300">دويتو</span>
      </button>

      {post.allowDownload !== false &&
        post.mediaUrl &&
        /^(https?:\/\/|\/|blob:)/i.test(post.mediaUrl.trim()) && (
        <a
          href={post.mediaUrl}
          download={`nabd-${post.id}`}
          aria-label="تحميل المقطع"
          title="تحميل المقطع"
          className="flex min-w-[44px] flex-col items-center gap-0.5 text-white group"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#14161D]/85 text-white transition-transform group-hover:bg-[#1E222D] active:scale-90">
            <Download className="h-4 w-4" />
          </span>
          <span className="text-[10px] font-medium text-slate-300">حفظ</span>
        </a>
      )}

      <button
        type="button"
        onClick={onOpenShare}
        aria-label="مشاركة وإعادة نشر"
        className="flex min-w-[44px] flex-col items-center gap-0.5 text-white group"
      >
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-full border transition-transform active:scale-90 ${
            post.isReposted
              ? 'border-sky-400/50 bg-sky-400/15 text-sky-300'
              : 'border-white/10 bg-[#14161D]/85 text-white group-hover:bg-[#1E222D]'
          }`}
        >
          <Share2 className="h-4 w-4" />
        </span>
        <span className="text-[11px] font-semibold tabular-nums">
          {formatCompactCount(post.sharesCount)}
        </span>
      </button>

      {onReport && (
        <button
          type="button"
          onClick={onReport}
          aria-label="إبلاغ أو حظر"
          title="إبلاغ أو حظر"
          className="flex min-w-[44px] flex-col items-center gap-0.5 text-slate-300 hover:text-rose-300 group"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#14161D]/85 transition-colors group-hover:border-rose-500/40 group-hover:bg-rose-500/15">
            <Flag className="h-3.5 w-3.5" />
          </span>
          <span className="text-[10px] font-medium">إبلاغ</span>
        </button>
      )}

      <button
        type="button"
        onClick={onOpenSound}
        aria-label={`فتح صفحة الصوت: ${post.soundTitle}`}
        className={`hidden sm:flex mt-0.5 h-9 w-9 items-center justify-center rounded-full border-2 border-white/20 bg-[#14161D] p-0.5 ${
          isPlaying ? 'animate-spin-disc' : 'animate-spin-disc-paused'
        }`}
      >
        <Avatar
          name={creator.name}
          monogram={creator.avatarMonogram}
          avatarUrl={creator.avatarUrl}
          accent={creator.avatarAccent}
          size="sm"
          className="h-6 w-6"
        />
      </button>
    </>
  );
}
