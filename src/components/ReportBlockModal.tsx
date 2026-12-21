import { useState, type FormEvent } from 'react';
import { Ban, CheckCircle2, Flag, ShieldAlert, VolumeX, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { ReportTargetType, ViolationCategory } from '../types/safety';
import { VIOLATION_CATALOG } from '../utils/safetyEngine';

export interface ReportTarget {
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  targetUserId: string;
  targetUserName: string;
}

interface ReportBlockModalProps {
  target: ReportTarget | null;
  isAlreadyBlocked: boolean;
  isAlreadyMuted?: boolean;
  onClose: () => void;
  onSubmitReport: (payload: {
    target: ReportTarget;
    category: ViolationCategory;
    note: string;
  }) => void;
  onBlockUser: (userId: string, userName: string) => void;
  onMuteUser?: (userId: string, userName: string) => void;
}

const TARGET_LABELS: Record<ReportTargetType, string> = {
  post: 'فيديو',
  comment: 'تعليق',
  message: 'رسالة خاصة',
  live: 'بث مباشر LIVE',
  user: 'مستخدم',
};

export function ReportBlockModal({
  target,
  isAlreadyBlocked,
  isAlreadyMuted = false,
  onClose,
  onSubmitReport,
  onBlockUser,
  onMuteUser,
}: ReportBlockModalProps) {
  const { t } = useLanguage();
  const [category, setCategory] = useState<ViolationCategory>('profanity_abuse');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!target) return null;

  const selectedMeta = VIOLATION_CATALOG.find((item) => item.id === category);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitReport({ target, category, note });
    setSubmitted(true);
  };

  const handleResetAndClose = () => {
    setSubmitted(false);
    setNote('');
    setCategory('profanity_abuse');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('reportTitle')}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#14161D] p-5 shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-[#FF2D55]" />
            <h2 className="text-base font-bold text-white">
              {t('reportTitle')} · {TARGET_LABELS[target.targetType]}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label={t('reportClose')}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0B0C10] px-3.5 py-2.5 text-xs">
          <p className="font-semibold text-white truncate">{target.targetLabel}</p>
          <p className="text-slate-400">{t('reportAccount')}: {target.targetUserName}</p>
        </div>

        {submitted ? (
          <div className="space-y-4 py-3 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-white">
                {category === 'respectful_opinion'
                  ? t('reportAllowedTitle')
                  : t('reportReceivedTitle')}
              </p>
              <p className="text-xs leading-relaxed text-slate-400">
                {category === 'respectful_opinion'
                  ? t('reportAllowedDesc')
                  : t('reportReceivedDesc')}
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetAndClose}
              className="rounded-xl bg-[#FF2D55] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#e6264b]"
            >
              {t('reportOk')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-slate-300">
                {t('reportPickReason')}
              </legend>
              <div className="space-y-1.5">
                {VIOLATION_CATALOG.map((item) => {
                  const selected = category === item.id;
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3 text-xs transition-colors ${
                        selected
                          ? item.severity === 'critical'
                            ? 'border-rose-500 bg-rose-500/15'
                            : item.severity === 'allowed'
                              ? 'border-emerald-500 bg-emerald-500/10'
                              : 'border-[#FF2D55] bg-[#FF2D55]/10'
                          : 'border-white/10 bg-[#0B0C10] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <input
                          type="radio"
                          name="report-category"
                          checked={selected}
                          onChange={() => setCategory(item.id)}
                          className="mt-0.5 accent-[#FF2D55]"
                        />
                        <div className="space-y-0.5">
                          <p className="font-bold text-white">{item.label}</p>
                          <p className="text-[11px] leading-relaxed text-slate-400">
                            {item.description}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          item.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-300'
                            : item.severity === 'allowed'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {item.shortRule}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {selectedMeta?.severity === 'critical' && (
              <p className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{t('reportIslamWarning')}</span>
              </p>
            )}

            <div className="space-y-1">
              <label htmlFor="report-note" className="text-xs font-semibold text-slate-300">
                {t('reportNoteLabel')}
              </label>
              <textarea
                id="report-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('reportNotePlaceholder')}
                className="w-full rounded-xl border border-white/10 bg-[#0B0C10] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                {onMuteUser && (
                  <button
                    type="button"
                    onClick={() => {
                      onMuteUser(target.targetUserId, target.targetUserName);
                      handleResetAndClose();
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      isAlreadyMuted
                        ? 'border-amber-500/45 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                        : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <VolumeX className="h-3.5 w-3.5" />
                    <span>{isAlreadyMuted ? t('reportUnmute') : t('reportMute')}</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={isAlreadyBlocked}
                  onClick={() => {
                    onBlockUser(target.targetUserId, target.targetUserName);
                    handleResetAndClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-45"
                >
                  <Ban className="h-3.5 w-3.5" />
                  <span>{isAlreadyBlocked ? t('reportBlocked') : `${t('reportBlock')} ${target.targetUserName}`}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5"
                >
                  {t('reportCancel')}
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#FF2D55] px-4 py-2 text-xs font-bold text-white hover:bg-[#e6264b]"
                >
                  {t('reportSubmit')}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
