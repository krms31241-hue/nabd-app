import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Headphones,
  Mail,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { LocaleId } from '../i18n/translations';
import type { SupportCategory, SupportTicket, SupportTicketStatus } from '../types/platform';

const DEFAULT_SUPPORT_EMAIL = 'krms31241@gmail.com';

interface SupportCopy {
  title: string;
  subtitle: string;
  newTicketTitle: string;
  categoryLabel: string;
  subjectLabel: string;
  subjectPlaceholder: string;
  orderRefLabel: string;
  orderRefPlaceholder: string;
  messageLabel: string;
  messagePlaceholder: string;
  submitBtn: string;
  createdTitle: string;
  createdHint: string;
  historyTitle: string;
  historyEmpty: string;
  adminReplyLabel: string;
  mailFallback: string;
  categories: Record<SupportCategory, string>;
  statuses: Record<SupportTicketStatus, string>;
  errors: Record<string, string>;
}

const SUPPORT_COPY: Record<LocaleId, SupportCopy> = {
  ar: {
    title: 'تواصل مع الدعم / إبلاغ عن مشكلة',
    subtitle: 'أرسل تذكرة دعم مباشرة وستحصل على رقم مرجعي فوري لمتابعة حالة طلبك.',
    newTicketTitle: 'فتح تذكرة دعم جديدة',
    categoryLabel: 'تصنيف المشكلة',
    subjectLabel: 'عنوان مختصر',
    subjectPlaceholder: 'مثال: تأخر مراجعة شحن اتصالات كاش',
    orderRefLabel: 'رقم العملية أو المرجع (اختياري)',
    orderRefPlaceholder: 'مثال: EC-123456 أو NBD-...',
    messageLabel: 'تفاصيل المشكلة',
    messagePlaceholder: 'اشرح المشكلة بوضوح مع أي تفاصيل تساعد فريق الدعم على الحل السريع...',
    submitBtn: 'إرسال التذكرة',
    createdTitle: 'تم إرسال التذكرة بنجاح',
    createdHint: 'احتفظ بالرقم المرجعي التالي لمتابعة الرد من فريق الدعم:',
    historyTitle: 'تذاكر الدعم السابقة',
    historyEmpty: 'لم تقم بإرسال أي تذاكر دعم بعد.',
    adminReplyLabel: 'رد الإدارة:',
    mailFallback: 'أو راسلنا عبر البريد الإلكتروني',
    categories: {
      etisalat_cash: 'شحن اتصالات كاش',
      payout: 'طلب سحب الأرباح',
      ban_appeal: 'مراجعة إيقاف الحساب',
      technical: 'مشكلة تقنية',
      other: 'استفسار آخر',
    },
    statuses: {
      open: 'مفتوحة',
      in_review: 'قيد المراجعة',
      resolved: 'تم الحل',
    },
    errors: {
      SUBJECT_TOO_SHORT: 'أدخل عنواناً لا يقل عن 4 أحرف.',
      SUBJECT_TOO_LONG: 'العنوان يجب ألا يتجاوز 120 حرفاً.',
      MESSAGE_TOO_SHORT: 'اشرح المشكلة بعشر أحرف على الأقل.',
      MESSAGE_TOO_LONG: 'تفاصيل الرسالة يجب ألا تتجاوز 1200 حرف.',
    },
  },
  en: {
    title: 'Contact Support / Report an Issue',
    subtitle: 'Submit a support ticket and receive an instant reference code to track your request.',
    newTicketTitle: 'Open a New Ticket',
    categoryLabel: 'Category',
    subjectLabel: 'Short Subject',
    subjectPlaceholder: 'e.g. Etisalat Cash top-up review delay',
    orderRefLabel: 'Order / Receipt Reference (optional)',
    orderRefPlaceholder: 'e.g. EC-123456 or NBD-...',
    messageLabel: 'Issue Details',
    messagePlaceholder: 'Describe the issue clearly so our team can resolve it quickly...',
    submitBtn: 'Submit Ticket',
    createdTitle: 'Ticket Submitted Successfully',
    createdHint: 'Save this reference code to track your request:',
    historyTitle: 'Your Support Tickets',
    historyEmpty: 'You have not submitted any support tickets yet.',
    adminReplyLabel: 'Admin Reply:',
    mailFallback: 'Or email us directly',
    categories: {
      etisalat_cash: 'Etisalat Cash Top-up',
      payout: 'Payout Request',
      ban_appeal: 'Ban Appeal',
      technical: 'Technical Issue',
      other: 'Other',
    },
    statuses: {
      open: 'Open',
      in_review: 'In Review',
      resolved: 'Resolved',
    },
    errors: {
      SUBJECT_TOO_SHORT: 'Please enter a subject of at least 4 characters.',
      SUBJECT_TOO_LONG: 'Subject must be 120 characters or less.',
      MESSAGE_TOO_SHORT: 'Please describe the issue in at least 10 characters.',
      MESSAGE_TOO_LONG: 'Message must be 1200 characters or less.',
    },
  },
  fr: {
    title: 'Contacter le support / Signaler un problème',
    subtitle: 'Envoyez un ticket et recevez immédiatement un code de référence pour suivre votre demande.',
    newTicketTitle: 'Nouveau ticket',
    categoryLabel: 'Catégorie',
    subjectLabel: 'Objet',
    subjectPlaceholder: 'ex. Délai de validation Etisalat Cash',
    orderRefLabel: 'Référence commande / reçu (optionnel)',
    orderRefPlaceholder: 'ex. EC-123456 ou NBD-...',
    messageLabel: 'Détails',
    messagePlaceholder: 'Expliquez le problème clairement...',
    submitBtn: 'Envoyer le ticket',
    createdTitle: 'Ticket envoyé',
    createdHint: 'Conservez ce code de référence :',
    historyTitle: 'Vos tickets',
    historyEmpty: 'Aucun ticket envoyé pour le moment.',
    adminReplyLabel: 'Réponse admin :',
    mailFallback: 'Ou écrivez-nous par e-mail',
    categories: {
      etisalat_cash: 'Recharge Etisalat Cash',
      payout: 'Retrait des gains',
      ban_appeal: 'Contestation de suspension',
      technical: 'Problème technique',
      other: 'Autre',
    },
    statuses: {
      open: 'Ouvert',
      in_review: 'En cours',
      resolved: 'Résolu',
    },
    errors: {
      SUBJECT_TOO_SHORT: 'L’objet doit comporter au moins 4 caractères.',
      SUBJECT_TOO_LONG: 'L’objet ne doit pas dépasser 120 caractères.',
      MESSAGE_TOO_SHORT: 'Veuillez décrire le problème (min. 10 caractères).',
      MESSAGE_TOO_LONG: 'Le message ne doit pas dépasser 1200 caractères.',
    },
  },
  es: {
    title: 'Contactar soporte / Reportar problema',
    subtitle: 'Envía un ticket y obtén un código de referencia inmediato para seguir tu solicitud.',
    newTicketTitle: 'Nuevo ticket de soporte',
    categoryLabel: 'Categoría',
    subjectLabel: 'Asunto',
    subjectPlaceholder: 'ej. Demora en recarga Etisalat Cash',
    orderRefLabel: 'Referencia de pedido / recibo (opcional)',
    orderRefPlaceholder: 'ej. EC-123456 o NBD-...',
    messageLabel: 'Detalles del problema',
    messagePlaceholder: 'Describe el problema con claridad...',
    submitBtn: 'Enviar ticket',
    createdTitle: 'Ticket enviado correctamente',
    createdHint: 'Guarda este código de referencia:',
    historyTitle: 'Tus tickets',
    historyEmpty: 'Aún no has enviado tickets de soporte.',
    adminReplyLabel: 'Respuesta del admin:',
    mailFallback: 'O escríbenos por correo',
    categories: {
      etisalat_cash: 'Recarga Etisalat Cash',
      payout: 'Solicitud de retiro',
      ban_appeal: 'Apelación de bloqueo',
      technical: 'Problema técnico',
      other: 'Otro',
    },
    statuses: {
      open: 'Abierto',
      in_review: 'En revisión',
      resolved: 'Resuelto',
    },
    errors: {
      SUBJECT_TOO_SHORT: 'El asunto debe tener al menos 4 caracteres.',
      SUBJECT_TOO_LONG: 'El asunto no puede superar 120 caracteres.',
      MESSAGE_TOO_SHORT: 'Describe el problema en al menos 10 caracteres.',
      MESSAGE_TOO_LONG: 'El mensaje no puede superar 1200 caracteres.',
    },
  },
};

