import { useEffect, useState } from 'react';
import {
  Heart,
  Music2,
  Pause,
  Play,
  PlusSquare,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AudioTrack } from '../types/audio';
import type { ReelPost } from '../types/social';
import { audioService } from '../services/audioService';
import { soundEngine } from '../utils/audioSynth';
import { formatCompactCount } from '../utils/socialEngine';
import { KineticCanvas } from './KineticCanvas';

interface SoundDetailModalProps {
  soundTitle: string | null;
  posts: ReelPost[];
  audioTracks?: AudioTrack[];
  favoriteIds?: string[];
  onToggleFavorite?: (trackId: string) => void;
  onClose: () => void;
  onOpenPost: (postId: string) => void;
  onUseSound: (
    soundTitle: string,
    mood: ReelPost['soundMood'],
    track?: AudioTrack
  ) => void;
}

export function SoundDetailModal({
  soundTitle,
  posts,
  audioTracks = [],
  favoriteIds = [],
  onToggleFavorite,
  onClose,
  onOpenPost,
  onUseSound,
}: SoundDetailModalProps) {
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);

  useEffect(() => {
    setIsPlayingPreview(false);
    return () => {
      soundEngine.stop();
    };
  }, [soundTitle]);

  if (!soundTitle) return null;

  const matchingPosts = posts.filter((p) => p.soundTitle === soundTitle);
  const catalogMatch = audioTracks.find(
    (t) => t.title === soundTitle || soundTitle.startsWith(t.title)
  );
  const mood: ReelPost['soundMood'] =
    catalogMatch?.mood ?? matchingPosts[0]?.soundMood ?? 'electronic';
  const artist =
    catalogMatch?.artist ?? matchingPosts[0]?.soundArtist ?? 'مبدع نبض';
  const license =
    catalogMatch?.license ?? matchingPosts[0]?.soundLicense ?? 'demo';
  const licenseMeta = audioService.getLicenseMeta(license);
  const totalViews = matchingPosts.reduce((s, p) => s + p.viewsCount, 0);
  const isFav = catalogMatch ? favoriteIds.includes(catalogMatch.id) : false;

  const togglePreview = () => {
    if (isPlayingPreview) {
      soundEngine.stop();
      setIsPlayingPreview(false);
    } else {
      soundEngine.start(mood, {
        audioUrl: catalogMatch?.audioUrl ?? matchingPosts[0]?.soundAudioUrl,
        bpm: catalogMatch?.bpm,
      });
      setIsPlayingPreview(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`صفحة الصوت: ${soundTitle}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
    >
      <div className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#14161D] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2">
            <Music2 className="h-5 w-5 text-[#FF2D55]" />
            <h2 className="text-base font-bold text-white">صفحة الصوت</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.stop();
              onClose();
            }}
            aria-label="إغلاق صفحة الصوت"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-white/10 bg-[#0B0C10] p-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={togglePreview}
                aria-label={isPlayingPreview ? 'إيقاف معاينة الصوت' : 'تشغيل معاينة الصوت'}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FF2D55] text-white hover:bg-[#e6264b]"
              >
                {isPlayingPreview ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-white" />}
              </button>
              <div className="min-w-0 space-y-1">
                <p className="truncate text-sm font-bold text-white">{soundTitle}</p>
                <p className="text-xs text-slate-400 truncate">
                  {artist}
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">
                    {matchingPosts.length === 1
                      ? 'مقطع واحد'
                      : matchingPosts.length === 2
                        ? 'مقطعان'
                        : matchingPosts.length >= 3 && matchingPosts.length <= 10
                          ? `${matchingPosts.length} مقاطع`
                          : `${matchingPosts.length} مقطع`}{' '}
                    · {formatCompactCount(totalViews)} مشاهدة
                  </span>
                </p>
                <span
                  className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-semibold ${licenseMeta.className}`}
                >
                  {licenseMeta.label}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {catalogMatch && onToggleFavorite && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(catalogMatch.id)}
                  aria-label={isFav ? 'إزالة من المفضلة' : 'حفظ الصوت في المفضلة'}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                    isFav
                      ? 'border-[#FF2D55]/50 bg-[#FF2D55]/15 text-[#FF2D55]'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:text-white'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFav ? 'fill-[#FF2D55]' : ''}`} />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  soundEngine.stop();
                  onClose();
                  onUseSound(soundTitle, mood, catalogMatch);
                }}
                className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-[#0B0C10] hover:bg-slate-200 whitespace-nowrap"
              >
                <PlusSquare className="h-4 w-4" />
                <span>استخدام هذا الصوت</span>
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-[#0B0C10]/60 px-3.5 py-2.5 text-[11px] text-slate-300">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
            <span>{licenseMeta.notice}</span>
          </div>

          {catalogMatch?.tags && catalogMatch.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {catalogMatch.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg border border-white/10 bg-[#0B0C10] px-2.5 py-1 text-[11px] text-slate-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {matchingPosts.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/10 py-10 text-center text-xs text-slate-400">
              لا توجد مقاطع منشورة بهذا الصوت بعد — كن أول من يستخدمه!
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {matchingPosts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    soundEngine.stop();
                    onClose();
                    onOpenPost(p.id);
                  }}
                  className="group relative aspect-[9/14] overflow-hidden rounded-2xl border border-white/10 bg-[#0B0C10]"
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
  );
}
