import { useEffect, useRef } from 'react';
import type { GiftAnimationLevel } from '../types/social';

interface LiveGiftParticlesProps {
  triggerId: number;
  level: GiftAnimationLevel;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
}

const PALETTES: Record<GiftAnimationLevel, string[]> = {
  combo: ['#FB7185', '#FDA4AF', '#FBBF24', '#FFFFFF'],
  spotlight: ['#38BDF8', '#7DD3FC', '#FDE047', '#FFFFFF'],
  showcase: ['#A78BFA', '#FF2D55', '#FDE047', '#FFFFFF'],
  epic_takeover: ['#2DD4BF', '#38BDF8', '#BAE6FD', '#FFFFFF'],
  legendary_finale: ['#FBBF24', '#FEF08A', '#FF2D55', '#38BDF8', '#FFFFFF'],
};

const COUNTS: Record<GiftAnimationLevel, number> = {
  combo: 26,
  spotlight: 46,
  showcase: 64,
  epic_takeover: 90,
  legendary_finale: 130,
};

export function LiveGiftParticles({ triggerId, level }: LiveGiftParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = (canvas.width = canvas.offsetWidth || 640);
    const height = (canvas.height = canvas.offsetHeight || 360);
    const colors = PALETTES[level];
    const count = COUNTS[level];

    const particles: Particle[] = Array.from({ length: count }, (_, i) => {
      const color = colors[i % colors.length];
      if (level === 'legendary_finale') {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
        const speed = 2.8 + Math.random() * 5.2;
        const startRadius = 68 + Math.random() * 24;
        return {
          x: width * 0.5 + Math.cos(angle) * startRadius,
          y: height * 0.42 + Math.sin(angle) * startRadius,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.5,
          radius: 1.4 + Math.random() * 2.4,
          color,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.009,
          gravity: 0.04,
        };
      }
      if (level === 'epic_takeover') {
        return {
          x: width * (0.2 + Math.random() * 0.6),
          y: height * 0.78,
          vx: (Math.random() - 0.5) * 6.5,
          vy: -(3.2 + Math.random() * 6.2),
          radius: 1.8 + Math.random() * 3.2,
          color,
          alpha: 1,
          decay: 0.01 + Math.random() * 0.009,
          gravity: 0.11,
        };
      }
      if (level === 'showcase') {
        return {
          x: width * 0.88,
          y: height * (0.2 + Math.random() * 0.6),
          vx: -(4.5 + Math.random() * 7.5),
          vy: (Math.random() - 0.5) * 2.2,
          radius: 1.5 + Math.random() * 2.8,
          color,
          alpha: 1,
          decay: 0.014 + Math.random() * 0.01,
          gravity: 0.01,
        };
      }
      return {
        x: width * (0.35 + Math.random() * 0.3),
        y: height * (0.45 + Math.random() * 0.25),
        vx: (Math.random() - 0.5) * 3.8,
        vy: -(1.8 + Math.random() * 4.2),
        radius: 1.5 + Math.random() * 2.6,
        color,
        alpha: 1,
        decay: 0.015 + Math.random() * 0.012,
        gravity: 0.03,
      };
    });

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';
      let alive = 0;

      for (const p of particles) {
        if (p.alpha <= 0) continue;
        alive += 1;
        if (!reducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.alpha = Math.max(0, p.alpha - p.decay);
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = level === 'legendary_finale' || level === 'epic_takeover' ? 14 : 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return alive > 0 && !reducedMotion;
    };

    if (reducedMotion) {
      drawFrame();
      return;
    }

    let rafId = 0;
    const step = () => {
      if (drawFrame()) {
        rafId = window.requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };
    rafId = window.requestAnimationFrame(step);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [triggerId, level]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
