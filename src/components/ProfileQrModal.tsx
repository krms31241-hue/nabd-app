import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Palette,
  Share2,
  X,
} from 'lucide-react';
import type { UserProfile } from '../types/social';
import { buildProfileShareUrl } from '../utils/creatorToolsEngine';
import { Avatar } from './Avatar';

interface ProfileQrModalProps {
  isOpen: boolean;
  user: UserProfile;
  onClose: () => void;
}

const CARD_THEMES = [
  {
    id: 'pulse',
    label: 'نبض',
    wrapperClass: 'from-[#1f1219] via-[#14161D] to-[#0B0C10] border-[#FF2D55]/40 text-white',
    subTextClass: 'text-slate-300',
    qrDark: '#0B0C10',
    qrLight: '#FFFFFF',
  },
  {
    id: 'ocean',
    label: 'أزرق ليلي',
    wrapperClass: 'from-[#0d1f33] via-[#111827] to-[#090d16] border-sky-400/35 text-white',
    subTextClass: 'text-sky-200/80',
    qrDark: '#0B192C',
    qrLight: '#FFFFFF',
  },
  {
    id: 'emerald',
    label: 'زمردي',
    wrapperClass: 'from-[#0c241d] via-[#11191a] to-[#090e0c] border-emerald-400/35 text-white',
    subTextClass: 'text-emerald-200/80',
    qrDark: '#0A221B',
    qrLight: '#FFFFFF',
  },
  {
    id: 'ivory',
    label: 'أبيض نقي',
    wrapperClass: 'from-[#ffffff] via-[#f4f5f7] to-[#e9ecf2] border-slate-300 text-[#0B0C10]',
    subTextClass: 'text-slate-600',
    qrDark: '#0B0C10',
    qrLight: '#FFFFFF',
  },
] as const;

export function ProfileQrModal({ isOpen, user, onClose }: ProfileQrModalProps) {
  const [themeIndex, setThemeIndex] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const activeTheme = CARD_THEMES[themeIndex];
  const profileUrl = buildProfileShareUrl(user.handle);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    QRCode.toDataURL(profileUrl, {
      width: 320,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: activeTheme.qrDark,
        light: activeTheme.qrLight,
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, profileUrl, activeTheme.qrDark, activeTheme.qrLight]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      setShareNote('تم نسخ رابط الملف الشخصي.');
      window.setTimeout(() => {
        setCopied(false);
        setShareNote(null);
      }, 2200);
    } catch {
      setShareNote('تعذر النسخ التلقائي — يمكنك نسخ الرابط أدناه يدوياً.');
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${user.name} على نبض`,
          text: `تابع @${user.handle} على منصة نبض`,
          url: profileUrl,
        });
        setShareNote('تمت مشاركة الملف الشخصي.');
        return;
      } catch {
        // User canceled share or unavailable — fall back to clipboard copy
      }
    }
    await handleCopy();
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `nabd-${user.handle || 'profile'}-qr.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setShareNote('تم تنزيل صورة رمز QR.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="بطاقة QR ومشاركة الملف الشخصي"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md space-y-5 rounded-3xl border border-white/10 bg-[#101218] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">بطاقة QR للملف الشخصي</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Shareable QR Card */}
        <div
          className={`flex flex-col items-center gap-4 rounded-2xl border bg-gradient-to-br p-6 text-center transition-colors ${activeTheme.wrapperClass}`}
        >
          <Avatar
            name={user.name}
            monogram={user.avatarMonogram}
            avatarUrl={user.avatarUrl}
            accent={user.avatarAccent}
            size="lg"
          />
          <div className="space-y-0.5">
            <p className="text-lg font-bold">{user.name}</p>
            <p className={`text-xs font-medium ${activeTheme.subTextClass}`}>
              <bdi dir="ltr">@{user.handle}</bdi>
            </p>
          </div>

          <div className="flex h-52 w-52 items-center justify-center rounded-2xl bg-white p-3 shadow-md">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`رمز QR لملف @${user.handle}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="text-xs text-slate-500">جاري توليد الرمز...</span>
            )}
          </div>

          <p className={`max-w-full truncate text-[11px] font-mono ${activeTheme.subTextClass}`}>
            <bdi dir="ltr">{profileUrl}</bdi>
          </p>
        </div>

        {/* Theme Switcher */}
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <Palette className="h-4 w-4" />
            <span>خلفية البطاقة</span>
          </span>
          <div className="flex items-center gap-1.5">
            {CARD_THEMES.map((theme, idx) => (
              <button
                key={theme.id}
                type="button"
                onClick={() => setThemeIndex(idx)}
                className={`h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  idx === themeIndex
                    ? 'bg-[#FF2D55] text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {theme.label}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'تم النسخ' : 'نسخ الرابط'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#FF2D55] px-3 text-xs font-semibold text-white hover:bg-[#e6264b] transition-colors whitespace-nowrap"
          >
            <Share2 className="h-4 w-4" />
            <span>مشاركة</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadQr}
            disabled={!qrDataUrl}
            className="flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>حفظ QR</span>
          </button>
        </div>

        {shareNote && (
          <p className="text-center text-xs font-medium text-emerald-300">{shareNote}</p>
        )}
      </div>
    </div>
  );
}
