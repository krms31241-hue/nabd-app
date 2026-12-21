import { useId, useState } from 'react';
import type { GiftShape } from '../types/social';

interface GiftArtworkProps {
  shape?: GiftShape;
  className?: string;
  variant?: 'card' | 'stage';
}

const PHOTOREALISTIC_GIFT_IMAGES: Partial<
  Record<GiftShape, { src: string; alt: string; glowClass: string }>
> = {
  rose: {
    src: '/src/assets/images/gift_rose_realistic_1797604386228.jpg',
    alt: 'وردة نبض مخملية ذهبية',
    glowClass: 'ring-rose-400/35 shadow-[0_0_24px_rgba(251,113,133,0.35)]',
  },
  heart: {
    src: '/src/assets/images/gift_heart_realistic_1797615077238.jpg',
    alt: 'قلب كريستال ياقوتي فاخر',
    glowClass: 'ring-rose-500/45 shadow-[0_0_28px_rgba(244,63,94,0.42)]',
  },
  rocket: {
    src: '/src/assets/images/gift_rocket_realistic_1797604388076.jpg',
    alt: 'صاروخ الإبداع الفضائي',
    glowClass: 'ring-sky-400/40 shadow-[0_0_28px_rgba(56,189,248,0.4)]',
  },
  crown: {
    src: '/src/assets/images/gift_crown_realistic_1797615078963.jpg',
    alt: 'تاج الأسطورة الملكي المرصع',
    glowClass: 'ring-amber-400/45 shadow-[0_0_32px_rgba(251,191,36,0.45)]',
  },
  supercar: {
    src: '/src/assets/images/gift_supercar_realistic_1797604388598.jpg',
    alt: 'سيارة خارقة رياضية',
    glowClass: 'ring-rose-500/45 shadow-[0_0_32px_rgba(255,45,85,0.42)]',
  },
  yacht: {
    src: '/src/assets/images/gift_yacht_realistic_1797615076414.jpg',
    alt: 'يخت النخبة الفاخر',
    glowClass: 'ring-cyan-400/45 shadow-[0_0_32px_rgba(34,211,238,0.4)]',
  },
  jet: {
    src: '/src/assets/images/gift_jet_realistic_1797615078134.jpg',
    alt: 'طائرة خاصة فائقة السرعة',
    glowClass: 'ring-teal-300/45 shadow-[0_0_34px_rgba(45,212,191,0.42)]',
  },
  whale: {
    src: '/src/assets/images/gift_whale_realistic_1797604388523.jpg',
    alt: 'الحوت الأزرق العملاق',
    glowClass: 'ring-cyan-400/45 shadow-[0_0_36px_rgba(34,211,238,0.45)]',
  },
  palace: {
    src: '/src/assets/images/gift_palace_realistic_1797615076512.jpg',
    alt: 'قصر السحاب الذهبي العائم',
    glowClass: 'ring-emerald-300/45 shadow-[0_0_38px_rgba(52,211,153,0.45)]',
  },
  lion: {
    src: '/src/assets/images/gift_lion_realistic_1797604390632.jpg',
    alt: 'الأسد الملكي الذهبي',
    glowClass: 'ring-amber-400/50 shadow-[0_0_40px_rgba(251,191,36,0.5)]',
  },
  dragon: {
    src: '/src/assets/images/gift_dragon_realistic_1797615076370.jpg',
    alt: 'تنين المجرة الذهبي الناري',
    glowClass: 'ring-orange-400/50 shadow-[0_0_42px_rgba(251,146,60,0.5)]',
  },
  universe: {
    src: '/src/assets/images/gift_universe_realistic_1797604388775.jpg',
    alt: 'عرش الكون الماسي',
    glowClass: 'ring-sky-300/50 shadow-[0_0_42px_rgba(56,189,248,0.5)]',
  },
};

