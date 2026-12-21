import type { GiftAnimationLevel, GiftItem } from '../types/social';
import { GiftArtwork } from './GiftArtwork';
import { LiveGiftParticles } from './LiveGiftParticles';

export interface ActiveStageGift {
  id: number;
  gift: GiftItem;
  senderName: string;
  recipientName: string;
  creatorShare: number;
  isPreview?: boolean;
  isFreeSupport?: boolean;
}

interface LiveGiftStageOverlayProps {
  activeGift: ActiveStageGift | null;
}

const LEVEL_META: Record<
  GiftAnimationLevel,
  {
    badge: string;
    scrimClass: string;
    ringColor: string;
    haloGradient: string;
    plaqueBorder: string;
  }
> = {
  combo: {
    badge: 'تفاعل سريع',
    scrimClass: '',
    ringColor: 'border-rose-400/50',
    haloGradient: '',
    plaqueBorder: 'border-rose-400/45',
  },
  spotlight: {
    badge: 'إضاءة مسرحية',
    scrimClass: 'bg-gradient-to-t from-sky-950/75 via-sky-900/20 to-transparent',
    ringColor: 'border-sky-400/60',
    haloGradient:
      'conic-gradient(from 0deg, transparent 0deg, rgba(56,189,248,0.28) 45deg, transparent 90deg, rgba(56,189,248,0.22) 180deg, transparent 270deg)',
    plaqueBorder: 'border-sky-400/50',
  },
  showcase: {
    badge: 'عرض سينمائي',
    scrimClass: 'bg-gradient-to-t from-black/85 via-violet-950/45 to-black/30',
    ringColor: 'border-violet-400/70',
    haloGradient:
      'conic-gradient(from 0deg, transparent 0deg, rgba(255,45,85,0.34) 40deg, transparent 100deg, rgba(167,139,250,0.32) 190deg, transparent 280deg)',
    plaqueBorder: 'border-violet-400/55',
  },
  epic_takeover: {
    badge: 'سيطرة كاملة على البث',
    scrimClass: 'bg-gradient-to-b from-cyan-950/85 via-sky-950/55 to-black/90',
    ringColor: 'border-cyan-300/80',
    haloGradient:
      'conic-gradient(from 0deg, transparent 0deg, rgba(45,212,191,0.4) 36deg, transparent 90deg, rgba(56,189,248,0.4) 180deg, transparent 260deg, rgba(45,212,191,0.32) 320deg)',
    plaqueBorder: 'border-cyan-300/60',
  },
  legendary_finale: {
    badge: 'احتفالية ملكية أسطورية',
    scrimClass: 'bg-gradient-to-b from-amber-950/85 via-black/65 to-black/92',
    ringColor: 'border-amber-300/90',
    haloGradient:
      'conic-gradient(from 0deg, transparent 0deg, rgba(251,191,36,0.48) 30deg, transparent 70deg, rgba(255,45,85,0.36) 140deg, transparent 200deg, rgba(251,191,36,0.45) 280deg, transparent 340deg)',
    plaqueBorder: 'border-amber-300/75',
  },
};

