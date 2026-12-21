import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Sparkles, Upload, X } from 'lucide-react';
import { dataService } from '../services/dataService';
import { MEDIA_CONSTRAINTS, uploadMedia } from '../services/videoService';
import type { KineticTheme } from '../types/social';
import { KineticCanvas } from './KineticCanvas';

interface CreateStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPublishStory: (input: {
    headline: string;
    caption: string;
    kineticTheme?: KineticTheme;
    mediaUrl?: string;
  }) => string | undefined;
}

const THEMES: Array<{ id: KineticTheme; label: string }> = [
  { id: 'aurora', label: 'شفق' },
  { id: 'pulse', label: 'نبض' },
  { id: 'prism', label: 'موشور' },
  { id: 'noir', label: 'ليلي' },
];

export function CreateStoryModal({
  isOpen,
  onClose,
  onPublishStory,
}: CreateStoryModalProps) {
  const [headline, setHeadline] = useState('');
  const [caption, setCaption] = useState('');
  const [kineticTheme, setKineticTheme] = useState<KineticTheme>('pulse');
  const [mediaUrl, setMediaUrl] = useState<string | undefined>(undefined);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setIsUploading(true);
    try {
      const authToken = await dataService.auth.getIdToken();
      const uploaded = await uploadMedia(file, file.type, {
        authToken,
        folder: 'nabd-stories',
        generateThumbnail: false,
      });
      setMediaUrl(uploaded.mediaUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر التحقق من الصورة أو رفعها.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = onPublishStory({ headline, caption, kineticTheme, mediaUrl });
    if (err) {
      setError(err);
      return;
    }
    setHeadline('');
    setCaption('');
    setMediaUrl(undefined);
    setError(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إضافة قصة جديدة"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-3xl border border-white/10 bg-[#14161D] p-5 space-y-4 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#FF2D55]" />
            <h2 className="text-base font-bold text-white">إضافة قصة (24 ساعة)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة القصة"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative mx-auto aspect-[9/14] w-40 overflow-hidden rounded-2xl border border-white/10 bg-[#0B0C10]">
          {mediaUrl ? (
            <img src={mediaUrl} alt="معاينة القصة" className="h-full w-full object-cover" />
          ) : (
            <KineticCanvas theme={kineticTheme} isPlaying />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
          <div className="absolute bottom-2.5 left-2.5 right-2.5 text-white">
            <p className="text-xs font-bold truncate">{headline.trim() || 'عنوان قصتك'}</p>
            <p className="text-[10px] text-slate-300 line-clamp-2">
              {caption.trim() || 'شارك متابعيك لحظتك الحالية...'}
            </p>
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <input
          type="text"
          value={headline}
          onChange={(e) => {
            setHeadline(e.target.value);
            if (error) setError(null);
          }}
          placeholder="عنوان القصة (مثلاً: كواليس التصوير الآن)"
          aria-label="عنوان القصة"
          className="h-10 w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
        />

        <textarea
          rows={2}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="نص إضافي يظهر أسفل القصة (اختياري)..."
          aria-label="تفاصيل القصة"
          className="w-full rounded-xl border border-white/10 bg-[#0B0C10] p-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setMediaUrl(undefined);
                  setKineticTheme(t.id);
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                  !mediaUrl && kineticTheme === t.id
                    ? 'border-[#FF2D55] bg-[#FF2D55]/15 text-white'
                    : 'border-white/10 bg-[#0B0C10] text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0C10] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/10">
            <Upload className="h-3.5 w-3.5 text-[#FF2D55]" />
            <span>{isUploading ? 'جارٍ الرفع...' : 'صورة'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={isUploading}
              onChange={handleImageUpload}
              className="sr-only"
            />
          </label>
        </div>
        <p className="text-[10px] text-slate-400">
          الحد الأقصى للصورة: <bdi dir="ltr">{MEDIA_CONSTRAINTS.maxSizeMb}MB</bdi> (JPG / PNG / WebP)
        </p>

        <button
          type="submit"
          className="h-11 w-full rounded-xl bg-[#FF2D55] text-xs font-semibold text-white hover:bg-[#e6264b]"
        >
          نشر القصة الآن
        </button>
      </form>
    </div>
  );
}
