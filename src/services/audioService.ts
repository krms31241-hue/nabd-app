import type {
  AudioCatalogResponse,
  AudioCategoryId,
  AudioLicenseKind,
  AudioTag,
  AudioTrack,
  SoundLibraryPersistedState,
} from '../types/audio';
import {
  MEDIA_CONSTRAINTS,
  normalizeMimeType,
  uploadMedia,
  validateMediaConstraints,
} from './videoService';

export const AUDIO_LIBRARY_STORAGE_KEY = 'nabd_sound_library_v1';

export const AUDIO_TAGS: readonly AudioTag[] = [
  'ترند',
  'راب',
  'شعبي',
  'مؤثرات',
  'صوت أصلي',
  'هادئ',
  'إلكتروني',
  'أكوستيك',
] as const;

export const AUDIO_CATEGORIES: ReadonlyArray<{ id: AudioCategoryId; label: string }> = [
  { id: 'trending', label: 'الترند' },
  { id: 'latest', label: 'الأحدث' },
  { id: 'original', label: 'أصوات أصلية' },
  { id: 'favorites', label: 'المفضلة' },
  { id: 'all', label: 'الكل' },
] as const;

export const AUDIO_LICENSE_META: Record<
  AudioLicenseKind,
  { label: string; shortLabel: string; className: string; notice: string }
> = {
  royalty_free: {
    label: 'Royalty-Free · مرخّص مجاناً',
    shortLabel: 'Royalty-Free',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
    notice: 'مسموح باستخدامه داخل مقاطع نبض بدون مطالبات حقوق ملكية تجارية.',
  },
  original: {
    label: 'Original · صوت أصلي',
    shortLabel: 'Original',
    className: 'bg-sky-500/15 text-sky-300 border-sky-400/25',
    notice: 'صوت أصلي من رفع أو إنشاء مستخدم داخل نبض؛ يرجى احترام حقوق صاحبه.',
  },
  demo: {
    label: 'Demo · معاينة تجريبية',
    shortLabel: 'Demo',
    className: 'bg-amber-500/15 text-amber-300 border-amber-400/25',
    notice: 'مقطع معاينة محلي مولّد للعرض التجريبي فقط دون روابط محمية.',
  },
};

