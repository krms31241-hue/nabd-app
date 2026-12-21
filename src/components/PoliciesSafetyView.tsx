import { useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Bell,
  Camera,
  CheckCircle2,
  ClipboardCopy,
  Coins,
  FileText,
  FolderOpen,
  Headphones,
  KeyRound,
  Lock,
  LogOut,
  MailCheck,
  Mic,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  VolumeX,
} from 'lucide-react';
import { CREATOR_AGREEMENT_CONTENT } from '../i18n/creatorAgreementContent';
import { useLanguage } from '../i18n/LanguageContext';
import { POLICIES_CONTENT } from '../i18n/policiesContent';
import type { DmPermission, PrivacyControlsState } from '../types/platform';
import type { SafetyReport } from '../types/safety';
import type { Creator } from '../types/social';
import { getViolationMeta } from '../utils/safetyEngine';

export type PoliciesTab = 'terms' | 'privacy' | 'economy' | 'account';

interface PoliciesSafetyViewProps {
  creators: Creator[];
  blockedUserIds: string[];
  mutedUserIds?: string[];
  reports: SafetyReport[];
  acceptedTermsAtIso?: string;
  initialTab?: PoliciesTab;
  onAcceptTerms: () => void;
  onUnblockUser: (userId: string) => void;
  onUnmuteUser?: (userId: string) => void;
  onDeleteAccount: () => void;
  privacyControls?: PrivacyControlsState;
  onUpdatePrivacyControls?: (patch: Partial<PrivacyControlsState>) => void;
  userEmail?: string | null;
  emailVerified?: boolean;
  onSendEmailVerification?: () => Promise<string>;
  onSendPasswordReset?: () => Promise<string>;
  onSignOutAllDevices?: () => Promise<string>;
  pushEnabled?: boolean;
  onTogglePush?: () => Promise<void>;
  onOpenSupport?: () => void;
}

const PERMISSION_ICONS = [Camera, Mic, FolderOpen, Bell, ClipboardCopy];

