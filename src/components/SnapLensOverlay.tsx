import type { ArLensId } from '../types/social';

interface SnapLensOverlayProps {
  lens?: ArLensId;
  scale?: number;
  offsetY?: number;
  faceBox?: { xPct: number; yPct: number; widthPct: number } | null;
  compact?: boolean;
}

export function SnapLensOverlay({
  lens = 'none',
  scale = 1,
  offsetY = 0,
  faceBox,
  compact = false,
}: SnapLensOverlayProps) {
  if (!lens || lens === 'none') return null;

  const anchorX = faceBox ? faceBox.xPct : 50;
  const anchorY = faceBox ? faceBox.yPct : 44 + offsetY;
  const effectiveScale = faceBox
    ? Math.max(0.65, Math.min(1.6, (faceBox.widthPct / 46) * scale))
    : scale;

  if (lens === 'retro_vhs') {
    return (
      <div
        aria-hidden="true"
        data-lens-overlay="retro_vhs"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Subtle chromatic edge wash */}
        <div
          className="absolute inset-0 opacity-25 mix-blend-screen"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,40,80,0.45) 0%, transparent 18%, transparent 82%, rgba(30,220,255,0.45) 100%)',
          }}
        />
        {/* Scanlines */}
        <div
          className="absolute inset-0 animate-vhs-scan"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.09) 0px, rgba(255,255,255,0.09) 1px, transparent 1px, transparent 4px)',
          }}
        />
        {/* Vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 52%, rgba(0,0,0,0.68) 100%)',
          }}
        />
        {!compact && (
          <div
            dir="ltr"
            className="absolute top-3 right-3 flex items-center gap-1.5 rounded bg-black/50 px-2 py-0.5 font-mono text-[10px] font-bold tracking-widest text-white/95"
          >
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
            <span>VHS · SP</span>
          </div>
        )}
        {!compact && (
          <div
            dir="ltr"
            className="absolute bottom-14 right-3 font-mono text-[10px] font-semibold tracking-wider text-amber-200/90 drop-shadow"
          >
            DEC 18 1998
          </div>
        )}
      </div>
    );
  }

  if (lens === 'sparkles') {
    const stars = [
      { top: '16%', left: '18%', size: 22, delay: '0s', color: '#FEF08A' },
      { top: '22%', left: '78%', size: 28, delay: '0.4s', color: '#FDE047' },
      { top: '38%', left: '14%', size: 16, delay: '0.9s', color: '#FFFFFF' },
      { top: '44%', left: '84%', size: 20, delay: '0.2s', color: '#FDE68A' },
      { top: '62%', left: '22%', size: 24, delay: '0.7s', color: '#FEF9C3' },
      { top: '68%', left: '74%', size: 18, delay: '1.1s', color: '#FACC15' },
    ];
    return (
      <div
        aria-hidden="true"
        data-lens-overlay="sparkles"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute inset-0 opacity-30"
          style={{
            background:
              'radial-gradient(circle at 50% 35%, rgba(253,224,71,0.42), transparent 62%)',
          }}
        />
        {stars.map((s, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            style={{
              top: s.top,
              left: s.left,
              width: s.size * Math.min(1.25, effectiveScale),
              height: s.size * Math.min(1.25, effectiveScale),
              animationDelay: s.delay,
              filter: 'drop-shadow(0 0 8px rgba(253,224,71,0.85))',
            }}
            className="absolute animate-lens-twinkle"
          >
            <path
              d="M12 1 L14.6 9.4 L23 12 L14.6 14.6 L12 23 L9.4 14.6 L1 12 L9.4 9.4 Z"
              fill={s.color}
            />
          </svg>
        ))}
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-lens-overlay={lens}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        style={{
          left: `${anchorX}%`,
          top: `${anchorY}%`,
          transform: `translate(-50%, -50%) scale(${effectiveScale})`,
        }}
        className="absolute w-[74%] max-w-[260px] aspect-square flex items-center justify-center"
      >
        {lens === 'puppy' && (
          <svg viewBox="0 0 260 260" className="h-full w-full drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]">
            <defs>
              <linearGradient id="pupEarL" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#A97142" />
                <stop offset="55%" stopColor="#7C4A26" />
                <stop offset="100%" stopColor="#4A2912" />
              </linearGradient>
              <linearGradient id="pupEarR" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A97142" />
                <stop offset="55%" stopColor="#7C4A26" />
                <stop offset="100%" stopColor="#4A2912" />
              </linearGradient>
              <radialGradient id="pupNose" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor="#4B3B34" />
                <stop offset="65%" stopColor="#1B1412" />
                <stop offset="100%" stopColor="#090707" />
              </radialGradient>
              <linearGradient id="pupTongue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FB7185" />
                <stop offset="100%" stopColor="#E11D48" />
              </linearGradient>
            </defs>
            {/* Left floppy ear */}
            <path
              d="M68 78 C24 62, 16 124, 30 148 C40 164, 58 148, 66 124 Z"
              fill="url(#pupEarL)"
              stroke="#3B200D"
              strokeWidth="2.5"
            />
            <path d="M56 96 C38 92, 34 124, 42 138" fill="none" stroke="#C89162" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
            {/* Right floppy ear */}
            <path
              d="M192 78 C236 62, 244 124, 230 148 C220 164, 202 148, 194 124 Z"
              fill="url(#pupEarR)"
              stroke="#3B200D"
              strokeWidth="2.5"
            />
            <path d="M204 96 C222 92, 226 124, 218 138" fill="none" stroke="#C89162" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
            {/* Nose */}
            <ellipse cx="130" cy="158" rx="22" ry="15" fill="url(#pupNose)" />
            <ellipse cx="122" cy="152" rx="7" ry="4" fill="#FFFFFF" opacity="0.45" />
            {/* Animated playful tongue */}
            <g className="animate-lens-float" style={{ transformOrigin: '130px 182px' }}>
              <path
                d="M114 180 Q130 174 146 180 L144 214 Q130 228 116 214 Z"
                fill="url(#pupTongue)"
              />
              <line x1="130" y1="181" x2="130" y2="210" stroke="#9F1239" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
            </g>
          </svg>
        )}

        {lens === 'cat' && (
          <svg viewBox="0 0 260 260" className="h-full w-full drop-shadow-[0_0_16px_rgba(244,114,182,0.5)]">
            <defs>
              <linearGradient id="catEar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1E1B2E" />
                <stop offset="100%" stopColor="#3B0764" />
              </linearGradient>
              <linearGradient id="catInner" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F9A8D4" />
                <stop offset="100%" stopColor="#EC4899" />
              </linearGradient>
            </defs>
            {/* Left ear */}
            <path d="M52 104 L62 34 L112 78 Z" fill="url(#catEar)" stroke="#F472B6" strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M66 94 L71 52 L100 79 Z" fill="url(#catInner)" opacity="0.92" />
            {/* Right ear */}
            <path d="M208 104 L198 34 L148 78 Z" fill="url(#catEar)" stroke="#F472B6" strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M194 94 L189 52 L160 79 Z" fill="url(#catInner)" opacity="0.92" />
            {/* Pink heart nose */}
            <path d="M118 152 Q130 144 142 152 L130 166 Z" fill="#F472B6" stroke="#FFFFFF" strokeWidth="1.5" />
            {/* Whiskers */}
            <g stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" opacity="0.92">
              <line x1="38" y1="150" x2="96" y2="156" />
              <line x1="32" y1="165" x2="94" y2="164" />
              <line x1="42" y1="180" x2="96" y2="171" />
              <line x1="222" y1="150" x2="164" y2="156" />
              <line x1="228" y1="165" x2="166" y2="164" />
              <line x1="218" y1="180" x2="164" y2="171" />
            </g>
          </svg>
        )}

        {lens === 'sunglasses' && (
          <svg viewBox="0 0 260 260" className="h-full w-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.55)]">
            <defs>
              <linearGradient id="glassLens" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0F172A" />
                <stop offset="48%" stopColor="#0EA5E9" stopOpacity="0.88" />
                <stop offset="70%" stopColor="#1E293B" />
                <stop offset="100%" stopColor="#020617" />
              </linearGradient>
              <linearGradient id="goldRim" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FDE047" />
                <stop offset="50%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#FEF08A" />
              </linearGradient>
            </defs>
            {/* Left frame */}
            <path
              d="M34 114 C34 100, 110 98, 116 112 C122 128, 114 156, 78 158 C44 160, 34 134, 34 114 Z"
              fill="url(#glassLens)"
              stroke="url(#goldRim)"
              strokeWidth="4.5"
            />
            <path d="M46 116 L76 112 L52 146 Z" fill="#FFFFFF" opacity="0.28" />
            {/* Right frame */}
            <path
              d="M226 114 C226 100, 150 98, 144 112 C138 128, 146 156, 182 158 C216 160, 226 134, 226 114 Z"
              fill="url(#glassLens)"
              stroke="url(#goldRim)"
              strokeWidth="4.5"
            />
            <path d="M164 116 L194 112 L170 146 Z" fill="#FFFFFF" opacity="0.28" />
            {/* Bridge */}
            <path d="M114 112 Q130 104 146 112" fill="none" stroke="url(#goldRim)" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M118 120 Q130 116 142 120" fill="none" stroke="url(#goldRim)" strokeWidth="3" strokeLinecap="round" />
          </svg>
        )}

        {lens === 'crown' && (
          <svg
            viewBox="0 0 260 260"
            className="h-full w-full animate-lens-float drop-shadow-[0_10px_28px_rgba(245,158,11,0.65)]"
          >
            <defs>
              <linearGradient id="snapCrownGold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FEF9C3" />
                <stop offset="35%" stopColor="#F59E0B" />
                <stop offset="75%" stopColor="#B45309" />
                <stop offset="100%" stopColor="#FDE047" />
              </linearGradient>
            </defs>
            <path
              d="M52 110 L42 54 L92 84 L130 34 L168 84 L218 54 L208 110 Z"
              fill="url(#snapCrownGold)"
              stroke="#78350F"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <rect x="48" y="104" width="164" height="18" rx="9" fill="url(#snapCrownGold)" stroke="#78350F" strokeWidth="2.5" />
            {/* Jewels */}
            <circle cx="130" cy="113" r="6" fill="#E11D48" stroke="#FEF08A" strokeWidth="1.8" />
            <circle cx="88" cy="113" r="4.5" fill="#0EA5E9" stroke="#FEF08A" strokeWidth="1.4" />
            <circle cx="172" cy="113" r="4.5" fill="#0EA5E9" stroke="#FEF08A" strokeWidth="1.4" />
            <circle cx="130" cy="34" r="7" fill="#FEF08A" />
            <circle cx="42" cy="54" r="5" fill="#FEF08A" />
            <circle cx="218" cy="54" r="5" fill="#FEF08A" />
          </svg>
        )}

        {lens === 'butterfly' && (
          <div className="relative h-full w-full">
            <svg
              viewBox="0 0 80 60"
              style={{ top: '6%', left: '8%' }}
              className="absolute w-16 h-12 animate-lens-flutter drop-shadow-[0_0_12px_rgba(192,132,252,0.85)]"
            >
              <path d="M40 32 C22 4, 2 14, 8 34 C12 46, 30 44, 40 32 Z" fill="#C084FC" opacity="0.92" />
              <path d="M40 32 C58 4, 78 14, 72 34 C68 46, 50 44, 40 32 Z" fill="#F472B6" opacity="0.92" />
              <path d="M40 32 C24 38, 16 54, 28 54 C36 54, 40 44, 40 32 Z" fill="#818CF8" />
              <path d="M40 32 C56 38, 64 54, 52 54 C44 54, 40 44, 40 32 Z" fill="#FB7185" />
              <ellipse cx="40" cy="32" rx="3" ry="12" fill="#FFFFFF" />
            </svg>
            <svg
              viewBox="0 0 80 60"
              style={{ top: '2%', right: '8%', animationDelay: '0.35s' }}
              className="absolute w-14 h-11 animate-lens-flutter drop-shadow-[0_0_12px_rgba(244,114,182,0.85)]"
            >
              <path d="M40 32 C22 4, 2 14, 8 34 C12 46, 30 44, 40 32 Z" fill="#38BDF8" opacity="0.92" />
              <path d="M40 32 C58 4, 78 14, 72 34 C68 46, 50 44, 40 32 Z" fill="#C084FC" opacity="0.92" />
              <ellipse cx="40" cy="32" rx="2.5" ry="10" fill="#FEF08A" />
            </svg>
            <svg
              viewBox="0 0 80 60"
              style={{ top: '-4%', left: '37%', animationDelay: '0.7s' }}
              className="absolute w-16 h-12 animate-lens-flutter drop-shadow-[0_0_14px_rgba(253,224,71,0.75)]"
            >
              <path d="M40 32 C22 4, 2 14, 8 34 C12 46, 30 44, 40 32 Z" fill="#F472B6" opacity="0.95" />
              <path d="M40 32 C58 4, 78 14, 72 34 C68 46, 50 44, 40 32 Z" fill="#FDE047" opacity="0.92" />
              <ellipse cx="40" cy="32" rx="3" ry="11" fill="#FFFFFF" />
            </svg>
          </div>
        )}

        {lens === 'blush_hearts' && (
          <svg viewBox="0 0 260 260" className="h-full w-full">
            {/* Soft rosy cheeks */}
            <ellipse cx="72" cy="156" rx="28" ry="15" fill="#FB7185" opacity="0.38" style={{ filter: 'blur(6px)' }} />
            <ellipse cx="188" cy="156" rx="28" ry="15" fill="#FB7185" opacity="0.38" style={{ filter: 'blur(6px)' }} />
            {/* Crown of hearts */}
            {[
              { x: 60, y: 66, s: 0.72, delay: '0s' },
              { x: 96, y: 42, s: 0.85, delay: '0.3s' },
              { x: 130, y: 30, s: 1.05, delay: '0.1s' },
              { x: 164, y: 42, s: 0.85, delay: '0.5s' },
              { x: 200, y: 66, s: 0.72, delay: '0.2s' },
            ].map((h, i) => (
              <g key={i} transform={`translate(${h.x} ${h.y}) scale(${h.s})`}>
                <g
                  className="animate-lens-float"
                  style={{ animationDelay: h.delay, filter: 'drop-shadow(0 0 8px rgba(251,113,133,0.85))' }}
                >
                  <path
                    d="M0 10 C0 0, -16 0, -16 12 C-16 22, 0 32, 0 32 C0 32, 16 22, 16 12 C16 0, 0 0, 0 10 Z"
                    fill="#FF2D55"
                    stroke="#FFE4E6"
                    strokeWidth="1.8"
                  />
                </g>
              </g>
            ))}
          </svg>
        )}

        {lens === 'neon_visor' && (
          <svg viewBox="0 0 260 260" className="h-full w-full drop-shadow-[0_0_20px_rgba(34,211,238,0.85)]">
            <defs>
              <linearGradient id="visorGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.88" />
                <stop offset="50%" stopColor="#A855F7" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#EC4899" stopOpacity="0.88" />
              </linearGradient>
            </defs>
            <path
              d="M28 106 L232 106 L220 148 C210 156, 174 156, 150 144 L130 134 L110 144 C86 156, 50 156, 40 148 Z"
              fill="url(#visorGrad)"
              stroke="#67E8F9"
              strokeWidth="3.5"
            />
            <line x1="42" y1="118" x2="122" y2="118" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.65" strokeLinecap="round" />
            <line x1="142" y1="118" x2="218" y2="118" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.65" strokeLinecap="round" />
          </svg>
        )}
      </div>
    </div>
  );
}

export function ArLensIcon({ lens }: { lens: ArLensId }) {
  if (lens === 'none') {
    return (
      <svg viewBox="0 0 48 48" className="h-7 w-7 text-slate-300">
        <circle cx="24" cy="24" r="14" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <line x1="14" y1="34" x2="34" y2="14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (lens === 'blush_hearts') {
    return (
      <svg viewBox="0 0 48 48" className="h-full w-full p-1" data-lens-overlay="blush_hearts" aria-hidden="true">
        <defs>
          <radialGradient id="iconCheekGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FB7185" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#FB7185" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="14" cy="31" rx="8.5" ry="5.5" fill="url(#iconCheekGlow)" />
        <ellipse cx="34" cy="31" rx="8.5" ry="5.5" fill="url(#iconCheekGlow)" />
        <g transform="translate(24 11) scale(0.46)">
          <path
            d="M0 10 C0 0, -16 0, -16 12 C-16 22, 0 32, 0 32 C0 32, 16 22, 16 12 C16 0, 0 0, 0 10 Z"
            fill="#FF2D55"
            stroke="#FFE4E6"
            strokeWidth="2.2"
          />
        </g>
        <g transform="translate(12 17) scale(0.36)">
          <path
            d="M0 10 C0 0, -16 0, -16 12 C-16 22, 0 32, 0 32 C0 32, 16 22, 16 12 C16 0, 0 0, 0 10 Z"
            fill="#FF2D55"
            stroke="#FFE4E6"
            strokeWidth="2.4"
          />
        </g>
        <g transform="translate(36 17) scale(0.36)">
          <path
            d="M0 10 C0 0, -16 0, -16 12 C-16 22, 0 32, 0 32 C0 32, 16 22, 16 12 C16 0, 0 0, 0 10 Z"
            fill="#FF2D55"
            stroke="#FFE4E6"
            strokeWidth="2.4"
          />
        </g>
      </svg>
    );
  }
  const scale =
    lens === 'butterfly'
      ? 0.92
      : lens === 'crown'
      ? 1.08
      : 1.18;
  const offsetY =
    lens === 'crown'
      ? 16
      : lens === 'butterfly'
      ? 16
      : 6;
  return (
    <div className="relative h-full w-full flex items-center justify-center">
      <SnapLensOverlay lens={lens} scale={scale} offsetY={offsetY} compact />
    </div>
  );
}
