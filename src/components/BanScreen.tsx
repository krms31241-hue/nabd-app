import {
  Clock,
  LogOut,
  Mail,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldBan,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { LocaleId } from '../i18n/translations';
import type { ActiveBan } from '../types/safety';
import { formatBanDate } from '../utils/safetyEngine';

const DEFAULT_SUPPORT_EMAIL = 'krms31241@gmail.com';

interface BanCopy {
  tempTitle: string;
  permTitle: string;
  subtitle: (name: string) => string;
  reasonLabel: string;
  expiryLabel: string;
  permanentValue: string;
  expiresRefPrefix: string;
  strikesLabel: string;
  frozenNotice: string;
  redLineBadge: string;
  supportNote: string;
  signOutBtn: string;
  contactSupport: string;
  viewPolicies: string;
  adminDemo: string;
  mailSubject: string;
  mailBody: (name: string, reason: string) => string;
  dialogLabel: string;
  durationTemp: (days: number) => string;
}

const BAN_COPY: Record<LocaleId, BanCopy> = {
  ar: {
    tempTitle: 'حسابك موقوف مؤقتاً',
    permTitle: 'تم إيقاف الحساب لمدة 10 سنوات',
    subtitle: (name) =>
      `مرحباً ${name}، تم تقييد دخولك إلى حسابك على منصة «نبض | Nabd» لمخالفة إرشادات المجتمع.`,
    reasonLabel: 'سبب الإيقاف',
    expiryLabel: 'تاريخ ووقت انتهاء الحظر',
    permanentValue: 'دائم - 10 سنوات',
    expiresRefPrefix: 'ينتهي في',
    strikesLabel: 'عدد المخالفات',
    frozenNotice:
      'تم تجميد الرصيد المرتبط بالمحتوى المخالف مؤقتاً لحين المراجعة الإدارية.',
    redLineBadge: 'مخالفة خط أحمر: الإساءة للدين الإسلامي',
    supportNote:
      'إذا كنت تعتقد أن الإيقاف تم عن طريق الخطأ أو الحالة غير واضحة، يمكنك مراسلة فريق الدعم للمراجعة.',
    signOutBtn: 'تسجيل الخروج',
    contactSupport: 'تواصل مع الدعم',
    viewPolicies: 'مراجعة السياسات والأمان',
    adminDemo: 'لوحة الإدارة (تجربة)',
    mailSubject: 'طلب مراجعة إيقاف حساب — منصة نبض',
    mailBody: (name, reason) =>
      `مرحباً فريق دعم نبض،\nأرغب في مراجعة حالة إيقاف حسابي.\nالاسم: ${name}\nالسبب الظاهر: ${reason}\n`,
    dialogLabel: 'شاشة إيقاف الحساب',
    durationTemp: (days) => `${days} أيام`,
  },
  en: {
    tempTitle: 'Your account is temporarily suspended',
    permTitle: 'Account suspended for 10 years',
    subtitle: (name) =>
      `Hi ${name}, access to your Nabd account has been restricted due to a community guidelines violation.`,
    reasonLabel: 'Reason',
    expiryLabel: 'Ban expiry date & time',
    permanentValue: 'Permanent - 10 years',
    expiresRefPrefix: 'Ends on',
    strikesLabel: 'Violations count',
    frozenNotice:
      'Earnings tied to violating content are temporarily frozen pending review.',
    redLineBadge: 'Red line violation: Insulting Islam',
    supportNote:
      'If you believe this suspension is unclear or made in error, contact support for a review.',
    signOutBtn: 'Sign Out',
    contactSupport: 'Contact Support',
    viewPolicies: 'Review Policies & Safety',
    adminDemo: 'Admin Dashboard (Demo)',
    mailSubject: 'Account suspension review request — Nabd',
    mailBody: (name, reason) =>
      `Hello Nabd Support,\nI would like to request a review of my account suspension.\nName: ${name}\nDisplayed reason: ${reason}\n`,
    dialogLabel: 'Account Suspended',
    durationTemp: (days) => `${days} days`,
  },
  fr: {
    tempTitle: 'Votre compte est temporairement suspendu',
    permTitle: 'Compte suspendu pour 10 ans',
    subtitle: (name) =>
      `Bonjour ${name}, l’accès à votre compte Nabd a été restreint pour non-respect des règles de la communauté.`,
    reasonLabel: 'Motif',
    expiryLabel: 'Date et heure de fin',
    permanentValue: 'Permanent - 10 ans',
    expiresRefPrefix: 'Se termine le',
    strikesLabel: 'Infractions',
    frozenNotice:
      'Les gains liés au contenu incriminé sont gelés temporairement pour examen.',
    redLineBadge: 'Ligne rouge : Offense envers l’islam',
    supportNote:
      'Si vous estimez que cette suspension est une erreur, contactez le support pour examen.',
    signOutBtn: 'Se déconnecter',
    contactSupport: 'Contacter le support',
    viewPolicies: 'Politiques & Sécurité',
    adminDemo: 'Tableau Admin (Démo)',
    mailSubject: 'Demande de révision de suspension — Nabd',
    mailBody: (name, reason) =>
      `Bonjour l’équipe Nabd,\nJe souhaite faire examiner la suspension de mon compte.\nNom : ${name}\nMotif affiché : ${reason}\n`,
    dialogLabel: 'Compte suspendu',
    durationTemp: (days) => `${days} jours`,
  },
  es: {
    tempTitle: 'Tu cuenta está suspendida temporalmente',
    permTitle: 'Cuenta suspendida por 10 años',
    subtitle: (name) =>
      `Hola ${name}, el acceso a tu cuenta de Nabd ha sido restringido por incumplir las normas de la comunidad.`,
    reasonLabel: 'Motivo',
    expiryLabel: 'Fecha y hora de finalización',
    permanentValue: 'Permanente - 10 años',
    expiresRefPrefix: 'Finaliza el',
    strikesLabel: 'Infracciones',
    frozenNotice:
      'Las ganancias vinculadas al contenido infractor están congeladas para revisión.',
    redLineBadge: 'Línea roja: Insulto al islam',
    supportNote:
      'Si consideras que esta suspensión es un error, contacta con soporte para revisarla.',
    signOutBtn: 'Cerrar sesión',
    contactSupport: 'Contactar soporte',
    viewPolicies: 'Políticas y Seguridad',
    adminDemo: 'Panel Admin (Demo)',
    mailSubject: 'Solicitud de revisión de suspensión — Nabd',
    mailBody: (name, reason) =>
      `Hola soporte de Nabd,\nSolicito la revisión de la suspensión de mi cuenta.\nNombre: ${name}\nMotivo mostrado: ${reason}\n`,
    dialogLabel: 'Cuenta suspendida',
    durationTemp: (days) => `${days} días`,
  },
};

export interface BanScreenProps {
  ban: ActiveBan;
  userName: string;
  strikeCount: number;
  isIslamicInsultBan?: boolean;
  supportEmail?: string;
  onSignOut?: () => void;
  onViewPolicies: () => void;
  onOpenSupport?: () => void;
  onOpenAdminDemo?: () => void;
}

export function BanScreen({
  ban,
  userName,
  strikeCount,
  isIslamicInsultBan = false,
  supportEmail = DEFAULT_SUPPORT_EMAIL,
  onSignOut,
  onViewPolicies,
  onOpenSupport,
  onOpenAdminDemo,
}: BanScreenProps) {
  const { locale, meta } = useLanguage();
  const copy = BAN_COPY[locale] ?? BAN_COPY.ar;
  const isTenYears = ban.durationDays >= 3650 || isIslamicInsultBan;

  const formattedExpiry = formatBanDate(ban.expiresAtIso, meta.intlLocale);
  const supportHref = `mailto:${supportEmail}?subject=${encodeURIComponent(
    copy.mailSubject
  )}&body=${encodeURIComponent(copy.mailBody(userName, ban.reason))}`;

  const Icon = isTenYears ? ShieldBan : ShieldAlert;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={copy.dialogLabel}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0B0C10] p-4 overflow-y-auto"
    >
      {/* Subtle ambient glow matching Nabd brand palette */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 opacity-40 ${
          isTenYears
            ? 'bg-[radial-gradient(ellipse_at_top,rgba(255,45,85,0.22),transparent_60%)]'
            : 'bg-[radial-gradient(ellipse_at_top,rgba(245,158,11,0.18),transparent_60%)]'
        }`}
      />

      <main className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-[#14161D] p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Nabd Brand Mark */}
        <div className="flex items-center justify-center gap-2.5">
          <img
            src="/assets/aistudio/logo_46006908.webp"
            alt="نبض | Nabd"
            className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-lg ring-1 ring-white/15"
          />
          <span className="text-sm font-bold tracking-wide text-white">
            نبض <span className="text-slate-500">|</span> Nabd
          </span>
        </div>

        {/* Status Icon & Headline */}
        <div className="space-y-2.5 text-center">
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border ${
              isTenYears
                ? 'border-rose-500/40 bg-rose-500/15 text-rose-400'
                : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
            }`}
          >
            <Icon className="h-8 w-8" strokeWidth={1.9} />
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-white leading-snug">
            {isTenYears ? copy.permTitle : copy.tempTitle}
          </h1>

          <p className="mx-auto max-w-sm text-sm leading-relaxed text-slate-400">
            {copy.subtitle(userName)}
          </p>

          {isIslamicInsultBan && (
            <div className="pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-200">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                <span>{copy.redLineBadge}</span>
              </span>
            </div>
          )}
        </div>

        {/* Structured Ban Summary */}
        <dl className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#0B0C10] text-sm">
          <div className="flex flex-col gap-1 p-4 text-start sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <dt className="text-xs font-medium text-slate-400 shrink-0">
              {copy.reasonLabel}
            </dt>
            <dd
              className={`text-sm font-bold sm:text-end ${
                isTenYears ? 'text-rose-300' : 'text-amber-200'
              }`}
            >
              {ban.reason}
            </dd>
          </div>

          <div className="flex flex-col gap-1 p-4 text-start sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-400 shrink-0">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              <span>{copy.expiryLabel}</span>
            </dt>
            <dd className="sm:text-end">
              {isTenYears ? (
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-rose-400">
                    {copy.permanentValue}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    {copy.expiresRefPrefix} {formattedExpiry}
                  </p>
                </div>
              ) : (
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-amber-300 tabular-nums">
                    {formattedExpiry}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {copy.durationTemp(ban.durationDays)}
                  </p>
                </div>
              )}
            </dd>
          </div>

          <div className="flex items-center justify-between gap-4 p-4 text-start">
            <dt className="text-xs font-medium text-slate-400">
              {copy.strikesLabel}
            </dt>
            <dd className="text-sm font-bold text-white tabular-nums">
              <bdi dir="ltr">{strikeCount} / 3</bdi>
            </dd>
          </div>
        </dl>

        {ban.freezeBalance && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-200 text-start">
            {copy.frozenNotice}
          </div>
        )}

        {/* Primary Actions: Sign Out & Contact Support */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#FF2D55] px-4 text-sm font-bold text-white hover:bg-[#e6264b] active:scale-[0.99] transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>{copy.signOutBtn}</span>
          </button>

          {onOpenSupport ? (
            <button
              type="button"
              onClick={onOpenSupport}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              <Mail className="h-4 w-4 text-slate-300" />
              <span>{copy.contactSupport}</span>
            </button>
          ) : (
            <a
              href={supportHref}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              <Mail className="h-4 w-4 text-slate-300" />
              <span>{copy.contactSupport}</span>
            </a>
          )}
        </div>

        <p className="text-center text-xs leading-relaxed text-slate-400">
          {copy.supportNote}
        </p>

        {/* Secondary Footer Links */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-xs">
          <button
            type="button"
            onClick={onViewPolicies}
            className="inline-flex items-center gap-1.5 font-medium text-slate-300 hover:text-white transition-colors"
          >
            <Scale className="h-3.5 w-3.5" />
            <span>{copy.viewPolicies}</span>
          </button>

          {onOpenAdminDemo && (
            <button
              type="button"
              onClick={onOpenAdminDemo}
              className="inline-flex items-center gap-1.5 font-medium text-amber-300 hover:text-amber-200 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{copy.adminDemo}</span>
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