export function PoliciesSafetyView({
  creators,
  blockedUserIds,
  mutedUserIds = [],
  reports,
  acceptedTermsAtIso,
  initialTab = 'terms',
  onAcceptTerms,
  onUnblockUser,
  onUnmuteUser,
  onDeleteAccount,
  privacyControls,
  onUpdatePrivacyControls,
  userEmail,
  emailVerified = false,
  onSendEmailVerification,
  onSendPasswordReset,
  onSignOutAllDevices,
  pushEnabled = false,
  onTogglePush,
  onOpenSupport,
}: PoliciesSafetyViewProps) {
  const { t, meta, locale } = useLanguage();
  const copy = POLICIES_CONTENT[locale];
  const agreement = CREATOR_AGREEMENT_CONTENT[locale];
  const [activeTab, setActiveTab] = useState<PoliciesTab>(initialTab);
  const [confirmDeleteStep, setConfirmDeleteStep] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [securityFeedback, setSecurityFeedback] = useState<string | null>(null);

  const blockedCreators = blockedUserIds.map((id) => ({
    id,
    creator: creators.find((c) => c.id === id),
  }));
  const mutedCreators = mutedUserIds.map((id) => ({
    id,
    creator: creators.find((c) => c.id === id),
  }));

  const tabs: Array<{ id: PoliciesTab; label: string; icon: typeof FileText }> = [
    { id: 'terms', label: copy.tabTerms, icon: Scale },
    { id: 'privacy', label: copy.tabPrivacy, icon: Lock },
    { id: 'economy', label: copy.tabEconomy, icon: Coins },
    { id: 'account', label: copy.tabAccount, icon: Trash2 },
  ];

  const canConfirmDelete =
    deleteConfirmText.trim() === 'حذف' ||
    deleteConfirmText.trim().toUpperCase() === 'DELETE';

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 pb-24 lg:pb-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-[#FF2D55]" />
              <span>{t('navPolicies')}</span>
            </h1>
            <span className="rounded-md bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
              {copy.lastUpdated}
            </span>
          </div>
          <p className="text-sm text-slate-400">{copy.intro}</p>
        </div>

        {acceptedTermsAtIso ? (
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span>{copy.acceptedBadge}</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={onAcceptTerms}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#FF2D55] px-4 text-xs font-semibold text-white hover:bg-[#e6264b] transition-colors whitespace-nowrap"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{copy.acceptBtn}</span>
          </button>
        )}
      </header>

      {/* Tabs */}
      <nav
        role="tablist"
        aria-label={t('navPolicies')}
        className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/10 bg-[#14161D] p-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#FF2D55] text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* TERMS & COMMUNITY GUIDELINES */}
      {activeTab === 'terms' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">{copy.eligibilityTitle}</h2>
            <ul className="space-y-2 text-sm leading-relaxed text-slate-300 list-disc ps-5">
              {copy.eligibilityBullets.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">{copy.prohibitedTitle}</h2>
            <p className="text-xs text-slate-400">{copy.prohibitedIntro}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {copy.prohibitedItems.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-white/10 bg-[#0B0C10] p-3.5 space-y-1"
                >
                  <h3 className="text-sm font-bold text-rose-300">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-slate-400">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">{copy.expressionTitle}</h2>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm leading-relaxed text-emerald-100">
              {copy.expressionAllowed}
            </div>
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm leading-relaxed text-rose-100 flex items-start gap-2.5">
              <ShieldAlert className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
              <div>
                <strong className="text-white">{copy.redLineLabel}</strong> {copy.redLineBody}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
            <h2 className="text-base font-bold text-white">{copy.penaltiesTitle}</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-start text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="py-2.5 pe-3 text-start font-semibold">{copy.colViolation}</th>
                    <th className="py-2.5 px-3 text-start font-semibold">{copy.colStrike1}</th>
                    <th className="py-2.5 px-3 text-start font-semibold">{copy.colStrike2}</th>
                    <th className="py-2.5 ps-3 text-start font-semibold">{copy.colStrike3}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-slate-200">
                  <tr>
                    <td className="py-3 pe-3 font-semibold">{copy.rowStandard}</td>
                    <td className="py-3 px-3 text-amber-300 font-semibold">{copy.ban7Days}</td>
                    <td className="py-3 px-3 text-amber-300 font-semibold">{copy.ban7Days}</td>
                    <td className="py-3 ps-3 text-rose-400 font-bold">{copy.ban10Years}</td>
                  </tr>
                  <tr>
                    <td className="py-3 pe-3 font-semibold text-rose-300">{copy.rowIslam}</td>
                    <td className="py-3 px-3 text-rose-400 font-bold">{copy.banInstant10Years}</td>
                    <td className="py-3 px-3 text-slate-500">—</td>
                    <td className="py-3 ps-3 text-slate-500">—</td>
                  </tr>
                  <tr>
                    <td className="py-3 pe-3 font-semibold text-emerald-300">{copy.rowOpinion}</td>
                    <td className="py-3 px-3 text-emerald-300 font-bold" colSpan={3}>
                      {copy.allowedNoViolation}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-slate-400 list-disc ps-5">
              {copy.penaltyFootnotes.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* PRIVACY & PERMISSIONS */}
      {activeTab === 'privacy' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">{copy.dataCollectedTitle}</h2>
            <ul className="space-y-2 text-sm leading-relaxed text-slate-300 list-disc ps-5">
              {copy.dataCollectedItems.map((item) => (
                <li key={item.strong}>
                  <strong className="text-white">{item.strong}</strong> {item.body}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">{copy.permissionsTitle}</h2>
              <p className="text-xs text-slate-400">{copy.permissionsIntro}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {copy.permissions.map((perm, idx) => {
                const Icon = PERMISSION_ICONS[idx] ?? Camera;
                return (
                  <div
                    key={perm.title}
                    className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#0B0C10] p-3.5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FF2D55]/15 text-[#FF2D55]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-white">{perm.title}</h3>
                      <p className="text-xs leading-relaxed text-slate-400">{perm.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-2">
            <h2 className="text-base font-bold text-white">{copy.rightsTitle}</h2>
            <p className="text-sm leading-relaxed text-slate-300">{copy.rightsBody}</p>
          </section>
        </div>
      )}

      {/* ECONOMY 70/30 NET + FULL CREATOR AGREEMENT */}
      {activeTab === 'economy' && (
        <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-white">{copy.economyTitle}</h2>
            <span className="rounded-md bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              {agreement.badgeLabel}
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-1.5">
              <h3 className="text-sm font-bold text-emerald-300">{copy.splitTitle}</h3>
              <p className="text-xs leading-relaxed text-slate-200">{copy.splitBody}</p>
            </div>
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1.5">
              <h3 className="text-sm font-bold text-amber-300">{copy.manualTopupTitle}</h3>
              <p className="text-xs leading-relaxed text-slate-200">{copy.manualTopupBody}</p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-4 space-y-2">
            <h3 className="text-sm font-bold text-white">{copy.payoutTitle}</h3>
            <ul className="space-y-2 text-xs leading-relaxed text-slate-300 list-disc ps-5">
              {copy.payoutBullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>

          {/* Full Legal Creator Agreement Clauses */}
          <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-4 space-y-3">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white">{agreement.modalTitle}</h3>
              <p className="text-xs text-slate-400">{agreement.modalSubtitle}</p>
            </div>
            <div className="space-y-2.5">
              {agreement.clauses.map((clause) => (
                <div
                  key={clause.title}
                  className="rounded-lg border border-white/5 bg-[#14161D] p-3 space-y-1"
                >
                  <h4 className="text-xs font-bold text-white">{clause.title}</h4>
                  <p className="text-xs leading-relaxed text-slate-300">{clause.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-4 space-y-1.5">
            <h3 className="text-sm font-bold text-white">{copy.promoteTitle}</h3>
            <p className="text-xs leading-relaxed text-slate-300">{copy.promoteBody}</p>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-1.5">
            <h3 className="text-sm font-bold text-emerald-300">{agreement.initiativeNoteTitle}</h3>
            <p className="text-xs leading-relaxed text-slate-200">{agreement.initiativeNoteBody}</p>
          </div>
        </section>
      )}

      {/* BLOCKED USERS, PRIVACY, SECURITY, SUPPORT & DELETE ACCOUNT */}
      {activeTab === 'account' && (
        <div className="space-y-5">
          {privacyControls && onUpdatePrivacyControls && (
            <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-sky-400" />
                  <h2 className="text-sm font-bold text-white">إعدادات الخصوصية والتنبيهات</h2>
                </div>
                {onOpenSupport && (
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    <Headphones className="h-3.5 w-3.5 text-[#FF2D55]" />
                    <span>{t('navSupport')}</span>
                  </button>
                )}
              </div>

              <div className="grid gap-3 md:grid-cols-2 text-xs">
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0C10] p-3.5">
                  <div className="space-y-0.5">
                    <p className="font-bold text-white">حساب خاص (Private Account)</p>
                    <p className="text-slate-400">حصر الوصول والرسائل على المتابعين فقط.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={privacyControls.isPrivateAccount}
                    onChange={(e) =>
                      onUpdatePrivacyControls({ isPrivateAccount: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#FF2D55]"
                  />
                </label>

                <div className="rounded-xl border border-white/10 bg-[#0B0C10] p-3.5 space-y-1.5">
                  <label htmlFor="settings-dm-perm" className="block font-bold text-white">
                    من يمكنه مراسلتك؟
                  </label>
                  <select
                    id="settings-dm-perm"
                    value={privacyControls.dmPermission}
                    onChange={(e) =>
                      onUpdatePrivacyControls({ dmPermission: e.target.value as DmPermission })
                    }
                    className="h-9 w-full rounded-lg border border-white/15 bg-[#14161D] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
                  >
                    <option value="everyone">الجميع</option>
                    <option value="followers">المتابعون فقط</option>
                    <option value="none">لا أحد</option>
                  </select>
                </div>
              </div>

              {onTogglePush && (
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0C10] p-3.5 text-xs">
                  <div className="space-y-0.5">
                    <p className="font-bold text-white flex items-center gap-1.5">
                      <Bell className="h-3.5 w-3.5 text-amber-400" />
                      <span>إشعارات المتصفح (Push Notifications)</span>
                    </p>
                    <p className="text-slate-400">
                      تنبيهات فورية عند المتابعة والتعليقات والرسائل وبدء البث المباشر.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={pushEnabled}
                    onChange={() => void onTogglePush()}
                    className="h-4 w-4 accent-[#FF2D55]"
                  />
                </label>
              )}
            </section>
          )}

          {/* Account Security Panel */}
          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-bold text-white">أمان الحساب</h2>
              </div>
              {userEmail && (
                <span className="text-xs text-slate-400">
                  <bdi dir="ltr">{userEmail}</bdi>{' '}
                  <span className={emailVerified ? 'text-emerald-400' : 'text-amber-300'}>
                    ({emailVerified ? 'موثّق' : 'غير موثّق'})
                  </span>
                </span>
              )}
            </div>

            {securityFeedback && (
              <div
                role="status"
                className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-3.5 py-2 text-xs text-sky-200"
              >
                {securityFeedback}
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={async () => {
                  const msg = onSendEmailVerification
                    ? await onSendEmailVerification()
                    : 'سجّل الدخول بالبريد لتوثيق الحساب.';
                  setSecurityFeedback(msg);
                }}
                className="flex h-10 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0B0C10] px-3 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                <MailCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>توثيق البريد الإلكتروني</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const msg = onSendPasswordReset
                    ? await onSendPasswordReset()
                    : 'تغيير كلمة المرور متاح لحسابات البريد المسجّلة.';
                  setSecurityFeedback(msg);
                }}
                className="flex h-10 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0B0C10] px-3 text-xs font-semibold text-slate-200 hover:bg-white/10"
              >
                <KeyRound className="h-3.5 w-3.5 text-amber-300" />
                <span>تغيير كلمة المرور</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const msg = onSignOutAllDevices
                    ? await onSignOutAllDevices()
                    : 'تم تسجيل الخروج من الجلسة الحالية.';
                  setSecurityFeedback(msg);
                }}
                className="flex h-10 items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>الخروج من جميع الأجهزة</span>
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Ban className="h-4 w-4 text-rose-400" />
              <h2 className="text-sm font-bold text-white">
                {copy.blockedTitle} ({blockedCreators.length})
              </h2>
            </div>

            {blockedCreators.length === 0 ? (
              <p className="text-xs text-slate-400">{copy.blockedEmpty}</p>
            ) : (
              <ul className="divide-y divide-white/10">
                {blockedCreators.map(({ id, creator }) => (
                  <li key={id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {creator?.name ?? id}
                      </p>
                      {creator && (
                        <p className="text-xs text-slate-400">
                          <bdi dir="ltr">@{creator.handle}</bdi>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onUnblockUser(id)}
                      className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                    >
                      {copy.unblockBtn}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <VolumeX className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white">
                {copy.mutedTitle} ({mutedCreators.length})
              </h2>
            </div>

            {mutedCreators.length === 0 ? (
              <p className="text-xs text-slate-400">{copy.mutedEmpty}</p>
            ) : (
              <ul className="divide-y divide-white/10">
                {mutedCreators.map(({ id, creator }) => (
                  <li key={id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {creator?.name ?? id}
                      </p>
                      {creator && (
                        <p className="text-xs text-slate-400">
                          <bdi dir="ltr">@{creator.handle}</bdi>
                        </p>
                      )}
                    </div>
                    {onUnmuteUser && (
                      <button
                        type="button"
                        onClick={() => onUnmuteUser(id)}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                      >
                        {copy.unmuteBtn}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-sky-400" />
              <h2 className="text-sm font-bold text-white">
                {copy.reportsTitle} ({reports.length})
              </h2>
            </div>
            {reports.length === 0 ? (
              <p className="text-xs text-slate-400">{copy.reportsEmpty}</p>
            ) : (
              <ul className="divide-y divide-white/10">
                {reports.slice(0, 6).map((rep) => (
                  <li key={rep.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate font-semibold text-white">
                        {rep.targetLabel} — {getViolationMeta(rep.category).label}
                      </p>
                      <p className="text-slate-400 tabular-nums">
                        {new Date(rep.createdAtIso).toLocaleString(meta.intlLocale, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 font-semibold ${
                        rep.status === 'action_taken'
                          ? 'bg-rose-500/15 text-rose-300'
                          : rep.status === 'dismissed'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {rep.status === 'action_taken'
                        ? copy.statusTaken
                        : rep.status === 'dismissed'
                          ? copy.statusDismissed
                          : copy.statusPending}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-rose-500/35 bg-rose-500/5 p-5 space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-rose-200">{t('deleteAccount')}</h2>
                <p className="text-xs leading-relaxed text-slate-300">{copy.deleteDesc}</p>
              </div>
            </div>

            {!confirmDeleteStep ? (
              <button
                type="button"
                onClick={() => setConfirmDeleteStep(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-500/45 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
                <span>{t('deleteAccount')}</span>
              </button>
            ) : (
              <div className="space-y-3 rounded-xl border border-rose-500/40 bg-[#0B0C10] p-4">
                <label className="block text-xs font-semibold text-rose-200">
                  {copy.deleteConfirmPrompt}
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE / حذف"
                  className="h-10 w-full rounded-xl border border-white/15 bg-[#14161D] px-3 text-sm text-white focus:border-rose-500 focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={!canConfirmDelete}
                    onClick={onDeleteAccount}
                    className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {copy.deleteConfirmBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteStep(false);
                      setDeleteConfirmText('');
                    }}
                    className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5"
                  >
                    {copy.cancelBtn}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