export function LiveGiftStageOverlay({ activeGift }: LiveGiftStageOverlayProps) {
  if (!activeGift) return null;

  const { gift, senderName, recipientName, creatorShare, isPreview, isFreeSupport } = activeGift;
  const level: GiftAnimationLevel = gift.animationLevel ?? 'combo';
  const meta = LEVEL_META[level];
  const egpFormatted = (gift.egpValue ?? Math.round(gift.coins / 2)).toLocaleString('en-US');
  const valueBadge = isFreeSupport
    ? `${gift.coins.toLocaleString('en-US')} نقطة دعم مجانية`
    : `${egpFormatted} ج.م · +${creatorShare.toLocaleString('en-US')} عملة (70% صافي للمذيع)`;

  if (level === 'combo') {
    return (
      <div
        key={activeGift.id}
        role="status"
        aria-label={`تفاعل هدية ${gift.name}`}
        className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
      >
        <LiveGiftParticles triggerId={activeGift.id} level="combo" />
        <div className="absolute top-4 right-4 flex items-center gap-3 rounded-2xl border border-rose-400/45 bg-[#0B0C10]/92 px-3.5 py-2.5 backdrop-blur-md shadow-2xl animate-gift-combo">
          <GiftArtwork shape={gift.shape} className="h-12 w-12 shrink-0" />
          <div>
            <p className="text-xs font-bold text-white">
              {senderName} أرسل {gift.name} إلى {recipientName}
            </p>
            <p className="text-[11px] text-emerald-300 tabular-nums">
              {valueBadge}
              {isPreview ? ' · معاينة' : ''}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const centerAnimClass =
    level === 'spotlight'
      ? 'animate-gift-spotlight'
      : level === 'showcase'
      ? 'animate-gift-showcase'
      : level === 'epic_takeover'
      ? 'animate-gift-titan'
      : 'animate-gift-royal';

  const artSizeClass =
    level === 'spotlight'
      ? 'h-36 w-36 sm:h-40 sm:w-40'
      : level === 'showcase'
      ? 'h-44 w-44 sm:h-52 sm:w-52'
      : level === 'epic_takeover'
      ? 'h-52 w-52 sm:h-60 sm:w-60'
      : 'h-56 w-56 sm:h-64 sm:w-64';

  const isHeavyImpact = level === 'epic_takeover' || level === 'legendary_finale';

  return (
    <div
      key={activeGift.id}
      role="status"
      aria-label={`عرض هدية ${gift.name} بمستوى ${meta.badge}`}
      className={`pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center overflow-hidden p-4 ${meta.scrimClass} ${
        isHeavyImpact ? 'animate-stage-impact' : ''
      }`}
    >
      {/* Initial kinetic screen flash for cinematic & legendary entries */}
      {(level === 'showcase' || isHeavyImpact) && (
        <div
          className={`absolute inset-0 animate-flash-burst ${
            level === 'legendary_finale'
              ? 'bg-amber-300/25'
              : level === 'epic_takeover'
              ? 'bg-cyan-300/22'
              : 'bg-white/15'
          }`}
        />
      )}

      {/* Rotating volumetric light rays behind showcase / titan / royal centerpieces */}
      {meta.haloGradient && (
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
          <div
            style={{ backgroundImage: meta.haloGradient }}
            className="h-[460px] w-[460px] rounded-full opacity-80 blur-xl animate-halo-spin"
          />
        </div>
      )}

      {/* Diagonal stage light sweep */}
      <div className="absolute -inset-y-16 inset-x-0 flex justify-center overflow-hidden">
        <div className="h-full w-28 bg-gradient-to-r from-transparent via-white/25 to-transparent blur-md animate-light-sweep" />
      </div>

      {/* High-FPS Canvas Particle Explosion */}
      <LiveGiftParticles triggerId={activeGift.id} level={level} />

      {/* Concentric expanding shockwave rings */}
      {isHeavyImpact && (
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
          <div className={`h-44 w-44 rounded-full border-2 ${meta.ringColor} animate-shockwave`} />
          <div
            style={{ animationDelay: '0.35s' }}
            className={`absolute h-56 w-56 rounded-full border-2 ${meta.ringColor} animate-shockwave`}
          />
          {level === 'legendary_finale' && (
            <div
              style={{ animationDelay: '0.7s' }}
              className="absolute h-64 w-64 rounded-full border-2 border-rose-400/75 animate-shockwave"
            />
          )}
        </div>
      )}

      {/* Centerpiece Photorealistic / 3D Artwork */}
      <div className={`relative z-10 flex flex-col items-center text-center ${centerAnimClass}`}>
        <GiftArtwork shape={gift.shape} variant="stage" className={artSizeClass} />

        {/* Metallic typographic announcement card */}
        <div
          className={`mt-2 rounded-2xl border ${meta.plaqueBorder} bg-[#08090D]/92 px-5 py-2.5 backdrop-blur-md shadow-[0_12px_38px_rgba(0,0,0,0.85)] space-y-0.5`}
        >
          <p className="text-[11px] font-bold text-amber-300 tabular-nums">
            {meta.badge} ·{' '}
            {isFreeSupport
              ? `${gift.coins.toLocaleString('en-US')} نقطة دعم مجانية`
              : `${egpFormatted} ج.م`}
            {isPreview ? ' · معاينة العرض' : ''}
          </p>
          <p className="text-sm sm:text-base font-extrabold text-white">
            {gift.name} — {senderName} ← {recipientName}
          </p>
          <p className="text-[11px] font-semibold text-emerald-300 tabular-nums">
            {isFreeSupport
              ? 'نقاط دعم وتفاعل مجانية (وضع الإطلاق التجريبي)'
              : `+${creatorShare.toLocaleString('en-US')} عملة · 70% صافي للمذيع بعد الرسوم`}
          </p>
        </div>
      </div>
    </div>
  );
}