export const DEMO_AUDIO_TRACKS: AudioTrack[] = [
  {
    id: 'snd_desert_calm',
    title: 'سكون الصحراء',
    artist: 'طارق المنصور',
    mood: 'ambient',
    tags: ['ترند', 'هادئ', 'صوت أصلي'],
    durationSeconds: 24,
    usesCount: 14820,
    license: 'original',
    sourceLabel: 'صوت أصلي — نبض (معاينة)',
    isTrending: true,
    createdAt: '2026-12-18T10:00:00Z',
    bpm: 78,
  },
  {
    id: 'snd_warm_kitchen',
    title: 'إيقاع المطبخ الدافئ — Lo-Fi Mix',
    artist: 'نورة الشيف',
    mood: 'lofi',
    tags: ['ترند', 'هادئ'],
    durationSeconds: 28,
    usesCount: 22410,
    license: 'royalty_free',
    sourceLabel: 'Royalty-Free · مكتبة نبض الصوتية',
    isTrending: true,
    createdAt: '2026-12-17T14:30:00Z',
    bpm: 86,
  },
  {
    id: 'snd_asphalt_pulse',
    title: 'نبض الأسفلت — Electronic Drive',
    artist: 'فهد المحرك',
    mood: 'electronic',
    tags: ['ترند', 'إلكتروني'],
    durationSeconds: 22,
    usesCount: 18350,
    license: 'royalty_free',
    sourceLabel: 'Royalty-Free · مكتبة نبض الصوتية',
    isTrending: true,
    createdAt: '2026-12-16T18:00:00Z',
    bpm: 128,
  },
  {
    id: 'snd_cairo_rap_beat',
    title: 'إيقاع القاهرة الليلي',
    artist: 'استوديو نبض BeatLab',
    mood: 'electronic',
    tags: ['ترند', 'راب', 'إلكتروني'],
    durationSeconds: 26,
    usesCount: 9640,
    license: 'demo',
    sourceLabel: 'Demo · توليد صوتي تجريبي',
    isTrending: true,
    createdAt: '2026-12-19T08:15:00Z',
    bpm: 96,
  },
  {
    id: 'snd_shaabi_groove',
    title: 'دقة فرح شعبية (نسخة قصيرة)',
    artist: 'فرقة الحارة الصوتية',
    mood: 'electronic',
    tags: ['شعبي', 'ترند'],
    durationSeconds: 20,
    usesCount: 12900,
    license: 'royalty_free',
    sourceLabel: 'Royalty-Free · رخصة استخدام مجاني',
    isTrending: true,
    createdAt: '2026-12-18T19:00:00Z',
    bpm: 118,
  },
  {
    id: 'snd_quiet_steps',
    title: 'خطوات هادئة — Acoustic Guitar',
    artist: 'لينا العمران',
    mood: 'acoustic',
    tags: ['أكوستيك', 'هادئ'],
    durationSeconds: 30,
    usesCount: 7120,
    license: 'royalty_free',
    sourceLabel: 'Royalty-Free · مكتبة نبض الصوتية',
    isTrending: false,
    createdAt: '2026-12-15T11:20:00Z',
    bpm: 92,
  },
  {
    id: 'snd_aurora_waves',
    title: 'موجات الشفق',
    artist: 'زياد الصوتي',
    mood: 'electronic',
    tags: ['إلكتروني', 'صوت أصلي'],
    durationSeconds: 25,
    usesCount: 6430,
    license: 'original',
    sourceLabel: 'صوت أصلي — زياد الصوتي',
    isTrending: false,
    createdAt: '2026-12-18T12:45:00Z',
    bpm: 110,
  },
  {
    id: 'snd_sfx_whoosh',
    title: 'مؤثر انتقال سينمائي (Whoosh + Bass)',
    artist: 'Nabd SFX Pack',
    mood: 'ambient',
    tags: ['مؤثرات'],
    durationSeconds: 10,
    usesCount: 11200,
    license: 'royalty_free',
    sourceLabel: 'Royalty-Free · حزمة مؤثرات نبض',
    isTrending: false,
    createdAt: '2026-12-19T06:00:00Z',
    bpm: 100,
  },
];

export function isSafeAudioUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/api/media/') || trimmed.startsWith('blob:')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeAudioTrack(raw: unknown): AudioTrack | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === 'string' ? r.id.trim().slice(0, 80) : '';
  const title = typeof r.title === 'string' ? r.title.trim().slice(0, 120) : '';
  if (!id || !title) return null;

  const artist =
    typeof r.artist === 'string' && r.artist.trim()
      ? r.artist.trim().slice(0, 80)
      : 'مبدع نبض';
  const moodRaw = String(r.mood ?? 'electronic');
  const mood: AudioTrack['mood'] =
    moodRaw === 'ambient' ||
    moodRaw === 'lofi' ||
    moodRaw === 'electronic' ||
    moodRaw === 'acoustic'
      ? moodRaw
      : 'electronic';
  const licenseRaw = String(r.license ?? 'demo');
  const license: AudioLicenseKind =
    licenseRaw === 'royalty_free' || licenseRaw === 'original' || licenseRaw === 'demo'
      ? licenseRaw
      : 'demo';
  const tags = Array.isArray(r.tags)
    ? r.tags.filter((t): t is AudioTag => typeof t === 'string' && AUDIO_TAGS.includes(t as AudioTag))
    : [];
  const durationSeconds = Math.min(
    MEDIA_CONSTRAINTS.maxAudioDurationSeconds,
    Math.max(3, Math.round(Number(r.durationSeconds) || 20))
  );
  const usesCount = Math.max(0, Math.round(Number(r.usesCount) || 0));
  const audioUrl =
    typeof r.audioUrl === 'string' && isSafeAudioUrl(r.audioUrl)
      ? r.audioUrl.trim()
      : undefined;
  const createdAt =
    typeof r.createdAt === 'string' && r.createdAt.trim()
      ? r.createdAt
      : new Date().toISOString();

  return {
    id,
    title,
    artist,
    mood,
    tags: tags.length > 0 ? tags : ['صوت أصلي'],
    durationSeconds,
    usesCount,
    license,
    sourceLabel:
      typeof r.sourceLabel === 'string' && r.sourceLabel.trim()
        ? r.sourceLabel.trim().slice(0, 100)
        : AUDIO_LICENSE_META[license].label,
    audioUrl,
    isTrending: Boolean(r.isTrending),
    isUploadedOriginal: Boolean(r.isUploadedOriginal),
    createdAt,
    bpm: typeof r.bpm === 'number' && Number.isFinite(r.bpm) ? Math.round(r.bpm) : undefined,
  };
}

