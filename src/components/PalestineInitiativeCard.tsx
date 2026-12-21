import { ExternalLink, HeartHandshake, Info, Lock, ShieldCheck, X } from 'lucide-react';
import { INITIATIVE_CONTENT } from '../i18n/initiativeContent';
import { useLanguage } from '../i18n/LanguageContext';
import type { ReliefOrgItem } from '../types/platform';

interface GazaSupportBadgeProps {
  compact?: boolean;
  className?: string;
}

export function GazaSupportBadge({ compact = false, className = '' }: GazaSupportBadgeProps) {
  const { locale } = useLanguage();
  const copy = INITIATIVE_CONTENT[locale];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/12 text-emerald-300 font-semibold whitespace-nowrap ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      } ${className}`}
    >
      <HeartHandshake className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
      <span>{copy.badgeLabel}</span>
    </span>
  );
}

interface FreeLaunchBannerProps {
  className?: string;
}

export function FreeLaunchBanner({ className = '' }: FreeLaunchBannerProps) {
  const { locale } = useLanguage();
  const copy = INITIATIVE_CONTENT[locale];

  return (
    <div
      role="status"
      data-testid="free-launch-banner"
      className={`flex items-start gap-2.5 rounded-2xl border border-sky-500/35 bg-sky-500/10 px-4 py-3 text-xs leading-relaxed text-sky-100 ${className}`}
    >
      <Info className="h-4 w-4 shrink-0 text-sky-300 mt-0.5" />
      <div className="space-y-0.5">
        <p className="font-bold text-white">{copy.freeLaunchTitle}</p>
        <p className="text-sky-100/90">{copy.freeLaunchNotice}</p>
      </div>
    </div>
  );
}

interface PalestineInitiativeCardProps {
  whitelist: ReliefOrgItem[];
  paymentsMode: 'demo' | 'live';
  onOpenPolicies?: () => void;
}

export function PalestineInitiativeCard({
  whitelist,
  paymentsMode,
  onOpenPolicies,
}: PalestineInitiativeCardProps) {
  const { locale } = useLanguage();
  const copy = INITIATIVE_CONTENT[locale];
  const activeOrgs = whitelist.filter((org) => org.enabled);
  const isLive = paymentsMode === 'live';

  return (
    <section
      aria-label={copy.title}
      data-testid="gaza-initiative-card"
      className="rounded-2xl border border-emerald-500/25 bg-[#14161D] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-300">
            <HeartHandshake className="h-5 w-5" />
          </span>
          <div className="space-y-1 min-w-0">
            <h2 className="text-base font-bold text-white">{copy.title}</h2>
            <p className="text-xs text-slate-400 leading-relaxed">{copy.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
            {copy.zeroFeeBadge}
          </span>
          <span className="rounded-md bg-white/10 px-2 py-0.5 text-slate-200">
            {copy.optInBadge}
          </span>
          <span
            className={`rounded-md px-2 py-0.5 ${
              isLive
                ? 'bg-sky-500/15 text-sky-300'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {isLive ? copy.liveDirectBadge : copy.demoPreviewBadge}
          </span>
        </div>
      </div>

      {/* Exact required transparency notice */}
      <div className="rounded-xl border border-emerald-500/20 bg-[#0B0C10] p-3.5 text-xs leading-relaxed text-slate-200 flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
        <p>{copy.transparencyNotice}</p>
      </div>

      {/* Mode clarification */}
      <div className="flex items-start gap-2 text-[11px] text-slate-400 leading-relaxed">
        <Info className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${isLive ? 'text-sky-400' : 'text-amber-300'}`} />
        <p>{isLive ? copy.livePaymentNote : copy.demoPreviewNote}</p>
      </div>

      {/* Whitelisted Organizations */}
      {activeOrgs.length === 0 ? (
        <p className="rounded-xl border border-white/10 bg-[#0B0C10] p-4 text-center text-xs text-slate-400">
          {copy.noActiveOrgs}
        </p>
      ) : (
        <div className={`grid gap-3 ${activeOrgs.length === 1 ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
          {activeOrgs.map((org) => (
            <article
              key={org.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0C10] p-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">{org.name}</h3>
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                </div>
                <p className="text-xs leading-relaxed text-slate-400">{org.description}</p>
                <p className="font-mono text-[11px] text-slate-500 truncate">
                  <bdi dir="ltr">{org.officialUrl}</bdi>
                </p>
              </div>

              {isLive && /^https:\/\//i.test(org.officialUrl.trim()) ? (
                <a
                  href={org.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/35 px-3 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30 transition-colors"
                >
                  <span>{copy.visitOfficialBtn}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-semibold text-slate-400 cursor-not-allowed"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{copy.previewDisabledBtn}</span>
                </button>
              )}
            </article>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-400">
        <span>{copy.adminOnlyNotice}</span>
        {onOpenPolicies && (
          <button
            type="button"
            onClick={onOpenPolicies}
            className="font-semibold text-emerald-300 hover:underline whitespace-nowrap"
          >
            {copy.policyLinkLabel}
          </button>
        )}
      </div>
    </section>
  );
}

interface PalestineInitiativeModalProps {
  isOpen: boolean;
  whitelist: ReliefOrgItem[];
  paymentsMode: 'demo' | 'live';
  onClose: () => void;
}

export function PalestineInitiativeModal({
  isOpen,
  whitelist,
  paymentsMode,
  onClose,
}: PalestineInitiativeModalProps) {
  const { locale } = useLanguage();
  const copy = INITIATIVE_CONTENT[locale];

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.title}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-emerald-500/25 bg-[#0E1015] p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-white flex items-center gap-2">
            <HeartHandshake className="h-4 w-4 text-emerald-400" />
            <span>{copy.title}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeBtn}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <PalestineInitiativeCard whitelist={whitelist} paymentsMode={paymentsMode} />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-white/15 bg-white/5 px-5 text-xs font-semibold text-white hover:bg-white/10"
          >
            {copy.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
