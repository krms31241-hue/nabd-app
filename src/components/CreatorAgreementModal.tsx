import { FileText, HeartHandshake, Scale, X } from 'lucide-react';
import { CREATOR_AGREEMENT_CONTENT } from '../i18n/creatorAgreementContent';
import { useLanguage } from '../i18n/LanguageContext';

interface CreatorAgreementInlineLineProps {
  onOpenAgreement: () => void;
  className?: string;
}

export function CreatorAgreementInlineLine({
  onOpenAgreement,
  className = '',
}: CreatorAgreementInlineLineProps) {
  const { locale } = useLanguage();
  const copy = CREATOR_AGREEMENT_CONTENT[locale];

  return (
    <div
      data-testid="revenue-split-summary"
      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-100 ${className}`}
    >
      <span className="inline-flex items-center gap-1.5 font-semibold">
        <Scale className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
        <span>{copy.summaryLine}</span>
      </span>
      <button
        type="button"
        onClick={onOpenAgreement}
        className="inline-flex items-center gap-1 font-bold text-emerald-300 hover:text-emerald-200 underline underline-offset-2 whitespace-nowrap"
      >
        <FileText className="h-3 w-3 shrink-0" />
        <span>{copy.openLinkLabel}</span>
      </button>
    </div>
  );
}

interface CreatorAgreementModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CreatorAgreementModal({ isOpen, onClose }: CreatorAgreementModalProps) {
  const { locale } = useLanguage();
  const copy = CREATOR_AGREEMENT_CONTENT[locale];

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.modalTitle}
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#0E1015] p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Scale className="h-5 w-5 text-emerald-400 shrink-0" />
              <h2 className="text-base font-bold text-white">{copy.modalTitle}</h2>
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                {copy.badgeLabel}
              </span>
            </div>
            <p className="text-xs text-slate-400">{copy.modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeBtn}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Formula Visual Bar */}
        <section className="rounded-2xl border border-emerald-500/25 bg-[#14161D] p-4 space-y-2.5">
          <p className="text-xs font-bold text-white">{copy.formulaTitle}</p>
          <div className="flex h-7 w-full overflow-hidden rounded-lg text-[11px] font-bold">
            <div className="flex w-[70%] items-center justify-center bg-emerald-500/85 text-[#08120E]">
              {copy.creatorPctLabel}
            </div>
            <div className="flex w-[30%] items-center justify-center bg-slate-700 text-slate-100">
              {copy.platformPctLabel}
            </div>
          </div>
          <p className="text-xs leading-relaxed text-slate-300">{copy.formulaNote}</p>
        </section>

        {/* Legal Clauses */}
        <div className="space-y-3">
          {copy.clauses.map((clause) => (
            <article
              key={clause.title}
              className="rounded-2xl border border-white/10 bg-[#14161D] p-4 space-y-1.5"
            >
              <h3 className="text-xs sm:text-sm font-bold text-white">{clause.title}</h3>
              <p className="text-xs leading-relaxed text-slate-300">{clause.body}</p>
            </article>
          ))}
        </div>

        {/* Gaza Initiative 0% Carve-Out */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs leading-relaxed text-emerald-100">
          <HeartHandshake className="h-4 w-4 shrink-0 text-emerald-300 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold text-emerald-300">{copy.initiativeNoteTitle}</p>
            <p className="text-emerald-100/90">{copy.initiativeNoteBody}</p>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl bg-[#FF2D55] px-5 text-xs font-semibold text-white hover:bg-[#e6264b]"
          >
            {copy.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
