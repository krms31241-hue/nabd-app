import { useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Flag,
  Gavel,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  SafetyReport,
  UserModerationRecord,
  ViolationCategory,
} from '../types/safety';
import type { Creator, UserProfile } from '../types/social';
import {
  VIOLATION_CATALOG,
  computePenaltyOutcome,
  formatBanDate,
  getViolationMeta,
  isUserCurrentlyBanned,
} from '../utils/safetyEngine';

const TARGET_TYPE_LABELS: Record<SafetyReport['targetType'], string> = {
  post: 'مقطع فيديو',
  comment: 'تعليق',
  message: 'رسالة خاصة',
  live: 'بث مباشر LIVE',
  user: 'حساب مستخدم',
};

interface AdminModerationTabProps {
  currentUser: UserProfile;
  creators: Creator[];
  reports: SafetyReport[];
  moderationRecords: Record<string, UserModerationRecord>;
  mode?: 'full' | 'reports' | 'accounts';
  onApplyPenalty: (
    user: { userId: string; userName: string; handle: string },
    category: ViolationCategory,
    note?: string,
    linkedReportId?: string
  ) => void;
  onDismissReport: (reportId: string, note?: string) => void;
  onLiftBan: (userId: string) => void;
}

export function AdminModerationTab({
  currentUser,
  creators,
  reports,
  moderationRecords,
  mode = 'full',
  onApplyPenalty,
  onDismissReport,
  onLiftBan,
}: AdminModerationTabProps) {
  const showReports = mode === 'full' || mode === 'reports';
  const showAccounts = mode === 'full' || mode === 'accounts';
  const { meta } = useLanguage();
  const [selectedCategories, setSelectedCategories] = useState<
    Record<string, ViolationCategory>
  >({});

  const accounts = [
    {
      userId: currentUser.id,
      userName: `${currentUser.name} (الحساب الحالي)`,
      handle: currentUser.handle,
      isCurrentUser: true,
    },
    ...creators.map((c) => ({
      userId: c.id,
      userName: c.name,
      handle: c.handle,
      isCurrentUser: false,
    })),
  ];

  const getSelectedCat = (userId: string): ViolationCategory =>
    selectedCategories[userId] ?? 'profanity_abuse';

  const pendingReports = reports.filter((r) => r.status === 'pending');

  return (
    <div className="space-y-6">
      {/* Policy summary */}
      <section className="rounded-2xl border border-white/10 bg-[#14161D] p-4 grid gap-3 sm:grid-cols-3 text-xs">
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1">
          <p className="font-bold text-amber-300">المحتوى المحظور</p>
          <p className="text-slate-200">
            عري، ألفاظ نابية، أسلحة/مخدرات، احتيال: <strong>7 أيام ← 7 أيام ← 10 سنوات</strong>
          </p>
        </div>
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 space-y-1">
          <p className="font-bold text-rose-300 flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>خط أحمر: الإساءة للإسلام</span>
          </p>
          <p className="text-slate-200">
            <strong>حظر فوري لمدة 10 سنوات</strong> وتجميد الرصيد المرتبط بالمخالفة.
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-1">
          <p className="font-bold text-emerald-300 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>الآراء بأدب ودون سب</span>
          </p>
          <p className="text-slate-200">
            السياسة / الدين / القضية الفلسطينية: <strong>مسموح تماماً (لا توجد مخالفة)</strong>.
          </p>
        </div>
      </section>

      {/* Reports Queue */}
      {showReports && (
      <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-[#FF2D55]" />
            <h2 className="text-sm font-bold text-white">
              البلاغات الواردة ({pendingReports.length} قيد المراجعة / {reports.length} إجمالي)
            </h2>
          </div>
        </div>

        {reports.length === 0 ? (
          <p className="text-xs text-slate-400">لا توجد بلاغات حالياً.</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {reports.map((rep) => {
              const vMeta = getViolationMeta(rep.category);
              const targetRecord = moderationRecords[rep.targetUserId];
              const preview = computePenaltyOutcome(
                rep.category,
                targetRecord?.strikeCount ?? 0
              );
              const matchedAccount = accounts.find((a) => a.userId === rep.targetUserId);

              return (
                <li
                  key={rep.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-3.5 text-xs"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white">{rep.targetLabel}</span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          vMeta.severity === 'critical'
                            ? 'bg-rose-500/20 text-rose-300'
                            : vMeta.severity === 'allowed'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {vMeta.label}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          rep.status === 'action_taken'
                            ? 'bg-rose-500/15 text-rose-300'
                            : rep.status === 'dismissed'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {rep.status === 'action_taken'
                          ? 'تمت المعاقبة'
                          : rep.status === 'dismissed'
                            ? 'مسموح / مرفوض'
                            : 'قيد المراجعة'}
                      </span>
                    </div>
                    <p className="text-slate-400">
                      المستخدم: <strong className="text-slate-200">{rep.targetUserName}</strong> ·{' '}
                      النوع: <strong className="text-slate-200">{TARGET_TYPE_LABELS[rep.targetType] ?? rep.targetType}</strong> ·{' '}
                      {new Date(rep.createdAtIso).toLocaleString(meta.intlLocale, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                    {rep.note && <p className="text-slate-300 leading-relaxed">{rep.note}</p>}
                    {rep.status === 'pending' && (
                      <p className="text-[11px] text-amber-200/90">
                        العقوبة المتوقعة: <strong>{preview.label}</strong>
                      </p>
                    )}
                    {rep.resolutionNote && (
                      <p className="text-[11px] text-emerald-300">{rep.resolutionNote}</p>
                    )}
                  </div>

                  {rep.status === 'pending' && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onApplyPenalty(
                            {
                              userId: rep.targetUserId,
                              userName: rep.targetUserName,
                              handle: matchedAccount?.handle ?? rep.targetUserId,
                            },
                            rep.category,
                            `من البلاغ ${rep.id}`,
                            rep.id
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-500"
                      >
                        <Gavel className="h-3.5 w-3.5" />
                        <span>{preview.allowed ? 'تسجيل كمسموح' : 'تطبيق العقوبة'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onDismissReport(rep.id, 'تم إغلاق البلاغ — لا توجد مخالفة')
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 font-semibold text-slate-300 hover:bg-white/10"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>رفض البلاغ</span>
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      )}

      {/* Account Penalties & Ban System */}
      {showAccounts && (
      <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Ban className="h-4 w-4 text-rose-400" />
          <h2 className="text-sm font-bold text-white">
            نظام العقوبات وحظر الحسابات (7 أيام ← 7 أيام ← 10 سنوات)
          </h2>
        </div>

        <ul className="divide-y divide-white/10">
          {accounts.map((acc) => {
            const record = moderationRecords[acc.userId];
            const strikes = record?.violationCount ?? record?.strikeCount ?? 0;
            const banUntil = record?.banUntil ?? record?.activeBan?.expiresAtIso ?? null;
            const banReason = record?.banReason ?? record?.activeBan?.reason ?? null;
            const isIslamicBan = Boolean(record?.isIslamicInsultBan);
            const banned = isUserCurrentlyBanned(record);
            const selectedCat = getSelectedCat(acc.userId);
            const preview = computePenaltyOutcome(selectedCat, strikes);

            return (
              <li key={acc.userId} className="space-y-3 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{acc.userName}</span>
                      <span className="text-xs text-slate-400" dir="ltr">
                        @{acc.handle}
                      </span>
                      <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200 tabular-nums">
                        <bdi dir="ltr">violationCount: {strikes} / 3</bdi>
                      </span>
                      {banned && banUntil && (
                        <span className="rounded-md bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                          محظور حتى {formatBanDate(banUntil, meta.intlLocale)}
                        </span>
                      )}
                      {banned && isIslamicBan && (
                        <span className="rounded-md bg-rose-600/30 border border-rose-500/50 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                          <bdi dir="ltr">isIslamicInsultBan</bdi> · حظر فوري 10 سنوات
                        </span>
                      )}
                      {banned && record?.activeBan?.freezeBalance && (
                        <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                          رصيد مجمّد
                        </span>
                      )}
                    </div>
                    {banned && banReason && (
                      <p className="text-[11px] text-rose-300/90">
                        <bdi dir="ltr">banReason</bdi>: <strong>{banReason}</strong>
                      </p>
                    )}
                  </div>

                  {banned && (
                    <button
                      type="button"
                      onClick={() => onLiftBan(acc.userId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>رفع الحظر</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedCat}
                    onChange={(e) =>
                      setSelectedCategories((prev) => ({
                        ...prev,
                        [acc.userId]: e.target.value as ViolationCategory,
                      }))
                    }
                    aria-label={`اختر نوع المخالفة لـ ${acc.userName}`}
                    className="h-9 flex-1 min-w-[220px] rounded-xl border border-white/10 bg-[#0B0C10] px-3 text-xs text-white focus:border-[#FF2D55] focus:outline-none"
                  >
                    {VIOLATION_CATALOG.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label} ({item.shortRule})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      onApplyPenalty(
                        {
                          userId: acc.userId,
                          userName: acc.userName,
                          handle: acc.handle,
                        },
                        selectedCat,
                        'قرار إداري مباشر من لوحة الإدارة'
                      )
                    }
                    className={`h-9 rounded-xl px-4 text-xs font-bold text-white transition-colors whitespace-nowrap ${
                      preview.allowed
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : 'bg-rose-600 hover:bg-rose-500'
                    }`}
                  >
                    {preview.allowed ? 'مسموح (لا مخالفة)' : `تطبيق: ${preview.durationDays >= 3650 ? '10 سنوات' : '7 أيام'}`}
                  </button>
                </div>

                <p className="text-[11px] text-slate-400">
                  النتيجة التلقائية عند التطبيق:{' '}
                  <strong className={preview.allowed ? 'text-emerald-300' : 'text-amber-200'}>
                    {preview.label}
                  </strong>
                </p>

                {record && record.history.length > 0 && (
                  <div className="rounded-xl border border-white/5 bg-[#0B0C10] p-2.5 text-[11px] text-slate-400 space-y-1">
                    {record.history.slice(0, 3).map((h) => (
                      <div key={h.id} className="flex flex-wrap items-center justify-between gap-2">
                        <span>{h.actionLabel}</span>
                        <span className="tabular-nums">
                          {new Date(h.createdAtIso).toLocaleString(meta.intlLocale, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      )}
    </div>
  );
}