export function getLicenseMeta(license: AudioLicenseKind = 'demo') {
  return AUDIO_LICENSE_META[license] ?? AUDIO_LICENSE_META.demo;
}

export function loadSoundLibraryState(): SoundLibraryPersistedState {
  if (typeof localStorage === 'undefined') {
    return { favoriteIds: [], originalTracks: [] };
  }
  try {
    const raw = localStorage.getItem(AUDIO_LIBRARY_STORAGE_KEY);
    if (!raw) return { favoriteIds: [], originalTracks: [] };
    const parsed = JSON.parse(raw) as Partial<SoundLibraryPersistedState>;
    const favoriteIds = Array.isArray(parsed.favoriteIds)
      ? parsed.favoriteIds.filter((id): id is string => typeof id === 'string')
      : [];
    const originalTracks = Array.isArray(parsed.originalTracks)
      ? parsed.originalTracks
          .map(sanitizeAudioTrack)
          .filter((t): t is AudioTrack => Boolean(t))
      : [];
    return { favoriteIds, originalTracks };
  } catch {
    return { favoriteIds: [], originalTracks: [] };
  }
}

export function saveSoundLibraryState(state: SoundLibraryPersistedState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(AUDIO_LIBRARY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted preview sessions
  }
}

export function toggleFavoriteTrackId(favoriteIds: string[], trackId: string): string[] {
  return favoriteIds.includes(trackId)
    ? favoriteIds.filter((id) => id !== trackId)
    : [trackId, ...favoriteIds];
}

export function filterAudioTracks(
  tracks: AudioTrack[],
  options: {
    category?: AudioCategoryId;
    query?: string;
    tag?: AudioTag | 'all';
    favoriteIds?: string[];
  }
): AudioTrack[] {
  const category = options.category ?? 'trending';
  const query = (options.query ?? '').trim().toLowerCase();
  const tag = options.tag ?? 'all';
  const favSet = new Set(options.favoriteIds ?? []);

  let result = [...tracks];

  if (category === 'trending') {
    result = result
      .filter((t) => t.isTrending || t.tags.includes('ترند') || t.usesCount >= 5000)
      .sort((a, b) => b.usesCount - a.usesCount);
  } else if (category === 'latest') {
    result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } else if (category === 'original') {
    result = result.filter(
      (t) => t.license === 'original' || t.isUploadedOriginal || t.tags.includes('صوت أصلي')
    );
  } else if (category === 'favorites') {
    result = result.filter((t) => favSet.has(t.id));
  }

  if (tag !== 'all') {
    result = result.filter((t) => t.tags.includes(tag));
  }

  if (query) {
    result = result.filter(
      (t) =>
        t.title.toLowerCase().includes(query) ||
        t.artist.toLowerCase().includes(query) ||
        t.sourceLabel.toLowerCase().includes(query) ||
        t.tags.some((tg) => tg.toLowerCase().includes(query))
    );
  }

  return result;
}

export async function probeAudioDuration(blob: Blob): Promise<number | null> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return null;
  }
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(blob);
    const audio = document.createElement('audio');
    let settled = false;

    const finish = (duration: number | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.removeAttribute('src');
      audio.load();
      URL.revokeObjectURL(objectUrl);
      resolve(duration);
    };

    const timer = window.setTimeout(() => finish(null), 3500);
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const dur = audio.duration;
      finish(Number.isFinite(dur) && dur > 0 ? dur : null);
    };
    audio.onerror = () => finish(null);
    audio.src = objectUrl;
  });
}

