import { SlidersHorizontal, X } from 'lucide-react';
import { CATEGORIES } from '../data/seedData';
import type { AlgorithmPreferences, ReelCategory } from '../types/social';

interface FeedTunerModalProps {
  isOpen: boolean;
  prefs: AlgorithmPreferences;
  onClose: () => void;
  onChangePrefs: (next: AlgorithmPreferences) => void;
}

const TUNABLE_CATEGORIES = CATEGORIES.filter(
  (c): c is Exclude<ReelCategory, 'الكل'> => c !== 'الكل'
);

export function FeedTunerModal({
  isOpen,
  prefs,
  onClose,
  onChangePrefs,
}: FeedTunerModalProps) {
  if (!isOpen) return null;

  const setCategoryState = (
    cat: Exclude<ReelCategory, 'الكل'>,
    state: 'boost' | 'neutral' | 'mute'
  ) => {
    const boosted = prefs.boostedCategories.filter((c) => c !== cat);
    const muted = prefs.mutedCategories.filter((c) => c !== cat);
    if (state === 'boost') boosted.push(cat);
    if (state === 'mute') muted.push(cat);
    onChangePrefs({
      boostedCategories: boosted,
      mutedCategories: muted,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تخصيص خوارزمية الخلاصة"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#14161D] p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-[#FF2D55]" />
            <h2 className="text-base font-bold text-white">تخصيص خوارزمية «لك»</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق تخصيص الخلاصة"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-300">
          على عكس التطبيقات الأخرى، أنت تتحكم هنا في ما يظهر لك: عزّز المجالات التي تحبها أو أخفِ ما لا يهمك.
        </p>

        <ul className="space-y-2.5">
          {TUNABLE_CATEGORIES.map((cat) => {
            const isBoosted = prefs.boostedCategories.includes(cat);
            const isMuted = prefs.mutedCategories.includes(cat);
            const current = isBoosted ? 'boost' : isMuted ? 'mute' : 'neutral';

            return (
              <li
                key={cat}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0C10] px-3.5 py-2.5"
              >
                <span className="text-sm font-semibold text-white">{cat}</span>
                <div className="flex items-center gap-1 rounded-lg bg-[#14161D] p-1">
                  <button
                    type="button"
                    onClick={() => setCategoryState(cat, 'boost')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      current === 'boost'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    أكثر
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategoryState(cat, 'neutral')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      current === 'neutral'
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    عادي
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategoryState(cat, 'mute')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      current === 'mute'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    إخفاء
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() =>
              onChangePrefs({ boostedCategories: [], mutedCategories: [] })
            }
            className="text-xs font-medium text-slate-400 hover:text-white"
          >
            إعادة الضبط التلقائي
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl bg-[#FF2D55] px-5 text-xs font-semibold text-white hover:bg-[#e6264b]"
          >
            تطبيق التفضيلات
          </button>
        </div>
      </div>
    </div>
  );
}