const STATUS_STYLE: Record<SupportTicketStatus, string> = {
  open: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  in_review: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  resolved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
};

interface SupportCenterViewProps {
  tickets: SupportTicket[];
  initialCategory?: SupportCategory;
  isBanAppealContext?: boolean;
  onCreateTicket: (input: {
    category: SupportCategory;
    subject: string;
    message: string;
    orderRef?: string;
  }) => { ticket: SupportTicket | null; error?: string };
}

export function SupportCenterView({
  tickets,
  initialCategory = 'technical',
  isBanAppealContext = false,
  onCreateTicket,
}: SupportCenterViewProps) {
  const { locale, meta } = useLanguage();
  const copy = SUPPORT_COPY[locale] ?? SUPPORT_COPY.ar;

  const [category, setCategory] = useState<SupportCategory>(initialCategory);
  const [subject, setSubject] = useState('');
  const [orderRef, setOrderRef] = useState('');
  const [message, setMessage] = useState('');
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [lastCreatedRef, setLastCreatedRef] = useState<string | null>(null);

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onCreateTicket({ category, subject, message, orderRef });
    if (res.error || !res.ticket) {
      setErrorCode(res.error ?? 'MESSAGE_TOO_SHORT');
      return;
    }
    setLastCreatedRef(res.ticket.referenceCode);
    setSubject('');
    setOrderRef('');
    setMessage('');
    setErrorCode(null);
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 pb-24 lg:pb-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Headphones className="h-6 w-6 text-[#FF2D55]" />
            <span>{copy.title}</span>
          </h1>
          <p className="text-sm text-slate-400">{copy.subtitle}</p>
        </div>

        <a
          href={`mailto:${DEFAULT_SUPPORT_EMAIL}`}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#14161D] px-3.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors"
        >
          <Mail className="h-4 w-4 text-sky-400" />
          <span>{copy.mailFallback}</span>
        </a>
      </header>

      {isBanAppealContext && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{copy.categories.ban_appeal}</span>
        </div>
      )}

      {lastCreatedRef && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-100"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
            <div>
              <p className="font-bold text-white">{copy.createdTitle}</p>
              <p className="text-xs text-emerald-200">{copy.createdHint}</p>
            </div>
          </div>
          <code
            dir="ltr"
            data-testid="support-ref-code"
            className="rounded-lg border border-emerald-400/40 bg-[#0B0C10] px-3 py-1.5 font-mono text-xs font-bold text-emerald-300"
          >
            {lastCreatedRef}
          </code>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Submit Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-white">{copy.newTicketTitle}</h2>

          {errorCode && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300"
            >
              {copy.errors[errorCode] ?? errorCode}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="support-cat" className="block text-xs font-semibold text-slate-300">
                {copy.categoryLabel}
              </label>
              <select
                id="support-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportCategory)}
                className="h-10 w-full rounded-xl border border-white/15 bg-[#0B0C10] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
              >
                {(Object.keys(copy.categories) as SupportCategory[]).map((key) => (
                  <option key={key} value={key}>
                    {copy.categories[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="support-ref" className="block text-xs font-semibold text-slate-300">
                {copy.orderRefLabel}
              </label>
              <input
                id="support-ref"
                type="text"
                dir="ltr"
                value={orderRef}
                onChange={(e) => setOrderRef(e.target.value)}
                placeholder={copy.orderRefPlaceholder}
                className="h-10 w-full rounded-xl border border-white/15 bg-[#0B0C10] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="support-subject" className="block text-xs font-semibold text-slate-300">
              {copy.subjectLabel}
            </label>
            <input
              id="support-subject"
              type="text"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder={copy.subjectPlaceholder}
              className="h-10 w-full rounded-xl border border-white/15 bg-[#0B0C10] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="support-msg" className="block text-xs font-semibold text-slate-300">
              {copy.messageLabel}
            </label>
            <textarea
              id="support-msg"
              rows={4}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (errorCode) setErrorCode(null);
              }}
              placeholder={copy.messagePlaceholder}
              className="w-full rounded-xl border border-white/15 bg-[#0B0C10] p-3 text-xs text-white placeholder:text-slate-500 focus:border-[#FF2D55] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FF2D55] px-5 text-xs font-bold text-white hover:bg-[#e6264b] transition-colors"
          >
            <Send className="h-4 w-4" />
            <span>{copy.submitBtn}</span>
          </button>
        </form>

        {/* Ticket History */}
        <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
          <h2 className="text-base font-bold text-white">
            {copy.historyTitle} ({tickets.length})
          </h2>

          {tickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/15 bg-[#0B0C10] py-12 px-4 text-center text-xs text-slate-400">
              <Clock className="mb-2 h-6 w-6 text-slate-500" />
              <p>{copy.historyEmpty}</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {tickets.map((ticket) => (
                <li
                  key={ticket.id}
                  className="rounded-xl border border-white/10 bg-[#0B0C10] p-3.5 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <code dir="ltr" className="font-mono text-[11px] font-bold text-slate-200">
                      {ticket.referenceCode}
                    </code>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                        STATUS_STYLE[ticket.status]
                      }`}
                    >
                      {copy.statuses[ticket.status]}
                    </span>
                  </div>
                  <p className="font-bold text-white">{ticket.subject}</p>
                  <p className="text-slate-400 line-clamp-2">{ticket.message}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>{copy.categories[ticket.category]}</span>
                    <span className="tabular-nums">
                      {new Date(ticket.createdAtIso).toLocaleString(meta.intlLocale, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  {ticket.adminNote && (
                    <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-200">
                      <strong className="text-emerald-300">{copy.adminReplyLabel}</strong>{' '}
                      {ticket.adminNote}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