export interface AudioCatalogFetchResult {
  mode: 'demo' | 'remote';
  updatedAt: string;
  tracks: AudioTrack[];
}

export async function fetchAudioCatalog(): Promise<AudioCatalogFetchResult> {
  const candidates = ['/api/audio/catalog', '/audio/catalog.json'];
  for (const url of candidates) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) continue;
      const payload = (await res.json()) as Partial<AudioCatalogResponse>;
      if (!Array.isArray(payload.tracks) || payload.tracks.length === 0) continue;
      const sanitized = payload.tracks
        .map(sanitizeAudioTrack)
        .filter((t): t is AudioTrack => Boolean(t));
      if (sanitized.length === 0) continue;
      return {
        mode: payload.mode === 'remote' ? 'remote' : 'demo',
        updatedAt: typeof payload.updatedAt === 'string' ? payload.updatedAt : new Date().toISOString(),
        tracks: sanitized,
      };
    } catch {
      // Fallback to next catalog source
    }
  }

  return {
    mode: 'demo',
    updatedAt: new Date().toISOString(),
    tracks: DEMO_AUDIO_TRACKS,
  };
}

export async function uploadOriginalAudioTrack(params: {
  file: Blob;
  title: string;
  artist: string;
  mood: AudioTrack['mood'];
  authToken?: string | null;
}): Promise<{ track: AudioTrack; provider: string }> {
  const cleanTitle = params.title.trim();
  if (cleanTitle.length < 2) {
    throw new Error('أضف اسماً واضحاً للمقطع الصوتي (حرفان على الأقل).');
  }

  const mime = normalizeMimeType(params.file.type || 'audio/mpeg');
  const preCheck = validateMediaConstraints({
    mimeType: mime,
    sizeBytes: params.file.size,
  });
  if (!preCheck.ok || preCheck.kind !== 'audio') {
    throw new Error(
      !preCheck.ok
        ? ((preCheck as { error?: string }).error ?? 'ملف صوت غير مدعوم')
        : 'اختر ملف صوت مدعوم (MP3, WAV, OGG, M4A, AAC).'
    );
  }

  const probedDuration = await probeAudioDuration(params.file);
  const fullCheck = validateMediaConstraints({
    mimeType: mime,
    sizeBytes: params.file.size,
    durationSeconds: probedDuration,
  });
  if (!fullCheck.ok) {
    throw new Error((fullCheck as { error?: string }).error ?? 'فشل التحقق من ملف الصوت');
  }

  const uploaded = await uploadMedia(params.file, fullCheck.normalizedMime, {
    authToken: params.authToken,
    folder: 'nabd-audio',
    generateThumbnail: false,
    skipValidation: true,
    fallbackToObjectUrl: true,
  });

  const track: AudioTrack = {
    id: `snd_orig_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle.slice(0, 80),
    artist: params.artist.trim().slice(0, 60) || 'مبدع نبض',
    mood: params.mood,
    tags: ['صوت أصلي'],
    durationSeconds: Math.min(
      MEDIA_CONSTRAINTS.maxAudioDurationSeconds,
      Math.max(3, Math.round(probedDuration ?? 18))
    ),
    usesCount: 1,
    license: 'original',
    sourceLabel: `صوت أصلي — ${params.artist.trim() || 'مبدع نبض'}`,
    audioUrl: uploaded.mediaUrl,
    isTrending: false,
    isUploadedOriginal: true,
    createdAt: new Date().toISOString(),
  };

  return { track, provider: uploaded.provider };
}

export const audioService = {
  fetchCatalog: fetchAudioCatalog,
  filterTracks: filterAudioTracks,
  loadState: loadSoundLibraryState,
  saveState: saveSoundLibraryState,
  toggleFavorite: toggleFavoriteTrackId,
  uploadOriginal: uploadOriginalAudioTrack,
  getLicenseMeta,
  isSafeAudioUrl,
  tags: AUDIO_TAGS,
  categories: AUDIO_CATEGORIES,
};
