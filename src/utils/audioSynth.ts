import type { ReelPost } from '../types/social';

export interface AudioPlayOptions {
  audioUrl?: string;
  startSeconds?: number;
  volume?: number;
  bpm?: number;
}

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private masterGain: GainNode | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private step = 0;

  private scales: Record<ReelPost['soundMood'], number[]> = {
    ambient: [220, 261.63, 329.63, 392.0, 440, 523.25],
    lofi: [196, 246.94, 293.66, 349.23, 392.0, 440],
    electronic: [146.83, 220, 293.66, 349.23, 440, 587.33],
    acoustic: [261.63, 329.63, 392.0, 493.88, 523.25, 659.25],
  };

  start(mood: ReelPost['soundMood'], options: AudioPlayOptions = {}): void {
    this.stop();
    if (typeof window === 'undefined') return;
    const volume = Math.max(0, Math.min(1, options.volume ?? 0.8));

    // When a safe real audio URL is available, play it directly with volume & start offset.
    if (options.audioUrl) {
      try {
        const el = new Audio(options.audioUrl);
        el.loop = true;
        el.volume = volume;
        if (options.startSeconds && options.startSeconds > 0) {
          el.addEventListener(
            'loadedmetadata',
            () => {
              if (Number.isFinite(el.duration) && el.duration > options.startSeconds!) {
                el.currentTime = options.startSeconds!;
              }
            },
            { once: true }
          );
        }
        el.play().catch(() => {
          // Graceful fallback to synth if browser blocks or media URL is unavailable
          this.startSynth(mood, volume, options.bpm, options.startSeconds);
        });
        this.htmlAudio = el;
        return;
      } catch {
        // Fallback to synth below
      }
    }

    this.startSynth(mood, volume, options.bpm, options.startSeconds);
  }

  private startSynth(
    mood: ReelPost['soundMood'],
    volume: number,
    bpm?: number,
    startSeconds = 0
  ): void {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.075 * volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      this.step = Math.floor(Math.max(0, startSeconds) * 2);

      const notes = this.scales[mood] ?? this.scales.ambient;
      const baseMs =
        bpm && bpm >= 60 && bpm <= 180
          ? Math.round(60000 / bpm)
          : mood === 'electronic'
            ? 380
            : mood === 'lofi'
              ? 540
              : 720;

      const triggerNote = () => {
        if (!this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();

        const freq = notes[(this.step * 2 + (this.step % 3)) % notes.length];
        osc.type = mood === 'electronic' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);

        env.gain.setValueAtTime(0.001, now);
        env.gain.exponentialRampToValueAtTime(0.45, now + 0.06);
        env.gain.exponentialRampToValueAtTime(0.001, now + baseMs / 1000);

        osc.connect(env);
        env.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + baseMs / 1000 + 0.05);
        this.step += 1;
      };

      triggerNote();
      this.timer = window.setInterval(triggerNote, baseMs);
    } catch {
      // AudioContext blocked or unavailable in headless environment
    }
  }

  setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    if (this.htmlAudio) {
      this.htmlAudio.volume = clamped;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(0.075 * clamped, this.ctx.currentTime);
    }
  }

  stop(): void {
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio.removeAttribute('src');
      this.htmlAudio.load();
      this.htmlAudio = null;
    }
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
  }
}

export const soundEngine = new AmbientSoundEngine();
