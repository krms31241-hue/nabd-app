import { useState } from 'react';
import { CheckCircle2, LogIn, ShieldCheck, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { POLICIES_CONTENT } from '../i18n/policiesContent';

interface AuthConsentModalProps {
  open: boolean;
  onClose: () => void;
  onOpenFullPolicies: () => void;
  onConfirmSignIn: () => void;
}

export function AuthConsentModal({
  open,
  onClose,
  onOpenFullPolicies,
  onConfirmSignIn,
}: AuthConsentModalProps) {
  const { locale } = useLanguage();
  const copy = POLICIES_CONTENT[locale];
  const [agreed, setAgreed] = useState(true);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.consentTitle}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#14161D] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#FF2D55]" />
            <h2 className="text-base font-bold text-white">{copy.consentTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.cancelBtn}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="space-y-2 rounded-2xl border border-white/10 bg-[#0B0C10] p-4 text-xs leading-relaxed text-slate-300 list-disc ps-7">
          {copy.consentBullets.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>

        <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-200">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 accent-[#FF2D55]"
          />
          <span>
            {copy.consentAgreePrefix}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullPolicies();
              }}
              className="font-bold text-[#FF2D55] underline"
            >
              {copy.consentAgreeLink}
            </button>
            {copy.consentAgreeSuffix}
          </span>
        </label>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5"
          >
            {copy.cancelBtn}
          </button>
          <button
            type="button"
            disabled={!agreed}
            onClick={() => {
              onClose();
              onConfirmSignIn();
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
          >
            {agreed ? <LogIn className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            <span>{copy.consentContinue}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
