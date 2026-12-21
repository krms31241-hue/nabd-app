import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Camera,
  Film,
  Music2,
  Repeat2,
  Sparkles,
  Square,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORIES, getCssFilter } from '../data/seedData';
import type {
  ArLensId,
  KineticTheme,
  ReelCategory,
  ReelPost,
  VisualFilter,
  VisualMediaType,
} from '../types/social';
import { dataService } from '../services/dataService';
import {
  MEDIA_CONSTRAINTS,
  uploadMedia,
} from '../services/videoService';
import type { CreateLiveRoomInput, CreatePostInput } from '../utils/socialEngine';
import {
  captureFilteredPhotoBlob,
  tryDetectPrimaryFace,
  type DetectedFaceBox,
} from '../utils/snapLensCapture';
import type { AudioMixSettings, AudioTrack } from '../types/audio';
import { audioService } from '../services/audioService';
import { KineticCanvas } from './KineticCanvas';
import { SnapLensOverlay } from './SnapLensOverlay';
import { SnapLensPicker } from './SnapLensPicker';
import { SoundLibraryModal } from './SoundLibraryModal';

interface CreatePostModalProps {
  isOpen: boolean;
  duetSource?: { postId: string; creatorHandle: string } | null;
  duetSourcePost?: ReelPost | null;
  presetSound?: {
    title: string;
    mood: ReelPost['soundMood'];
    track?: AudioTrack;
  } | null;
  availableSounds: Array<{ title: string; mood: ReelPost['soundMood'] }>;
  audioTracks?: AudioTrack[];
  favoriteTrackIds?: string[];
  audioCatalogMode?: 'demo' | 'remote';
  currentUserName?: string;
  onToggleFavoriteTrack?: (trackId: string) => void;
  onAddOriginalTrack?: (track: AudioTrack) => void;
  defaultPrivacy?: {
    allowDuet: boolean;
    allowDownload: boolean;
    allowRepost: boolean;
  };
  onClose: () => void;
  onPublish: (input: CreatePostInput) => string | undefined;
  onStartLive?: (input: CreateLiveRoomInput) => string | undefined;
}

const KINETIC_THEMES: Array<{ id: KineticTheme; label: string }> = [
  { id: 'aurora', label: 'شفق قطبي' },
  { id: 'pulse', label: 'نبض ناري' },
  { id: 'prism', label: 'موشور ضوئي' },
  { id: 'noir', label: 'سينمائي داكن' },
];

const SOUND_MOODS: Array<{ id: ReelPost['soundMood']; label: string }> = [
  { id: 'ambient', label: 'أجواء هادئة' },
  { id: 'lofi', label: 'لو-فاي دافئ' },
  { id: 'electronic', label: 'إيقاع إلكتروني' },
  { id: 'acoustic', label: 'أكوستيك ناعم' },
];

const PUBLISH_CATEGORIES = CATEGORIES.filter(
  (c): c is Exclude<ReelCategory, 'الكل'> => c !== 'الكل'
);

