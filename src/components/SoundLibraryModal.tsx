import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  Heart,
  Music2,
  Pause,
  Play,
  Search,
  ShieldCheck,
  Sliders,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AudioCategoryId, AudioMixSettings, AudioTag, AudioTrack } from '../types/audio';
import { audioService } from '../services/audioService';
import { dataService } from '../services/dataService';
import { MEDIA_CONSTRAINTS } from '../services/videoService';
import { soundEngine } from '../utils/audioSynth';
import { formatCompactCount } from '../utils/socialEngine';

interface SoundLibraryModalProps {
  isOpen: boolean;
  tracks: AudioTrack[];
  favoriteIds: string[];
  catalogMode: 'demo' | 'remote';
  currentUserName: string;
  initialMix: AudioMixSettings;
  onClose: () => void;
  onToggleFavorite: (trackId: string) => void;
  onAddOriginalTrack: (track: AudioTrack) => void;
  onConfirmSelection: (mix: AudioMixSettings) => void;
}

export function SoundLibraryModal({
  isOpen,
  tracks,
  favoriteIds,
  catalogMode,
  currentUserName,
  initialMix,
  onClose,
  onToggleFavorite,
  onAddOriginalTrack,
  onConfirmSelection,
}: SoundLibraryModalProps) {
  const [category, setCategory] = useState<AudioCategoryId>('trending');
  const [selectedTag, setSelectedTag] = useState<AudioTag | 'all'>('all');
  const [query, setQuery] = useState('');
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string | undefined>(initialMix.trackId);
  const [startSeconds, setStartSeconds] = useState<number>(initialMix.startSeconds);
  const [musicVolume, setMusicVolume] = useState<number>(initialMix.musicVolume);
  const [cameraVolume, setCameraVolume] = useState<number>(initialMix.cameraVolume);
  const [muteCamera, setMuteCamera] = useState<boolean>(initialMix.muteCamera);

  const [showUploadPanel, setShowUploadPanel] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadMood, setUploadMood] = useState<AudioTrack['mood']>('electronic');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      soundEngine.stop();
      setPlayingTrackId(null);
      return;
    }
    setSelectedTrackId(initialMix.trackId);
    setStartSeconds(initialMix.startSeconds);
    setMusicVolume(initialMix.musicVolume);
    setCameraVolume(initialMix.cameraVolume);
    setMuteCamera(initialMix.muteCamera);
    setUploadError(null);
    setUploadSuccess(null);
    return () => {
      soundEngine.stop();
    };
  }, [isOpen, initialMix]);

  const filteredTracks = useMemo(
    () =>
      audioService.filterTracks(tracks, {
        category,
        tag: selectedTag,
        query,
        favoriteIds,
      }),
    [tracks, category, selectedTag, query, favoriteIds]
  );

  const selectedTrack = useMemo(
    () => tracks.find((t) => t.id === selectedTrackId) ?? null,
    [tracks, selectedTrackId]
  );

  if (!isOpen) return null;

  const maxStart = selectedTrack ? Math.max(0, selectedTrack.durationSeconds - 3) : 15;

  const handleTogglePreview = (track: AudioTrack) => {
    if (playingTrackId === track.id) {
      soundEngine.stop();
      setPlayingTrackId(null);
      return;
    }
    soundEngine.start(track.mood, {
      audioUrl: track.audioUrl,
      startSeconds: track.id === selectedTrackId ? startSeconds : 0,
      volume: musicVolume,
      bpm: track.bpm,
    });
    setPlayingTrackId(track.id);
  };

  const handleSelectTrack = (track: AudioTrack) => {
    setSelectedTrackId(track.id);
    setStartSeconds(0);
    setUploadError(null);
  };

  const handleMusicVolumeChange = (next: number) => {
    setMusicVolume(next);
    if (playingTrackId) {
      soundEngine.setVolume(next);
    }
  };

  const handleUploadFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploadSuccess(null);
    setIsUploading(true);
    try {
      const token = await dataService.auth.getIdToken().catch(() => null);
      const { track } = await audioService.uploadOriginal({
        file,
        title: uploadTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
        artist: currentUserName,
        mood: uploadMood,
        authToken: token,
      });
      onAddOriginalTrack(track);
      setSelectedTrackId(track.id);
      setStartSeconds(0);
      setUploadTitle('');
      setShowUploadPanel(false);
      setCategory('original');
      setUploadSuccess(`تمت إضافة «${track.title}» إلى أصواتك الأصلية.`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'تعذر رفع المقطع الصوتي.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleApply = () => {
    soundEngine.stop();
    setPlayingTrackId(null);
    const chosen = selectedTrack;
    onConfirmSelection({
      trackId: chosen?.id,
      soundTitle: chosen?.title ?? initialMix.soundTitle,
      soundArtist: chosen?.artist ?? initialMix.soundArtist,
      soundMood: chosen?.mood ?? initialMix.soundMood,
      soundAudioUrl: chosen?.audioUrl ?? initialMix.soundAudioUrl,
      soundLicense: chosen?.license ?? initialMix.soundLicense,
      startSeconds: Math.min(startSeconds, maxStart),
      musicVolume,
      cameraVolume,
      muteCamera,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مكتبة الصوتيات والترندات"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5"
    >
      <div className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#14161D] shadow-2xl">
        {/* Header */}
        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FF2D55]/15 text-[#FF2D55]">
              <Music2 className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-white">مكتبة الصوتيات والترندات</h2>
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                  {catalogMode === 'remote' ? 'كتالوج مباشر' : 'وضع Demo محلي'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                معاينة سريعة، مزج صوت الكاميرا، وترخيص واضح لكل مقطع
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowUploadPanel((v) => !v);
                setUploadError(null);
              }}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:bg-white/10 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5 text-[#FF2D55]" />
              <span>رفع صوت أصلي</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.stop();
                onClose();
              }}
              aria-label="إغلاق مكتبة الصوتيات"
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Copyright Notice Strip */}
        <div className="flex items-center gap-2 border-b border-white/10 bg-[#0B0C10]/70 px-5 py-2 text-[11px] text-slate-300">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            كل مقطع يحمل وسم ترخيص واضح (<span dir="ltr">Royalty-Free / Original / Demo</span>). تُحفظ ملفاتك الصوتية عبر مزوّد الوسائط بدون مفاتيح سرية أو روابط محمية في الواجهة.
          </span>
        </div>

        {/* Upload Original Audio Drawer */}
        {showUploadPanel && (
          <div className="border-b border-white/10 bg-[#0B0C10] px-5 py-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-white">
                رفع مقطع صوتي أصلي قصير (الحد الأقصى {MEDIA_CONSTRAINTS.maxAudioSizeMb}MB · {MEDIA_CONSTRAINTS.maxAudioDurationSeconds} ثانية)
              </p>
              <span className="text-[11px] text-slate-400">
                MP3, WAV, OGG, M4A, AAC
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto]">
              <input
                type="text"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="اسم الصوت الأصلي (مثلاً: موال قصير من الاستوديو)"
                className="h-10 rounded-xl border border-white/10 bg-[#14161D] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
              />
              <select
                value={uploadMood}
                onChange={(e) => setUploadMood(e.target.value as AudioTrack['mood'])}
                aria-label="طابع الصوت المرفوع"
                className="h-10 rounded-xl border border-white/10 bg-[#14161D] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
              >
                <option value="electronic">إيقاع إلكتروني</option>
                <option value="lofi">لو-فاي دافئ</option>
                <option value="ambient">أجواء هادئة</option>
                <option value="acoustic">أكوستيك ناعم</option>
              </select>
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#FF2D55] px-4 text-xs font-semibold text-white hover:bg-[#e6264b] disabled:opacity-50 whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{isUploading ? 'جارٍ الرفع...' : 'اختيار ملف'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/aac,audio/webm"
                onChange={handleUploadFile}
                className="hidden"
              />
            </div>
            {uploadError && (
              <p role="alert" className="text-xs font-medium text-rose-300">
                {uploadError}
              </p>
            )}
          </div>
        )}

        {uploadSuccess && (
          <div className="border-b border-emerald-500/20 bg-emerald-500/10 px-5 py-2 text-xs font-medium text-emerald-300">
            {uploadSuccess}
          </div>
        )}

        {/* Controls: Search + Categories + Tags */}
        <div className="space-y-3 border-b border-white/10 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث باسم المقطع أو الفنان أو الوسم..."
                aria-label="البحث في مكتبة الصوتيات"
                className="h-10 w-full rounded-xl border border-white/10 bg-[#0B0C10] pr-9 pl-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto" role="tablist" aria-label="أقسام الصوتيات">
              {audioService.categories.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(cat.id)}
                    className={`h-9 shrink-0 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#FF2D55] text-white'
                        : 'bg-[#0B0C10] text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedTag('all')}
              className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                selectedTag === 'all'
                  ? 'border-white/40 bg-white/15 text-white'
                  : 'border-white/10 bg-[#0B0C10] text-slate-400 hover:text-white'
              }`}
            >
              كل الوسوم
            </button>
            {audioService.tags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(active ? 'all' : tag)}
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[#FF2D55]/60 bg-[#FF2D55]/15 text-white'
                      : 'border-white/10 bg-[#0B0C10] text-slate-400 hover:text-white'
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Body: Track List + Audio Mix Sidebar */}
        <div className="grid flex-1 min-h-0 overflow-hidden md:grid-cols-[1fr_290px]">
          <div className="overflow-y-auto p-4 space-y-2">
            {filteredTracks.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 py-14 text-center">
                <Music2 className="h-8 w-8 text-slate-600 mb-2" />
                <p className="text-sm font-semibold text-slate-300">لا توجد مقاطع مطابقة</p>
                <p className="text-xs text-slate-500 mt-1">
                  جرّب تغيير البحث أو اختيار وسم آخر، أو ارفع مقطعك الأصلي.
                </p>
              </div>
            ) : (
              filteredTracks.map((track) => {
                const isSelected = selectedTrackId === track.id;
                const isPlaying = playingTrackId === track.id;
                const isFav = favoriteIds.includes(track.id);
                const licenseMeta = audioService.getLicenseMeta(track.license);
                return (
                  <div
                    key={track.id}
                    className={`flex items-center gap-3 rounded-2xl border p-3 transition-colors ${
                      isSelected
                        ? 'border-[#FF2D55]/60 bg-[#FF2D55]/10'
                        : 'border-white/10 bg-[#0B0C10]/80 hover:border-white/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleTogglePreview(track)}
                      aria-label={isPlaying ? `إيقاف معاينة ${track.title}` : `معاينة ${track.title}`}
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        isPlaying
                          ? 'bg-[#FF2D55] text-white'
                          : 'bg-white/10 text-white hover:bg-[#FF2D55]'
                      }`}
                    >
                      {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-white" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectTrack(track)}
                      className="min-w-0 flex-1 text-right space-y-1"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-bold text-white">{track.title}</span>
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${licenseMeta.className}`}
                        >
                          {licenseMeta.shortLabel}
                        </span>
                      </div>
                      <p className="truncate text-xs text-slate-400 tabular-nums">
                        <bdi>{track.artist}</bdi>
                        <span aria-hidden="true"> · </span>
                        <span>{track.durationSeconds} ث</span>
                        <span aria-hidden="true"> · </span>
                        <span>{formatCompactCount(track.usesCount)} استخدام</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                        {track.tags.slice(0, 3).map((tg) => (
                          <span key={tg}>#{tg}</span>
                        ))}
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(track.id)}
                        aria-label={isFav ? `إزالة ${track.title} من المفضلة` : `حفظ ${track.title} في المفضلة`}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                          isFav
                            ? 'text-[#FF2D55] bg-[#FF2D55]/15'
                            : 'text-slate-400 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${isFav ? 'fill-[#FF2D55]' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectTrack(track)}
                        aria-label={`اختيار ${track.title}`}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                          isSelected
                            ? 'border-[#FF2D55] bg-[#FF2D55] text-white'
                            : 'border-white/15 bg-white/5 text-slate-300 hover:text-white'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Audio Mix Sidebar */}
          <aside className="border-t md:border-t-0 md:border-r border-white/10 bg-[#0B0C10]/90 p-4 overflow-y-auto space-y-5">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Sliders className="h-4 w-4 text-[#FF2D55]" />
              <span>مزج الصوت ونقطة البداية</span>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#14161D] p-3 space-y-1">
              <p className="text-[11px] text-slate-400">المقطع المحدد</p>
              <p className="text-xs font-bold text-white truncate">
                {selectedTrack?.title ?? initialMix.soundTitle ?? 'صوت أصلي'}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {selectedTrack?.sourceLabel ?? 'صوت أصلي — نبض'}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">نقطة بداية المقطع</span>
                <span className="font-bold text-white tabular-nums">{startSeconds} ث</span>
              </div>
              <input
                type="range"
                min={0}
                max={maxStart}
                step={1}
                value={Math.min(startSeconds, maxStart)}
                onChange={(e) => setStartSeconds(Number(e.target.value))}
                aria-label="نقطة بداية المقطع الصوتي"
                className="w-full accent-[#FF2D55] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 tabular-nums">
                <span>0 ث</span>
                <span>{maxStart} ث</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <Music2 className="h-3.5 w-3.5 text-[#FF2D55]" />
                  صوت الموسيقى
                </span>
                <span className="font-bold text-white tabular-nums">
                  {Math.round(musicVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(musicVolume * 100)}
                onChange={(e) => handleMusicVolumeChange(Number(e.target.value) / 100)}
                aria-label="مستوى صوت الموسيقى"
                className="w-full accent-[#FF2D55] cursor-pointer"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-300">
                  {muteCamera ? (
                    <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-sky-400" />
                  )}
                  صوت الكاميرا
                </span>
                <span className="font-bold text-white tabular-nums">
                  {muteCamera ? 'مكتوم' : `${Math.round(cameraVolume * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                disabled={muteCamera}
                value={muteCamera ? 0 : Math.round(cameraVolume * 100)}
                onChange={(e) => setCameraVolume(Number(e.target.value) / 100)}
                aria-label="مستوى صوت الكاميرا"
                className="w-full accent-sky-400 cursor-pointer disabled:opacity-40"
              />
              <button
                type="button"
                onClick={() => setMuteCamera((v) => !v)}
                className={`flex h-9 w-full items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors ${
                  muteCamera
                    ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                    : 'border-white/15 bg-[#14161D] text-slate-300 hover:text-white'
                }`}
              >
                {muteCamera ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                <span>{muteCamera ? 'إلغاء كتم الكاميرا' : 'كتم صوت الكاميرا'}</span>
              </button>
            </div>
          </aside>
        </div>

        {/* Footer Actions */}
        <footer className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5">
          <p className="text-xs text-slate-400 truncate">
            {selectedTrack
              ? `تم تحديد: ${selectedTrack.title} (${selectedTrack.artist})`
              : 'اختر مقطعاً من القائمة أو عدّل المزج الصوتي'}
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.stop();
                onClose();
              }}
              className="h-10 rounded-xl border border-white/10 px-4 text-xs font-semibold text-slate-300 hover:bg-white/5"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="h-10 rounded-xl bg-[#FF2D55] px-5 text-xs font-bold text-white hover:bg-[#e6264b]"
            >
              اعتماد الصوت والمزج
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
