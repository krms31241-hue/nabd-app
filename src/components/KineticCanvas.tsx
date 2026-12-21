import { useEffect, useRef } from 'react';
import type { KineticTheme } from '../types/social';

interface KineticCanvasProps {
  theme?: KineticTheme;
  isPlaying: boolean;
  className?: string;
}

const PALETTES: Record<KineticTheme, { bg: string; c1: string; c2: string; c3: string }> = {
  aurora: {
    bg: '#090D16',
    c1: 'rgba(255, 45, 85, 0.42)',
    c2: 'rgba(56, 189, 248, 0.34)',
    c3: 'rgba(16, 185, 129, 0.28)',
  },
  pulse: {
    bg: '#0D0B14',
    c1: 'rgba(255, 45, 85, 0.48)',
    c2: 'rgba(245, 158, 11, 0.35)',
    c3: 'rgba(139, 92, 246, 0.30)',
  },
  prism: {
    bg: '#0B101B',
    c1: 'rgba(59, 130, 246, 0.42)',
    c2: 'rgba(236, 72, 153, 0.36)',
    c3: 'rgba(245, 158, 11, 0.28)',
  },
  noir: {
    bg: '#0B0C10',
    c1: 'rgba(226, 232, 240, 0.18)',
    c2: 'rgba(255, 45, 85, 0.26)',
    c3: 'rgba(100, 116, 139, 0.24)',
  },
};

export function KineticCanvas({ theme = 'aurora', isPlaying, className = '' }: KineticCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playingRef = useRef(isPlaying);
  playingRef.current = isPlaying;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = PALETTES[theme] ?? PALETTES.aurora;
    let rafId = 0;
    let t = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, w, h);

      const blobs = [
        { x: 0.5 + Math.sin(t * 0.7) * 0.24, y: 0.35 + Math.cos(t * 0.5) * 0.18, r: 0.55, color: palette.c1 },
        { x: 0.48 + Math.cos(t * 0.6) * 0.26, y: 0.64 + Math.sin(t * 0.8) * 0.16, r: 0.5, color: palette.c2 },
        { x: 0.52 + Math.sin(t * 0.4 + 2) * 0.2, y: 0.5 + Math.cos(t * 0.7 + 1) * 0.22, r: 0.42, color: palette.c3 },
      ];

      for (const blob of blobs) {
        const cx = blob.x * w;
        const cy = blob.y * h;
        const rad = blob.r * Math.max(w, h);
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        grad.addColorStop(0, blob.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Subtle audio-reactive horizon waveform lines
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.5;
      for (let row = 0; row < 4; row++) {
        ctx.beginPath();
        const baseY = h * (0.42 + row * 0.05);
        for (let x = 0; x <= w; x += 12) {
          const amp = (14 + row * 5) * Math.sin(t * 1.6 + row);
          const y = baseY + Math.sin(x * 0.02 + t * 2.1 + row) * amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (playingRef.current) {
        t += 0.016;
      }
      rafId = window.requestAnimationFrame(draw);
    };

    draw();
    return () => window.cancelAnimationFrame(rafId);
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={640}
      data-testid="kinetic-canvas"
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
