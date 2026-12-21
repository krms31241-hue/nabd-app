import { useState } from 'react';
import { SlidersHorizontal, Sparkles } from 'lucide-react';
import { AR_LENSES, VISUAL_FILTERS } from '../data/seedData';
import type { ArLensId, VisualFilter } from '../types/social';
import { ArLensIcon } from './SnapLensOverlay';

interface SnapLensPickerProps {
  arLens: ArLensId;
  visualFilter: VisualFilter;
  filterIntensity: number;
  lensScale: number;
  lensOffsetY: number;
  onSelectLens: (lens: ArLensId, suggestedFilter?: VisualFilter) => void;
  onSelectFilter: (filter: VisualFilter) => void;
  onChangeIntensity: (value: number) => void;
  onChangeLensScale: (value: number) => void;
  onChangeLensOffsetY: (value: number) => void;
}

const LENS_TABS: Array<{ id: 'all' | 'face' | 'glam' | 'mood'; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'face', label: 'الوجه' },
  { id: 'glam', label: 'فخامة' },
  { id: 'mood', label: 'أجواء' },
];

export function SnapLensPicker({
  arLens,
  visualFilter,
  filterIntensity,
  lensScale,
  lensOffsetY,
  onSelectLens,
  onSelectFilter,
  onChangeIntensity,
  onChangeLensScale,
  onChangeLensOffsetY,
}: SnapLensPickerProps) {
  const [lensCat, setLensCat] = useState<'all' | 'face' | 'glam' | 'mood'>('all');
  const [showFineTune, setShowFineTune] = useState(false);

  const visibleLenses = AR_LENSES.filter((item) =>
    lensCat === 'all' || item.id === 'none' ? true : item.category === lensCat
  );

  return (
    <div className="min-w-0 overflow-hidden space-y-3 rounded-2xl border border-white/10 bg-[#0B0C10] p-3.5">
      {/* Header + Lens Category Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold text-white">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>عدسات وفلاتر سناب التفاعلية</span>
        </span>
        <div className="flex items-center gap-1" role="tablist" aria-label="أقسام العدسات">
          {LENS_TABS.map((t) => {
            const active = lensCat === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setLensCat(t.id)}
                className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-amber-400 text-[#0B0C10]'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Snapchat Circular AR Lens Carousel */}
      <div className="flex items-start gap-2.5 overflow-x-auto pb-1.5">
        {visibleLenses.map((item) => {
          const active = arLens === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectLens(item.id, item.defaultFilter)}
              aria-label={`عدسة ${item.label}`}
              aria-pressed={active}
              className="group flex shrink-0 flex-col items-center gap-1.5 w-16"
            >
              <span
                style={{
                  borderColor: active ? item.accent : 'rgba(255,255,255,0.14)',
                  boxShadow: active ? `0 0 18px ${item.accent}66` : 'none',
                }}
                className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-2 bg-[#14161D] transition-transform group-hover:scale-105"
              >
                <ArLensIcon lens={item.id} />
              </span>
              <span
                className={`text-[10px] leading-tight text-center font-semibold ${
                  active ? 'text-amber-300' : 'text-slate-400 group-hover:text-white'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Color Grading Filters Swatch Strip */}
      <div className="space-y-1.5 border-t border-white/10 pt-2.5">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>فلاتر الألوان (للصور والفيديو)</span>
          <button
            type="button"
            onClick={() => setShowFineTune((v) => !v)}
            className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-sky-200"
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>{showFineTune ? 'إخفاء الضبط الدقيق' : 'ضبط القوة والموضع'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {VISUAL_FILTERS.map((f) => {
            const active = visualFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onSelectFilter(f.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#FF2D55] bg-[#FF2D55]/15 text-white'
                    : 'border-white/10 bg-[#14161D] text-slate-300 hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  style={{ background: f.swatch }}
                  className="h-3.5 w-3.5 rounded-full border border-white/25"
                />
                <span>{f.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fine-tune sliders (Intensity + Face Anchor size/height) */}
      {showFineTune && (
        <div className="grid gap-2.5 sm:grid-cols-3 border-t border-white/10 pt-2.5 text-[11px]">
          <label className="space-y-1 text-slate-300">
            <span className="flex items-center justify-between">
              <span>قوة الفلتر</span>
              <span className="font-mono text-amber-300 tabular-nums">{filterIntensity}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={filterIntensity}
              onChange={(e) => onChangeIntensity(Number(e.target.value))}
              aria-label="قوة الفلتر"
              className="w-full accent-[#FF2D55]"
            />
          </label>

          <label className="space-y-1 text-slate-300">
            <span className="flex items-center justify-between">
              <span>حجم العدسة</span>
              <span className="font-mono text-sky-300 tabular-nums">{Math.round(lensScale * 100)}%</span>
            </span>
            <input
              type="range"
              min={0.65}
              max={1.55}
              step={0.05}
              value={lensScale}
              onChange={(e) => onChangeLensScale(Number(e.target.value))}
              aria-label="حجم العدسة"
              className="w-full accent-sky-400"
            />
          </label>

          <label className="space-y-1 text-slate-300">
            <span className="flex items-center justify-between">
              <span>ارتفاع العدسة</span>
              <span className="font-mono text-emerald-300 tabular-nums">{lensOffsetY > 0 ? `+${lensOffsetY}` : lensOffsetY}</span>
            </span>
            <input
              type="range"
              min={-25}
              max={25}
              value={lensOffsetY}
              onChange={(e) => onChangeLensOffsetY(Number(e.target.value))}
              aria-label="ارتفاع العدسة"
              className="w-full accent-emerald-400"
            />
          </label>
        </div>
      )}
    </div>
  );
}