export function GiftArtwork({
  shape = 'heart',
  className = 'h-12 w-12',
  variant = 'card',
}: GiftArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const rawUid = useId().replace(/:/g, '_');
  const photoAsset = PHOTOREALISTIC_GIFT_IMAGES[shape];

  if (photoAsset && !imgFailed) {
    if (variant === 'stage') {
      return (
        <div
          className={`relative flex items-center justify-center select-none ${className}`}
        >
          <img
            src={photoAsset.src}
            alt={photoAsset.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain mix-blend-screen scale-110 [mask-image:radial-gradient(circle,black_52%,transparent_92%)] drop-shadow-[0_14px_34px_rgba(0,0,0,0.85)]"
          />
        </div>
      );
    }

    return (
      <div
        className={`relative overflow-hidden rounded-2xl bg-[#050608] ring-1 ${photoAsset.glowClass} ${className}`}
      >
        <img
          src={photoAsset.src}
          alt={photoAsset.alt}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-white/10" />
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_35%_25%,rgba(255,255,255,0.12),rgba(11,12,16,0.96)_70%)] p-1.5 ring-1 ring-white/15 shadow-lg ${className}`}
      >
        <DetailedStudioSvg
          shape={shape}
          uid={rawUid}
          className="h-full w-full drop-shadow-[0_6px_12px_rgba(0,0,0,0.75)]"
        />
      </div>
    );
  }

  return (
    <DetailedStudioSvg
      shape={shape}
      uid={rawUid}
      className={`${className} drop-shadow-[0_10px_22px_rgba(0,0,0,0.8)]`}
    />
  );
}

function DetailedStudioSvg({
  shape,
  uid,
  className,
}: {
  shape: GiftShape;
  uid: string;
  className: string;
}) {
  switch (shape) {
    case 'rose':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`r_petal_${uid}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(28 20) rotate(55) scale(24)">
              <stop stopColor="#FDA4AF" />
              <stop offset="0.38" stopColor="#E11D48" />
              <stop offset="1" stopColor="#4C0519" />
            </radialGradient>
            <linearGradient id={`r_stem_${uid}`} x1="32" y1="36" x2="32" y2="58" gradientUnits="userSpaceOnUse">
              <stop stopColor="#4ADE80" />
              <stop offset="1" stopColor="#14532D" />
            </linearGradient>
          </defs>
          <path d="M32 35v23" stroke={`url(#r_stem_${uid})`} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 49c8 0 13-4.5 14-10-7 0-11.5 3.5-14 10Z" fill="#15803D" />
          <path d="M32 45c-7 0-12-3.5-13-9 6.5 0 10.5 2.5 13 9Z" fill="#22C55E" />
          <path d="M32 9c10 0 17 7 17 15.5S41 40 32 40s-17-7-17-15.5S22 9 32 9Z" fill={`url(#r_petal_${uid})`} stroke="#FDE047" strokeOpacity="0.65" strokeWidth="1" />
          <path d="M21 20c4-6 18-6 22 0-2 7-7 11-11 11s-9-4-11-11Z" fill="#881337" fillOpacity="0.7" />
          <path d="M25 18c3-3.5 11-3.5 14 0-1.5 4.5-4.5 7-7 7s-5.5-2.5-7-7Z" fill="#FB7185" fillOpacity="0.85" />
          <circle cx="24" cy="24" r="1.2" fill="#FFF1F2" />
          <circle cx="38" cy="22" r="1" fill="#FFF1F2" />
        </svg>
      );

    case 'coffee':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`cup_ceramic_${uid}`} x1="14" y1="26" x2="46" y2="54" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFFBEB" />
              <stop offset="0.45" stopColor="#D97706" />
              <stop offset="1" stopColor="#451A03" />
            </linearGradient>
            <radialGradient id={`coffee_crema_${uid}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(29 27) scale(14 5)">
              <stop stopColor="#FDE68A" />
              <stop offset="0.5" stopColor="#92400E" />
              <stop offset="1" stopColor="#271104" />
            </radialGradient>
            <linearGradient id={`saucer_${uid}`} x1="10" y1="52" x2="52" y2="58" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FDE68A" />
              <stop offset="0.5" stopColor="#B45309" />
              <stop offset="1" stopColor="#451A03" />
            </linearGradient>
          </defs>
          <path d="M22 10c-2 4 4 6 0 11M30 8c-2 4 4 6 0 11M38 11c-2 4 4 6 0 10" stroke="#FDE68A" strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="30" cy="54" rx="20" ry="4.5" fill={`url(#saucer_${uid})`} />
          <path d="M43 30h6.5a5.5 5.5 0 0 1 0 11H42" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M15 26h29v12c0 9-6.5 15-14.5 15S15 47 15 38V26Z" fill={`url(#cup_ceramic_${uid})`} />
          <ellipse cx="29.5" cy="26" rx="14.5" ry="4.5" fill={`url(#coffee_crema_${uid})`} stroke="#FCD34D" strokeWidth="1" />
          <path d="M20 31v11" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'heart':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`ruby_heart_${uid}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(24 20) rotate(50) scale(36)">
              <stop stopColor="#FFE4E6" />
              <stop offset="0.22" stopColor="#FF2D55" />
              <stop offset="0.68" stopColor="#BE123C" />
              <stop offset="1" stopColor="#4C0519" />
            </radialGradient>
            <linearGradient id={`ruby_facet_${uid}`} x1="16" y1="12" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFFFFF" stopOpacity="0.65" />
              <stop offset="1" stopColor="#FF2D55" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M32 55S9 40.5 9 23c0-8 6-14 13.5-14 4.4 0 7.9 2.2 9.5 5.4C33.6 11.2 37.1 9 41.5 9 49 9 55 15 55 23c0 17.5-23 32-23 32Z"
            fill={`url(#ruby_heart_${uid})`}
            stroke="#FDA4AF"
            strokeWidth="1.2"
          />
          <path d="M32 16L22 25l10 21 10-21-10-9Z" fill={`url(#ruby_facet_${uid})`} />
          <path d="M16 18l6-5 4 9-7 5-3-9Z" fill="#FFFFFF" fillOpacity="0.45" />
        </svg>
      );

    case 'mic':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`mic_gold_${uid}`} x1="20" y1="8" x2="44" y2="42" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.45" stopColor="#F59E0B" />
              <stop offset="1" stopColor="#78350F" />
            </linearGradient>
            <linearGradient id={`mic_mesh_${uid}`} x1="23" y1="9" x2="41" y2="35" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FDE68A" />
              <stop offset="0.5" stopColor="#B45309" />
              <stop offset="1" stopColor="#451A03" />
            </linearGradient>
          </defs>
          <rect x="22" y="8" width="20" height="29" rx="10" fill={`url(#mic_mesh_${uid})`} stroke={`url(#mic_gold_${uid})`} strokeWidth="2.2" />
          <path d="M23 17h18M22 22h20M23 27h18" stroke="#451A03" strokeOpacity="0.65" strokeWidth="1.6" />
          <path d="M27 12v19" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
          <path d="M16 27c0 9 7 16 16 16s16-7 16-16" stroke={`url(#mic_gold_${uid})`} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M32 43v11" stroke={`url(#mic_gold_${uid})`} strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="32" cy="55" rx="12" ry="3.2" fill={`url(#mic_gold_${uid})`} />
        </svg>
      );

    case 'watch':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`steel_${uid}`} x1="14" y1="6" x2="50" y2="58" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F8FAFC" />
              <stop offset="0.5" stopColor="#94A3B8" />
              <stop offset="1" stopColor="#1E293B" />
            </linearGradient>
            <radialGradient id={`dial_${uid}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(30 28) scale(16)">
              <stop stopColor="#1E3A8A" />
              <stop offset="0.7" stopColor="#0F172A" />
              <stop offset="1" stopColor="#020617" />
            </radialGradient>
          </defs>
          <rect x="23" y="5" width="18" height="12" rx="2.5" fill={`url(#steel_${uid})`} />
          <rect x="23" y="47" width="18" height="12" rx="2.5" fill={`url(#steel_${uid})`} />
          <rect x="49" y="28" width="5" height="8" rx="1.5" fill={`url(#steel_${uid})`} />
          <circle cx="32" cy="32" r="19" fill={`url(#steel_${uid})`} />
          <circle cx="32" cy="32" r="15.5" fill={`url(#dial_${uid})`} stroke="#38BDF8" strokeOpacity="0.6" strokeWidth="1" />
          <circle cx="32" cy="32" r="12" stroke="#E2E8F0" strokeOpacity="0.35" strokeDasharray="1.5 3.5" strokeWidth="1.5" />
          <circle cx="27" cy="35" r="3.5" stroke="#38BDF8" strokeWidth="1" />
          <circle cx="37" cy="35" r="3.5" stroke="#38BDF8" strokeWidth="1" />
          <path d="M32 21v11l7.5 4" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="32" r="2" fill="#FDE047" />
          <path d="M21 21c5-5 14-6 20-2" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'fireworks':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`fw_core_${uid}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 27) scale(24)">
              <stop stopColor="#FFFFFF" />
              <stop offset="0.25" stopColor="#FDE047" />
              <stop offset="0.6" stopColor="#38BDF8" stopOpacity="0.55" />
              <stop offset="1" stopColor="#0F172A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="27" r="24" fill={`url(#fw_core_${uid})`} />
          <path d="M32 6v14M32 34v14M11 27h14M39 27h14M17 12l10 10M37 32l10 10M47 12L37 22M27 32L17 42" stroke="#FDE047" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M24 9l5 12M40 9l-5 12M13 35l12-5M51 35l-12-5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="17" cy="12" r="2.8" fill="#FB7185" />
          <circle cx="47" cy="12" r="2.8" fill="#38BDF8" />
          <circle cx="53" cy="27" r="2.5" fill="#34D399" />
          <circle cx="11" cy="27" r="2.5" fill="#FBBF24" />
          <circle cx="47" cy="42" r="2.8" fill="#A78BFA" />
          <circle cx="17" cy="42" r="2.8" fill="#F43F5E" />
          <path d="M32 58c0-6 2-11 0-16" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'rocket':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`rk_hull_${uid}`} x1="20" y1="8" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFFFFF" />
              <stop offset="0.55" stopColor="#94A3B8" />
              <stop offset="1" stopColor="#1E293B" />
            </linearGradient>
          </defs>
          <path d="M21 35l-9 8v7l11-5M43 35l9 8v7l-11-5" fill="#E11D48" />
          <path d="M32 7c9 8 12 20 11 34H21c-1-14 2-26 11-34Z" fill={`url(#rk_hull_${uid})`} />
          <circle cx="32" cy="24" r="5.5" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.2" />
          <path d="M26 42l6 17 6-17H26Z" fill="#FBBF24" />
          <path d="M29 42l3 10 3-10h-6Z" fill="#E0F2FE" />
        </svg>
      );

    case 'crown':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`cr_gold_${uid}`} x1="8" y1="14" x2="56" y2="54" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF9C3" />
              <stop offset="0.35" stopColor="#FBBF24" />
              <stop offset="0.72" stopColor="#D97706" />
              <stop offset="1" stopColor="#78350F" />
            </linearGradient>
            <radialGradient id={`cr_ruby_${uid}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(31 35) scale(5)">
              <stop stopColor="#FFE4E6" />
              <stop offset="0.4" stopColor="#E11D48" />
              <stop offset="1" stopColor="#4C0519" />
            </radialGradient>
          </defs>
          <path
            d="M11 45L14 19l11 11 7-17 7 17 11-11 3 26H11Z"
            fill={`url(#cr_gold_${uid})`}
            stroke="#FEF08A"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="10" y="45" width="44" height="8" rx="3" fill={`url(#cr_gold_${uid})`} stroke="#FDE68A" strokeWidth="1" />
          <circle cx="14" cy="18" r="2.6" fill="#FEF08A" />
          <circle cx="32" cy="12" r="3.2" fill="#FEF08A" />
          <circle cx="50" cy="18" r="2.6" fill="#FEF08A" />
          <circle cx="32" cy="36" r="4.4" fill={`url(#cr_ruby_${uid})`} stroke="#FDE68A" strokeWidth="1.2" />
          <circle cx="20" cy="39" r="3" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="1" />
          <circle cx="44" cy="39" r="3" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="1" />
        </svg>
      );

    case 'supercar':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`sc_body_${uid}`} x1="8" y1="22" x2="56" y2="44" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FF2D55" />
              <stop offset="0.5" stopColor="#9F1239" />
              <stop offset="1" stopColor="#1E1B4B" />
            </linearGradient>
          </defs>
          <path d="M7 39l8-11 16-4 15 5 11 5v9H7v-4Z" fill={`url(#sc_body_${uid})`} />
          <path d="M18 28l12-3 11 4H18v-1Z" fill="#0F172A" />
          <circle cx="19" cy="43" r="6" fill="#0F172A" stroke="#E2E8F0" strokeWidth="2.5" />
          <circle cx="46" cy="43" r="6" fill="#0F172A" stroke="#E2E8F0" strokeWidth="2.5" />
          <path d="M51 34l6 1v3h-6v-4Z" fill="#FEF08A" />
        </svg>
      );

    case 'yacht':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`yt_hull_${uid}`} x1="8" y1="30" x2="56" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#F8FAFC" />
              <stop offset="0.45" stopColor="#64748B" />
              <stop offset="1" stopColor="#0F172A" />
            </linearGradient>
            <linearGradient id={`yt_deck_${uid}`} x1="16" y1="14" x2="48" y2="30" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFFFFF" />
              <stop offset="1" stopColor="#CBD5E1" />
            </linearGradient>
          </defs>
          <path d="M32 10v7" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
          <path d="M22 21h18l6 6H18l4-6Z" fill={`url(#yt_deck_${uid})`} />
          <path d="M15 27h34l6 6H11l4-6Z" fill={`url(#yt_deck_${uid})`} />
          <path d="M24 23h16M18 29h28" stroke="#0EA5E9" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M6 33h52l-8 12H13L6 33Z" fill={`url(#yt_hull_${uid})`} stroke="#A78BFA" strokeOpacity="0.6" strokeWidth="1" />
          <path d="M6 48c6 3 13 3 19 0s13-3 19 0 10 2 14 0" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'jet':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`jet_metal_${uid}`} x1="8" y1="14" x2="58" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFFFFF" />
              <stop offset="0.5" stopColor="#94A3B8" />
              <stop offset="1" stopColor="#0F766E" />
            </linearGradient>
          </defs>
          <path d="M24 28L13 11l7-1 17 16" fill="#5EEAD4" />
          <path d="M57 25L14 33l-7 4 7 2.5 14-1-9 14 8-1 14-14 16-6c3.5-1.2 3.5-5 0-6Z" fill={`url(#jet_metal_${uid})`} stroke="#CCFBF1" strokeWidth="0.8" />
          <path d="M43 25.5l7-2" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M20 35l18-5" stroke="#2DD4BF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'whale':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`wh_ocean_${uid}`} x1="10" y1="14" x2="54" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#7DD3FC" />
              <stop offset="0.5" stopColor="#0284C7" />
              <stop offset="1" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <path d="M12 36c0-11 9-19 22-19 10 0 18 6 19 16l6-6c1 6-2 11-7 13-3 5-10 7-19 7-12 0-21-5-21-11Z" fill={`url(#wh_ocean_${uid})`} />
          <path d="M14 39c6 4 17 5 27 2" stroke="#E0F2FE" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M6 51c7 3 14 3 21 0s14-3 21 0 9 2 10 0" stroke="#2DD4BF" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'palace':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`pal_marble_${uid}`} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
              <stop stopColor="#CCFBF1" />
              <stop offset="0.5" stopColor="#14B8A6" />
              <stop offset="1" stopColor="#0F172A" />
            </linearGradient>
            <linearGradient id={`pal_gold_${uid}`} x1="26" y1="8" x2="38" y2="52" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="1" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <path d="M32 7c5 4 7 9 7 13H25c0-4 2-9 7-13Z" fill={`url(#pal_gold_${uid})`} />
          <path d="M15 20l3.5-7L22 20M42 20l3.5-7L49 20" fill={`url(#pal_gold_${uid})`} />
          <rect x="14" y="20" width="8" height="31" fill="#0F766E" />
          <rect x="42" y="20" width="8" height="31" fill="#0F766E" />
          <rect x="22" y="18" width="20" height="33" fill={`url(#pal_marble_${uid})`} />
          <path d="M27 51V36a5 5 0 0 1 10 0v15H27Z" fill={`url(#pal_gold_${uid})`} />
          <rect x="8" y="51" width="48" height="6" rx="2.5" fill="#99F6E4" />
        </svg>
      );

    case 'lion':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`ln_gold_${uid}`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(32 32) scale(26)">
              <stop stopColor="#FEF08A" />
              <stop offset="0.55" stopColor="#F59E0B" />
              <stop offset="1" stopColor="#78350F" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="24" fill={`url(#ln_gold_${uid})`} />
          <circle cx="32" cy="33" r="14" fill="#FDE68A" />
          <circle cx="26" cy="30" r="2" fill="#451A03" />
          <circle cx="38" cy="30" r="2" fill="#451A03" />
          <path d="M28 38l4-3 4 3-4 4-4-4Z" fill="#78350F" />
        </svg>
      );

    case 'dragon':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`dg_scale_${uid}`} x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.45" stopColor="#FF2D55" />
              <stop offset="1" stopColor="#581C87" />
            </linearGradient>
            <linearGradient id={`dg_fire_${uid}`} x1="42" y1="22" x2="58" y2="34" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FFFFFF" />
              <stop offset="0.4" stopColor="#FBBF24" />
              <stop offset="1" stopColor="#EF4444" />
            </linearGradient>
          </defs>
          <path d="M13 49C9 34 18 15 35 11l7-5-2 9 11 3-9 6c8 7 10 19 2 28-6 6-20 7-31-3Z" fill={`url(#dg_scale_${uid})`} stroke="#FDE047" strokeWidth="1.2" />
          <path d="M20 19l6-9 2 9M28 15l5-7 1 8" fill="#FDE047" />
          <path d="M22 31l10-5-5 10-5-5Z" fill="#FDE68A" fillOpacity="0.8" />
          <circle cx="35" cy="20" r="2.6" fill="#FEF08A" />
          <path d="M45 27l12-5-7 11 7 2-12-8Z" fill={`url(#dg_fire_${uid})`} />
        </svg>
      );

    case 'universe':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`uni_dia_${uid}`} x1="16" y1="10" x2="48" y2="54" gradientUnits="userSpaceOnUse">
              <stop stopColor="#E0F2FE" />
              <stop offset="0.45" stopColor="#38BDF8" />
              <stop offset="1" stopColor="#6D28D9" />
            </linearGradient>
          </defs>
          <ellipse cx="32" cy="32" rx="26" ry="11" transform="rotate(-22 32 32)" stroke="#FBBF24" strokeWidth="2.6" />
          <path d="M32 11l15 15-15 26-15-26 15-15Z" fill={`url(#uni_dia_${uid})`} stroke="#F8FAFC" strokeWidth="1.6" />
          <path d="M17 26h30M32 11v41" stroke="#E0F2FE" strokeOpacity="0.7" strokeWidth="1.4" />
        </svg>
      );
  }
}