export function CreatePostModal({
  isOpen,
  duetSource,
  duetSourcePost,
  presetSound,
  availableSounds,
  audioTracks = [],
  favoriteTrackIds = [],
  audioCatalogMode = 'demo',
  currentUserName = 'مبدع نبض',
  onToggleFavoriteTrack,
  onAddOriginalTrack,
  defaultPrivacy,
  onClose,
  onPublish,
  onStartLive,
}: CreatePostModalProps) {
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<Exclude<ReelCategory, 'الكل'>>('تقنية');
  const [hashtagsRaw, setHashtagsRaw] = useState('#إبداع #نبض');
  const [soundTitle, setSoundTitle] = useState('');
  const [soundMood, setSoundMood] = useState<ReelPost['soundMood']>('electronic');
  const [soundTrackId, setSoundTrackId] = useState<string | undefined>(undefined);
  const [soundArtist, setSoundArtist] = useState<string | undefined>(undefined);
  const [soundAudioUrl, setSoundAudioUrl] = useState<string | undefined>(undefined);
  const [soundLicense, setSoundLicense] = useState<AudioTrack['license'] | undefined>(undefined);
  const [soundStartSeconds, setSoundStartSeconds] = useState<number>(0);
  const [musicVolume, setMusicVolume] = useState<number>(0.85);
  const [cameraVolume, setCameraVolume] = useState<number>(0.8);
  const [muteCamera, setMuteCamera] = useState<boolean>(false);
  const [isSoundLibraryOpen, setIsSoundLibraryOpen] = useState(false);
  const [mediaType, setMediaType] = useState<VisualMediaType>('kinetic');
  const [mediaUrl, setMediaUrl] = useState<string | undefined>(undefined);
  const [kineticTheme, setKineticTheme] = useState<KineticTheme>('aurora');
  const [visualFilter, setVisualFilter] = useState<VisualFilter>('none');
  const [filterIntensity, setFilterIntensity] = useState<number>(100);
  const [arLens, setArLens] = useState<ArLensId>('none');
  const [lensScale, setLensScale] = useState<number>(1);
  const [lensOffsetY, setLensOffsetY] = useState<number>(0);
  const [faceBox, setFaceBox] = useState<DetectedFaceBox | null>(null);
  const [overlayText, setOverlayText] = useState('');
  const [overlayPosition, setOverlayPosition] = useState<'top' | 'center' | 'bottom'>('center');
  const [overlayColor, setOverlayColor] = useState('#FFFFFF');
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.5 | 2>(1);
  const [pinnedTitle, setPinnedTitle] = useState('');
  const [pinnedSteps, setPinnedSteps] = useState('');
  const [allowDuet, setAllowDuet] = useState(defaultPrivacy?.allowDuet ?? true);
  const [allowDownload, setAllowDownload] = useState(defaultPrivacy?.allowDownload ?? true);
  const [allowRepost, setAllowRepost] = useState(defaultPrivacy?.allowRepost ?? true);
  const [error, setError] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [videoThumbnailUrl, setVideoThumbnailUrl] = useState<string | undefined>(undefined);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const liveCameraRef = useRef<HTMLVideoElement | null>(null);
  const previewImgRef = useRef<HTMLImageElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);

  useEffect(() => {
    if (duetSource) {
      setHashtagsRaw('#دويتو #رد #نبض');
    }
  }, [duetSource]);

  useEffect(() => {
    if (presetSound) {
      setSoundTitle(presetSound.title);
      setSoundMood(presetSound.mood);
      if (presetSound.track) {
        setSoundTrackId(presetSound.track.id);
        setSoundArtist(presetSound.track.artist);
        setSoundAudioUrl(presetSound.track.audioUrl);
        setSoundLicense(presetSound.track.license);
        setSoundStartSeconds(0);
      }
    }
  }, [presetSound]);

  useEffect(() => {
    if (isOpen && defaultPrivacy) {
      setAllowDuet(defaultPrivacy.allowDuet);
      setAllowDownload(defaultPrivacy.allowDownload);
      setAllowRepost(defaultPrivacy.allowRepost);
    }
  }, [isOpen, defaultPrivacy]);

  useEffect(() => {
    if (liveCameraRef.current && cameraStream) {
      liveCameraRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  useEffect(() => {
    if (!isRecording) return;
    const t = window.setInterval(() => {
      setRecordSeconds((s) => {
        const next = s + 1;
        if (next >= MEDIA_CONSTRAINTS.maxDurationSeconds) {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
          }
          setIsRecording(false);
          return MEDIA_CONSTRAINTS.maxDurationSeconds;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [isRecording]);

  useEffect(() => {
    if (!isOpen && cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      setCameraStream(null);
      setIsRecording(false);
    }
  }, [isOpen, cameraStream]);

  useEffect(() => {
    if (!isOpen || !cameraStream || arLens === 'none') {
      setFaceBox(null);
      return;
    }
    let cancelled = false;
    const id = window.setInterval(async () => {
      if (liveCameraRef.current && !cancelled) {
        const detected = await tryDetectPrimaryFace(liveCameraRef.current);
        if (!cancelled) setFaceBox(detected);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [isOpen, cameraStream, arLens]);

  const [studioTab, setStudioTab] = useState<'live' | 'camera' | 'create'>('live');
  const [liveMode, setLiveMode] = useState<'camera' | 'gaming' | 'audio'>('camera');
  const [liveTitle, setLiveTitle] = useState('ادعموني من فضلكم');
  const [liveGame, setLiveGame] = useState('Call of Duty: Mobile');
  const [liveGoal, setLiveGoal] = useState('هدف البث');
  const [liveNotice, setLiveNotice] = useState<string | null>(null);
  const [showLegacyEditor, setShowLegacyEditor] = useState(false);
  const [templateFilter, setTemplateFilter] = useState<'all' | 'ai' | 'monthly' | 'friends' | 'single'>('all');
  const [templateQuery, setTemplateQuery] = useState('');
  const [drafts, setDrafts] = useState<Array<{ id: string; title: string; caption: string; soundTitle: string; mediaType: VisualMediaType; mediaUrl?: string }>>(() => {
    try {
      const raw = localStorage.getItem('nabd_create_drafts_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [showDraftsSheet, setShowDraftsSheet] = useState(false);
  const [toolMessage, setToolMessage] = useState<string | null>(null);
  const hubFileInputRef = useRef<HTMLInputElement | null>(null);
  const imageToolInputRef = useRef<HTMLInputElement | null>(null);

  const persistDrafts = (next: typeof drafts) => {
    setDrafts(next);
    try { localStorage.setItem('nabd_create_drafts_v1', JSON.stringify(next.slice(0, 12))); } catch {}
  };
  const saveCurrentDraft = () => {
    const item = {
      id: String(Date.now()),
      title: (caption || soundTitle || 'مسودة جديدة').slice(0, 32),
      caption,
      soundTitle,
      mediaType,
      mediaUrl,
    };
    persistDrafts([item, ...drafts]);
    setToolMessage('تم حفظ المسودة محليًا.');
  };
  const applyCanvasEffect = async (file: File, mode: 'enhance' | 'bg-cut') => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(); });
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(img.width || 720, 1080);
    canvas.height = Math.min(img.height || 1280, 1920);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.filter = mode === 'enhance' ? 'contrast(1.15) saturate(1.22) brightness(1.05)' : 'contrast(1.35) brightness(1.08)';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    if (mode === 'bg-cut') {
      const grad = ctx.createRadialGradient(canvas.width * 0.5, canvas.height * 0.45, canvas.width * 0.18, canvas.width * 0.5, canvas.height * 0.5, canvas.width * 0.65);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(10,12,16,0.82)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    const outUrl = canvas.toDataURL('image/jpeg', 0.9);
    URL.revokeObjectURL(url);
    setMediaType('image');
    setMediaUrl(outUrl);
    setToolMessage(mode === 'enhance' ? 'تم تطبيق تعديل الصورة على Canvas.' : 'تم تطبيق قص/عزل الخلفية محليًا.');
    setShowLegacyEditor(true);
  };
  const CREATE_TEMPLATES = [
    { id: 't1', title: 'Transisi keren', tag: 'ai', count: '1.9M فيديو', caption: 'انتقال سينمائي سريع #ترند', sound: 'إيقاع إلكتروني' },
    { id: 't2', title: 'transition', tag: 'single', count: '29.2K فيديو', caption: 'لقطة واحدة بإضاءة درامية', sound: 'أجواء هادئة' },
    { id: 't3', title: 'ملخص الشهر', tag: 'monthly', count: '84K فيديو', caption: 'أجمل لحظات الشهر في مقطع واحد', sound: 'لو-فاي دافئ' },
    { id: 't4', title: 'شلة الأصدقاء', tag: 'friends', count: '140K فيديو', caption: 'جلسة أصدقاء لا تُنسى', sound: 'أكوستيك ناعم' },
  ] as const;
  const filteredTemplates = CREATE_TEMPLATES.filter((t) => {
    const matchesTag = templateFilter === 'all' || t.tag === templateFilter;
    const q = templateQuery.trim().toLowerCase();
    const matchesQ = !q || t.title.toLowerCase().includes(q) || t.caption.toLowerCase().includes(q);
    return matchesTag && matchesQ;
  });

  if (!isOpen) return null;

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((t) => t.stop());
      setCameraStream(null);
    }
  };

  const handleStartCameraRecord = async () => {
    setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('متصفحك لا يدعم تسجيل الكاميرا المباشر، يمكنك رفع ملف فيديو بدلاً من ذلك.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setCameraStream(stream);
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        stream.getTracks().forEach((t) => t.stop());
        setCameraStream(null);
        setIsUploadingMedia(true);
        try {
          const authToken = await dataService.auth.getIdToken();
          const uploaded = await uploadMedia(blob, 'video/webm', {
            authToken,
            folder: 'nabd-reels',
            generateThumbnail: true,
          });
          setMediaType('video');
          setMediaUrl(uploaded.mediaUrl);
          setVideoThumbnailUrl(uploaded.thumbnailUrl);
          setError(null);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'تعذر رفع الفيديو المسجّل.');
        } finally {
          setIsUploadingMedia(false);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordSeconds(0);
      setIsRecording(true);
    } catch {
      setError('تعذر الوصول إلى الكاميرا أو الميكروفون. يمكنك رفع مقطع جاهز من جهازك.');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    stopCamera();
    setError(null);
    setIsUploadingMedia(true);
    try {
      const authToken = await dataService.auth.getIdToken();
      const uploaded = await uploadMedia(file, file.type, {
        authToken,
        folder: 'nabd-reels',
        generateThumbnail: file.type.startsWith('video/'),
      });
      if (file.type.startsWith('video/')) {
        setMediaType('video');
        setMediaUrl(uploaded.mediaUrl);
        setVideoThumbnailUrl(uploaded.thumbnailUrl);
      } else if (file.type.startsWith('image/')) {
        setMediaType('image');
        setMediaUrl(uploaded.mediaUrl);
        setVideoThumbnailUrl(undefined);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر التحقق من الملف أو رفعه.');
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleCaptureSnapPhoto = async () => {
    if (!liveCameraRef.current) return;
    const blob = await captureFilteredPhotoBlob(
      liveCameraRef.current,
      visualFilter,
      filterIntensity
    );
    if (!blob) return;
    setIsRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    stopCamera();
    setIsUploadingMedia(true);
    try {
      const authToken = await dataService.auth.getIdToken();
      const uploaded = await uploadMedia(blob, 'image/jpeg', {
        authToken,
        folder: 'nabd-reels',
        generateThumbnail: false,
      });
      setMediaType('image');
      setMediaUrl(uploaded.mediaUrl);
      setVideoThumbnailUrl(undefined);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر رفع الصورة الملتقطة.');
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    stopCamera();
    const validationError = onPublish({
      caption,
      category,
      hashtagsRaw,
      soundTitle,
      soundMood,
      soundTrackId,
      soundArtist,
      soundAudioUrl,
      soundLicense,
      soundStartSeconds,
      soundMixVolume: musicVolume,
      cameraAudioMuted: muteCamera,
      mediaType,
      mediaUrl,
      kineticTheme,
      visualFilter,
      filterIntensity,
      arLens,
      lensScale,
      lensOffsetY,
      textOverlay: overlayText.trim()
        ? { text: overlayText.trim(), color: overlayColor, position: overlayPosition }
        : undefined,
      pinnedCard:
        pinnedTitle.trim() && pinnedSteps.trim()
          ? {
              title: pinnedTitle.trim(),
              items: pinnedSteps.split('\n').map((s) => s.trim()).filter(Boolean),
            }
          : undefined,
      duetFromPostId: duetSource?.postId,
      duetCreatorHandle: duetSource?.creatorHandle,
      playbackSpeed,
      allowDuet,
      allowDownload,
      allowRepost,
    });
    if (validationError) {
      setError(validationError);
      return;
    }
    setCaption('');
    setSoundTitle('');
    setMediaType('kinetic');
    setMediaUrl(undefined);
    setVisualFilter('none');
    setFilterIntensity(100);
    setArLens('none');
    setLensScale(1);
    setLensOffsetY(0);
    setFaceBox(null);
    setOverlayText('');
    setPinnedTitle('');
    setPinnedSteps('');
    setPlaybackSpeed(1);
    setError(null);
    onClose();
  };

  const renderPreviewPrimary = () => {
    if (cameraStream) {
      return (
        <video
          ref={liveCameraRef}
          autoPlay
          muted
          playsInline
          className="h-full w-full object-cover"
        />
      );
    }
    if (mediaType === 'video' && mediaUrl) {
      return (
        <video
          src={mediaUrl}
          autoPlay
          loop
          muted
          playsInline
          className="h-full w-full object-cover"
        />
      );
    }
    if (mediaType === 'image' && mediaUrl) {
      return (
        <img
          ref={previewImgRef}
          src={mediaUrl}
          alt="معاينة المقطع"
          onLoad={async (e) => {
            const box = await tryDetectPrimaryFace(e.currentTarget);
            if (box) setFaceBox(box);
          }}
          className="h-full w-full object-cover animate-ken-burns"
        />
      );
    }
    return <KineticCanvas theme={kineticTheme} isPlaying />;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="استوديو إنشاء ومونتاج المقطع"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
    >
      <div className="flex  w-full max-w-4xl flex-col  rounded-3xl border border-white/10 bg-[#14161D] shadow-2xl w-full max-w-2xl max-h-[92dvh] overflow-y-auto overflow-x-hidden mx-auto">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Film className="h-5 w-5 text-[#FF2D55]" />
            <h2 className="text-lg font-bold text-white">
              {duetSource ? 'استوديو رد الدويتو (شاشة مقسومة)' : 'استوديو الإنشاء والمونتاج'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="إغلاق استوديو الإنشاء"
            className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {studioTab === 'create' && !showLegacyEditor && (
          <div
            dir="rtl"
            data-testid="tiktok-create-hub"
            className="flex flex-1 flex-col gap-4 overflow-y-auto bg-[#06070A] px-4 pt-3 pb-24 text-white"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-base"
              >
                ✕
              </button>
              <h2 className="text-base font-extrabold tracking-wide">CREATE</h2>
              <button
                type="button"
                onClick={() => setShowLegacyEditor(true)}
                className="rounded-full bg-[#FF2D55] px-3 py-1 text-xs font-bold text-white"
              >
                المحرر الكامل
              </button>
            </div>

            <input
              ref={hubMediaInputRef}
              type="file"
              accept="video/*,image/*"
              className="hidden"
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setMediaType(file.type.startsWith('video/') ? 'video' : 'image');
                setMediaUrl(URL.createObjectURL(file));
                setShowLegacyEditor(true);
              }}
            />
            <input
              ref={hubBgCutRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void processCanvasImage(file, 'bg-cut');
              }}
            />
            <input
              ref={hubImageToolRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void processCanvasImage(file, 'enhance');
              }}
            />

            <div className="grid grid-cols-5 gap-2 text-center text-[11px]">
              <button
                type="button"
                onClick={() => hubBgCutRef.current?.click()}
                className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 p-2 hover:bg-white/10"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">✂</span>
                <span>قص الخلفية</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCaption((prev) => prev || 'بورتريه AI Self — إضاءة استوديو');
                  setMediaType('kinetic');
                  setShowLegacyEditor(true);
                }}
                className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 p-2 hover:bg-white/10"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 font-bold">AI</span>
                <span>AI Self</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCaption((prev) => prev || 'شرح سريع خطوة بخطوة:\n1. الفكرة\n2. التنفيذ\n3. النتيجة');
                  setShowLegacyEditor(true);
                }}
                className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 p-2 hover:bg-white/10"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">≡</span>
                <span>الشرح</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSoundTitle('إيقاع إلكتروني');
                  setMediaType('kinetic');
                  setCaption((prev) => prev || 'مونتاج AutoCut تلقائي بإيقاع متزامن');
                  setShowLegacyEditor(true);
                }}
                className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 p-2 hover:bg-white/10"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">🎬</span>
                <span>AutoCut</span>
              </button>
              <button
                type="button"
                onClick={() => hubImageToolRef.current?.click()}
                className="flex flex-col items-center gap-1.5 rounded-xl bg-white/5 p-2 hover:bg-white/10"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">✎</span>
                <span>تعديل الصور</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setShowDraftsPanel((v) => !v)}
                className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/10 bg-[#181A20] p-4 text-xs font-bold"
              >
                <span>📁</span>
                <span>المسودات ({createDrafts.length})</span>
              </button>
              <button
                type="button"
                onClick={() => hubMediaInputRef.current?.click()}
                className="col-span-2 flex flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-r from-[#FF2D55] to-[#FF6B81] p-4 text-sm font-extrabold text-white"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/30">+</span>
                <span>فيديو جديد</span>
              </button>
            </div>

            {hubStatus && (
              <div className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-xs text-amber-200">
                <span>{hubStatus}</span>
                <button type="button" onClick={saveDraftItem} className="font-bold underline">
                  حفظ مسودة
                </button>
              </div>
            )}

            {showDraftsPanel && (
              <div className="space-y-2 rounded-2xl border border-white/15 bg-[#12141C] p-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>المسودات المحفوظة</span>
                  <button type="button" onClick={saveDraftItem} className="text-[#FF2D55]">
                    + حفظ الحالية
                  </button>
                </div>
                {createDrafts.length === 0 ? (
                  <p className="text-xs text-white/60">لا توجد مسودات محفوظة بعد.</p>
                ) : (
                  createDrafts.map((d) => (
                    <div key={d.id} className="flex items-center justify-between rounded-xl bg-black/40 px-3 py-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setCaption(d.caption);
                          setSoundTitle(d.soundTitle);
                          setMediaType(d.mediaType);
                          setMediaUrl(d.mediaUrl);
                          setShowDraftsPanel(false);
                          setShowLegacyEditor(true);
                        }}
                        className="max-w-[75%] truncate text-right font-semibold text-white"
                      >
                        {d.title}
                      </button>
                      <button type="button" onClick={() => removeDraftItem(d.id)} className="text-rose-400">
                        حذف
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold">القوالب</h3>
                <input
                  type="text"
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  placeholder="بحث..."
                  className="w-32 rounded-full bg-white/10 px-3 py-1 text-xs text-white outline-none"
                />
              </div>

              <div className="flex gap-2 overflow-x-auto pb-1 text-xs whitespace-nowrap">
                {[
                  { id: 'all', label: 'الكل' },
                  { id: 'ai', label: 'الذكاء الاصطناعي' },
                  { id: 'monthly', label: 'ملخص شهري' },
                  { id: 'friends', label: 'الأصدقاء' },
                  { id: 'single', label: 'مقطع واحد' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setTemplateCategory(cat.id as typeof templateCategory)}
                    className={
                      templateCategory === cat.id
                        ? 'rounded-full bg-white px-3 py-1 font-bold text-black'
                        : 'rounded-full bg-white/10 px-3 py-1 text-white/75'
                    }
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {CREATE_TEMPLATES.filter((t) => {
                  const okTag = templateCategory === 'all' || t.tag === templateCategory;
                  const q = templateSearch.trim().toLowerCase();
                  const okQ = !q || t.title.toLowerCase().includes(q) || t.caption.toLowerCase().includes(q);
                  return okTag && okQ;
                }).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setCaption(tpl.caption);
                      setSoundTitle(tpl.sound);
                      setMediaType('kinetic');
                      setShowLegacyEditor(true);
                    }}
                    className="flex h-32 flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-b from-white/10 to-black/80 p-3.5 text-right hover:border-[#FF2D55]"
                  >
                    <span className="w-fit rounded-md bg-black/50 px-2 py-0.5 text-[10px] text-amber-300">
                      {tpl.count}
                    </span>
                    <div>
                      <div className="text-sm font-extrabold text-white">{tpl.title}</div>
                      <div className="truncate text-[11px] text-white/65">{tpl.sound}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        {(studioTab !== 'create' || showLegacyEditor) && (
        <form
          onSubmit={handleSubmit}
          className="grid flex-1 gap-6 overflow-y-auto p-6 md:grid-cols-[240px_1fr]"
        >
          {/* Live 9:16 Preview + Camera Record + Upload */}
          <div className="space-y-2.5">
            <div className="relative mx-auto aspect-[9/16] w-full max-w-[220px] overflow-hidden rounded-2xl border border-white/10 bg-[#0B0C10]">
              {duetSourcePost ? (
                <div className="grid h-full w-full grid-cols-2 gap-0.5 bg-black">
                  <div className="relative h-full w-full overflow-hidden">
                    <div
                      style={{ filter: getCssFilter(visualFilter, filterIntensity) }}
                      className="h-full w-full"
                    >
                      {renderPreviewPrimary()}
                    </div>
                    <SnapLensOverlay
                      lens={arLens}
                      scale={lensScale}
                      offsetY={lensOffsetY}
                      faceBox={faceBox}
                    />
                  </div>
                  <div className="h-full w-full">
                    {duetSourcePost.mediaType === 'image' && duetSourcePost.mediaUrl ? (
                      <img
                        src={duetSourcePost.mediaUrl}
                        alt={duetSourcePost.caption}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <KineticCanvas theme={duetSourcePost.kineticTheme ?? 'pulse'} isPlaying />
                    )}
                  </div>
                </div>
              ) : (
                <div className="relative h-full w-full">
                  <div
                    style={{ filter: getCssFilter(visualFilter, filterIntensity) }}
                    className="h-full w-full"
                  >
                    {renderPreviewPrimary()}
                  </div>
                  <SnapLensOverlay
                    lens={arLens}
                    scale={lensScale}
                    offsetY={lensOffsetY}
                    faceBox={faceBox}
                  />
                </div>
              )}

              {isRecording && (
                <span
                  dir="ltr"
                  className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-[#FF2D55] px-2.5 py-0.5 font-mono text-[11px] font-bold text-white"
                >
                  REC 00:{String(recordSeconds).padStart(2, '0')} / 00:{String(MEDIA_CONSTRAINTS.maxDurationSeconds).padStart(2, '0')}
                </span>
              )}

              {overlayText.trim() && (
                <div
                  className={`pointer-events-none absolute inset-x-3 flex justify-center ${
                    overlayPosition === 'top'
                      ? 'top-5'
                      : overlayPosition === 'center'
                      ? 'top-1/2 -translate-y-1/2'
                      : 'bottom-20'
                  }`}
                >
                  <p
                    style={{ color: overlayColor }}
                    className="rounded-lg bg-black/55 px-2.5 py-1 text-center text-xs font-bold backdrop-blur-sm"
                  >
                    {overlayText.trim()}
                  </p>
                </div>
              )}

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 space-y-1">
                <p className="text-xs font-semibold text-white line-clamp-2">
                  {caption.trim() || 'معاينة وصف المقطع ستظهر هنا...'}
                </p>
                <p className="flex items-center gap-1 text-[11px] text-slate-300 truncate">
                  <Music2 className="h-3 w-3 text-[#FF2D55]" />
                  <span>{soundTitle.trim() || 'صوت أصلي'} · {playbackSpeed}x</span>
                </p>
              </div>
            </div>

            {isRecording ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleCaptureSnapPhoto()}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-400/15 px-2.5 py-2.5 text-[11px] font-bold text-amber-200 hover:bg-amber-400/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>التقاط صورة</span>
                </button>
                <button
                  type="button"
                  onClick={handleStopRecording}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-2.5 py-2.5 text-[11px] font-bold text-white hover:bg-rose-500"
                >
                  <Square className="h-3.5 w-3.5 fill-white" />
                  <span>إيقاف الفيديو</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleStartCameraRecord}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#FF2D55]/40 bg-[#FF2D55]/15 px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#FF2D55]/25 transition-colors"
              >
                <Camera className="h-4 w-4 text-[#FF2D55]" />
                <span>تصوير بكاميرا الفلاتر</span>
              </button>
            )}

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1B1E28] px-3 py-2.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors">
              <Upload className="h-4 w-4 text-sky-400" />
              <span>{isUploadingMedia ? 'جارٍ التحقق والرفع...' : 'رفع فيديو أو صورة من جهازك'}</span>
              <input
                type="file"
                accept="video/mp4,video/webm,image/jpeg,image/png,image/webp"
                disabled={isUploadingMedia}
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            <p className="text-center text-[10px] text-slate-400">
              الحد الأقصى: <bdi dir="ltr">{MEDIA_CONSTRAINTS.maxSizeMb}MB</bdi> ·{' '}
              {MEDIA_CONSTRAINTS.maxDurationSeconds} ثانية للفيديو (MP4 / WebM / JPG / PNG / WebP)
            </p>
            {videoThumbnailUrl && mediaType === 'video' && (
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B0C10] p-2">
                <img
                  src={videoThumbnailUrl}
                  alt="الصورة المصغّرة للفيديو"
                  className="h-10 w-8 shrink-0 rounded-md object-cover"
                />
                <span className="text-[10px] text-slate-300">تم تجهيز صورة مصغّرة تلقائياً للمقطع</span>
              </div>
            )}
          </div>

          {/* Editing & Metadata Form */}
          <div className="min-w-0 space-y-4">
            {duetSource && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2 text-xs text-amber-200">
                <Repeat2 className="h-4 w-4 shrink-0" />
                <span>
                  تصور الآن رد دويتو بشاشة مقسومة مع مقطع{' '}
                  <bdi dir="ltr">@{duetSource.creatorHandle}</bdi>
                </span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-300"
              >
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="post-caption" className="block text-xs font-semibold text-slate-300">
                وصف المقطع *
              </label>
              <textarea
                id="post-caption"
                rows={2}
                value={caption}
                onChange={(e) => {
                  setCaption(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="اكتب فكرة المقطع أو قصته ليشاهدها العالم..."
                className="w-full rounded-xl border border-white/10 bg-[#0B0C10] p-3 text-sm text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label htmlFor="post-category" className="block text-xs font-semibold text-slate-300">
                  التصنيف
                </label>
                <select
                  id="post-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Exclude<ReelCategory, 'الكل'>)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
                >
                  {PUBLISH_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="post-hashtags" className="block text-xs font-semibold text-slate-300">
                  الوسوم
                </label>
                <input
                  id="post-hashtags"
                  type="text"
                  value={hashtagsRaw}
                  onChange={(e) => setHashtagsRaw(e.target.value)}
                  placeholder="#سفر #تصوير"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="post-speed" className="block text-xs font-semibold text-slate-300">
                  سرعة العرض
                </label>
                <select
                  id="post-speed"
                  value={playbackSpeed}
                  onChange={(e) => setPlaybackSpeed(Number(e.target.value) as 1 | 1.5 | 2)}
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
                >
                  <option value={1}>1x عادي</option>
                  <option value={1.5}>1.5x سريع</option>
                  <option value={2}>2x مضاعف</option>
                </select>
              </div>
            </div>

            {/* Snapchat-style AR Lenses & Color Filters */}
            <SnapLensPicker
              arLens={arLens}
              visualFilter={visualFilter}
              filterIntensity={filterIntensity}
              lensScale={lensScale}
              lensOffsetY={lensOffsetY}
              onSelectLens={(nextLens, suggestedFilter) => {
                setArLens(nextLens);
                if (suggestedFilter && nextLens !== 'none') {
                  setVisualFilter(suggestedFilter);
                }
              }}
              onSelectFilter={setVisualFilter}
              onChangeIntensity={setFilterIntensity}
              onChangeLensScale={setLensScale}
              onChangeLensOffsetY={setLensOffsetY}
            />

            {/* Text Overlay Tool */}
            <div className="rounded-2xl border border-white/10 bg-[#0B0C10] p-3.5 space-y-2.5">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Type className="h-3.5 w-3.5 text-sky-400" />
                إضافة نص فوق الفيديو (اختياري)
              </span>
              <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                <input
                  type="text"
                  value={overlayText}
                  onChange={(e) => setOverlayText(e.target.value)}
                  placeholder="عنوان يظهر على الفيديو..."
                  aria-label="نص فوق الفيديو"
                  className="h-9 rounded-xl border border-white/10 bg-[#14161D] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
                />
                <select
                  value={overlayPosition}
                  onChange={(e) =>
                    setOverlayPosition(e.target.value as 'top' | 'center' | 'bottom')
                  }
                  aria-label="موضع النص"
                  className="h-9 rounded-xl border border-white/10 bg-[#14161D] px-2.5 text-xs text-white"
                >
                  <option value="top">أعلى</option>
                  <option value="center">وسط</option>
                  <option value="bottom">أسفل</option>
                </select>
                <select
                  value={overlayColor}
                  onChange={(e) => setOverlayColor(e.target.value)}
                  aria-label="لون النص"
                  className="h-9 rounded-xl border border-white/10 bg-[#14161D] px-2.5 text-xs text-white"
                >
                  <option value="#FFFFFF">أبيض</option>
                  <option value="#FDE047">ذهبي</option>
                  <option value="#FF2D55">وردي نبض</option>
                </select>
              </div>
            </div>

            {/* Sound Library Picker & Audio Mix */}
            <div className="rounded-2xl border border-white/10 bg-[#0B0C10] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  <Music2 className="h-3.5 w-3.5 text-[#FF2D55]" />
                  مكتبة الأصوات والترندات
                </span>
                <button
                  type="button"
                  onClick={() => setIsSoundLibraryOpen(true)}
                  className="flex h-8 items-center gap-1.5 rounded-lg bg-[#FF2D55] px-3 text-xs font-semibold text-white hover:bg-[#e6264b] transition-colors"
                >
                  <Music2 className="h-3.5 w-3.5" />
                  <span>اختيار صوت</span>
                </button>
              </div>

              {(soundTitle.trim() || soundLicense) && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#14161D] px-3 py-2 text-[11px]">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-semibold text-white truncate">
                      {soundTitle.trim() || 'صوت أصلي'}
                      {soundArtist ? ` — ${soundArtist}` : ''}
                    </p>
                    <p className="text-slate-400 tabular-nums">
                      البداية: {soundStartSeconds} ث · الموسيقى: {Math.round(musicVolume * 100)}% · الكاميرا:{' '}
                      {muteCamera ? 'مكتومة' : `${Math.round(cameraVolume * 100)}%`}
                    </p>
                  </div>
                  {soundLicense && (
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                        audioService.getLicenseMeta(soundLicense).className
                      }`}
                    >
                      {audioService.getLicenseMeta(soundLicense).shortLabel}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {availableSounds.slice(0, 4).map((s) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => {
                      const match = audioTracks.find((t) => t.title === s.title);
                      setSoundTitle(s.title);
                      setSoundMood(s.mood);
                      setSoundTrackId(match?.id);
                      setSoundArtist(match?.artist);
                      setSoundAudioUrl(match?.audioUrl);
                      setSoundLicense(match?.license);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors ${
                      soundTitle === s.title
                        ? 'border-[#FF2D55] bg-[#FF2D55]/15 text-white'
                        : 'border-white/10 bg-[#14161D] text-slate-300 hover:text-white'
                    }`}
                  >
                    {s.title}
                  </button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  id="post-sound"
                  type="text"
                  value={soundTitle}
                  onChange={(e) => setSoundTitle(e.target.value)}
                  placeholder="أو اكتب اسم صوتك الأصلي"
                  aria-label="عنوان الصوت"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#14161D] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
                />
                <select
                  id="post-mood"
                  value={soundMood}
                  onChange={(e) => setSoundMood(e.target.value as ReelPost['soundMood'])}
                  aria-label="الطابع الموسيقي"
                  className="h-10 w-full rounded-xl border border-white/10 bg-[#14161D] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
                >
                  {SOUND_MOODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Kinetic Background Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {KINETIC_THEMES.map((t) => {
                const active = mediaType === 'kinetic' && kineticTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setMediaType('kinetic');
                      setMediaUrl(undefined);
                      setKineticTheme(t.id);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#FF2D55] bg-[#FF2D55]/15 text-white'
                        : 'border-white/10 bg-[#0B0C10] text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Optional Pinned Info Card */}
            <div className="rounded-2xl border border-white/10 bg-[#0B0C10] p-3.5 space-y-2">
              <span className="block text-xs font-semibold text-slate-300">
                بطاقة معلومات مثبتة (خطوات أو مصدر — اختياري)
              </span>
              <input
                type="text"
                value={pinnedTitle}
                onChange={(e) => setPinnedTitle(e.target.value)}
                placeholder="عنوان البطاقة (مثلاً: مكونات الوصفة)"
                className="h-9 w-full rounded-xl border border-white/10 bg-[#14161D] px-3 text-xs text-white placeholder:text-slate-500"
              />
              <textarea
                rows={2}
                value={pinnedSteps}
                onChange={(e) => setPinnedSteps(e.target.value)}
                placeholder="اكتب كل خطوة أو معلومة في سطر منفصل..."
                className="w-full rounded-xl border border-white/10 bg-[#14161D] p-2.5 text-xs text-white placeholder:text-slate-500"
              />
            </div>

            {/* Post Interaction & Privacy Controls */}
            <div className="rounded-2xl border border-white/10 bg-[#0B0C10] p-3.5 space-y-2.5">
              <span className="block text-xs font-semibold text-slate-300">
                أذونات التفاعل مع المقطع
              </span>
              <div className="grid gap-2 sm:grid-cols-3 text-xs">
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#14161D] px-3 py-2 text-slate-200">
                  <span>السماح بالدويتو</span>
                  <input
                    type="checkbox"
                    checked={allowDuet}
                    onChange={(e) => setAllowDuet(e.target.checked)}
                    className="h-4 w-4 accent-[#FF2D55]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#14161D] px-3 py-2 text-slate-200">
                  <span>السماح بالتحميل</span>
                  <input
                    type="checkbox"
                    checked={allowDownload}
                    onChange={(e) => setAllowDownload(e.target.checked)}
                    className="h-4 w-4 accent-[#FF2D55]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#14161D] px-3 py-2 text-slate-200">
                  <span>السماح بإعادة النشر</span>
                  <input
                    type="checkbox"
                    checked={allowRepost}
                    onChange={(e) => setAllowRepost(e.target.checked)}
                    className="h-4 w-4 accent-[#FF2D55]"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  onClose();
                }}
                className="h-10 rounded-xl border border-white/10 px-5 text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="h-10 rounded-xl bg-[#FF2D55] px-6 text-xs font-semibold text-white hover:bg-[#e6264b] transition-colors"
              >
                نشر الآن
              </button>
            </div>
          </div>
        </form>
        )}
      </div>

      <SoundLibraryModal
        isOpen={isSoundLibraryOpen}
        tracks={audioTracks}
        favoriteIds={favoriteTrackIds}
        catalogMode={audioCatalogMode}
        currentUserName={currentUserName}
        initialMix={{
          trackId: soundTrackId,
          soundTitle,
          soundArtist,
          soundMood,
          soundAudioUrl,
          soundLicense,
          startSeconds: soundStartSeconds,
          musicVolume,
          cameraVolume,
          muteCamera,
        }}
        onClose={() => setIsSoundLibraryOpen(false)}
        onToggleFavorite={(id) => onToggleFavoriteTrack?.(id)}
        onAddOriginalTrack={(track) => onAddOriginalTrack?.(track)}
        onConfirmSelection={(mix: AudioMixSettings) => {
          setSoundTrackId(mix.trackId);
          setSoundTitle(mix.soundTitle);
          setSoundArtist(mix.soundArtist);
          setSoundMood(mix.soundMood);
          setSoundAudioUrl(mix.soundAudioUrl);
          setSoundLicense(mix.soundLicense);
          setSoundStartSeconds(mix.startSeconds);
          setMusicVolume(mix.musicVolume);
          setCameraVolume(mix.cameraVolume);
          setMuteCamera(mix.muteCamera);
        }}
      />
        {studioTab !== 'create' && (
          <div
            dir="rtl"
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#06070A] text-white select-none"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-lg text-white"
              >
                ✕
              </button>
              <div className="rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-amber-300 border border-white/10">
                {studioTab === 'live' ? 'استوديو LIVE' : 'كاميرا نبض'}
              </div>
              <button
                type="button"
                onClick={() => { setStudioTab('create'); setShowLegacyEditor(false); }}
                className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white"
              >
                الإبداع
              </button>
            </div>

            {/* Center Stage */}
            {studioTab === 'live' ? (
              <div className="relative flex flex-1 flex-col justify-end overflow-hidden px-4 pb-3">
                <div
                  className="pointer-events-none absolute inset-0 opacity-70"
                  style={{
                    background:
                      liveMode === 'gaming'
                        ? 'radial-gradient(circle at 50% 35%, rgba(255,45,85,0.22), rgba(9,12,20,0.96) 70%)'
                        : liveMode === 'audio'
                          ? 'radial-gradient(circle at 50% 30%, rgba(56,189,248,0.18), rgba(8,10,16,0.98) 72%)'
                          : 'radial-gradient(circle at 50% 30%, rgba(16,185,129,0.22), rgba(7,15,18,0.96) 72%)',
                  }}
                />

                {/* Audio room avatars grid when audio mode */}
                {liveMode === 'audio' && (
                  <div className="relative z-10 mb-auto mt-8 grid grid-cols-3 gap-4 px-4">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <div key={idx} className="flex flex-col items-center gap-1">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 border border-white/10 text-xs text-white/60">
                          {idx === 2 ? (currentUserName || 'Host').slice(0, 2) : '••'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Quick Tools Grid (matching TikTok reference) */}
                <div className="relative z-10 mb-4 grid grid-cols-5 gap-2 text-center text-[11px] text-slate-200">
                  <button type="button" onClick={() => setLiveMode('camera')} className="flex flex-col items-center gap-1 py-1">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50">↻</span>
                    <span>قلب</span>
                  </button>
                  <button type="button" onClick={() => setStudioTab('camera')} className="flex flex-col items-center gap-1 py-1">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50">✦</span>
                    <span>المؤثرات</span>
                  </button>
                  <button type="button" onClick={() => setLiveNotice('تم تفعيل وضع التجميل التلقائي.')} className="flex flex-col items-center gap-1 py-1">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50">✎</span>
                    <span>تجميل</span>
                  </button>
                  <button type="button" onClick={() => setLiveNotice('مشاركة الشاشة متاحة من داخل الغرفة.')} className="flex flex-col items-center gap-1 py-1">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50">⤴</span>
                    <span>مشاركة</span>
                  </button>
                  <button type="button" onClick={() => setLiveNotice('إعدادات البث جاهزة.')} className="flex flex-col items-center gap-1 py-1">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/50">⚙</span>
                    <span>الإعدادات</span>
                  </button>
                </div>

                {/* Title & Goal/Game Box */}
                <div className="relative z-10 mb-3 rounded-2xl bg-black/55 p-3 backdrop-blur-md border border-white/10 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={liveTitle}
                      onChange={(e) => setLiveTitle(e.target.value)}
                      placeholder="ادعموني من فضلكم"
                      className="flex-1 bg-transparent text-sm font-bold text-white outline-none"
                    />
                    <span className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-slate-200">
                      {liveMode === 'gaming' ? liveGame : liveGoal}
                    </span>
                  </div>
                  {liveNotice && <p className="text-[11px] text-amber-300">{liveNotice}</p>}
                </div>

                {/* Primary Red Go LIVE CTA */}
                <button
                  type="button"
                  onClick={() => {
                    if (!onStartLive) {
                      setLiveNotice('تعذر بدء البث المباشر من هذا الوضع.');
                      return;
                    }
                    onStartLive({
                      mode: liveMode,
                      title: liveTitle.trim() || 'بث مباشر',
                      gameTitle: liveMode === 'gaming' ? (liveGame.trim() || 'Mobile Game') : undefined,
                      audioTopic: liveMode === 'audio' ? (liveGoal.trim() || 'دردشة صوتية') : undefined,
                    });
                  }}
                  className="relative z-10 mb-3 w-full rounded-full bg-[#FF2D55] py-3.5 text-base font-extrabold text-white shadow-lg active:scale-[0.99]"
                >
                  بدء LIVE
                </button>

                {/* Horizontal Live Modes Strip */}
                <div className="relative z-10 flex items-center justify-center gap-5 overflow-x-auto pb-1 text-xs whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setLiveMode('audio')}
                    className={liveMode === 'audio' ? 'font-bold text-white' : 'text-white/60'}
                  >
                    دردشة صوتية
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveMode('camera')}
                    className={liveMode === 'camera' ? 'font-bold text-white' : 'text-white/60'}
                  >
                    الكاميرا الخاصة بالجهاز
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveMode('gaming')}
                    className={liveMode === 'gaming' ? 'font-bold text-white' : 'text-white/60'}
                  >
                    ألعاب الهاتف المحمول
                  </button>
                </div>
              </div>
            ) : (
              /* Camera Tab (matching TikTok capture screen) */
              <div className="relative flex flex-1 flex-col justify-end overflow-hidden px-4 pb-3">
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-zinc-700/40 via-zinc-900/70 to-black" />

                <div className="relative z-10 mb-auto mt-4 flex flex-col items-end gap-3 text-[11px] text-white">
                  <button type="button" onClick={() => setIsSoundLibraryOpen(true)} className="rounded-full bg-black/50 px-3 py-1.5">
                    ♪ إضافة صوت
                  </button>
                  <button type="button" onClick={() => setStudioTab('create')} className="rounded-full bg-black/50 px-3 py-1.5">
                    فلاتر ومونتاج
                  </button>
                </div>

                <div className="relative z-10 mb-3 flex items-center justify-center gap-4 text-xs font-semibold text-white/75">
                  <span>نص</span>
                  <span>صورة</span>
                  <span>15 ث</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-black">60 ث</span>
                  <span>10 د</span>
                </div>

                <div className="relative z-10 mb-3 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => setStudioTab('create')}
                    aria-label="بدء التصوير أو الانتقال للمونتاج"
                    className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/80 bg-[#FF2D55] shadow-xl active:scale-95"
                  />
                </div>
              </div>
            )}

            {/* Bottom Switcher: LIVE | الكاميرا | الإبداع */}
            <div
              data-testid="tiktok-studio-switcher"
              className="flex w-full items-center justify-center gap-8 border-t border-white/10 bg-black px-4 py-3 text-sm font-bold"
            >
              <button
                type="button"
                onClick={() => setStudioTab('live')}
                className={studioTab === 'live' ? 'text-white underline underline-offset-8 decoration-[#FF2D55]' : 'text-white/60'}
              >
                LIVE
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('camera')}
                className={studioTab === 'camera' ? 'text-white underline underline-offset-8 decoration-[#FF2D55]' : 'text-white/60'}
              >
                الكاميرا
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('create')}
                className={'text-white/60 hover:text-white'}
              >
                الإبداع
              </button>
            </div>
          </div>
        )}

    </div>
  );
}