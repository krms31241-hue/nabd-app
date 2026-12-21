import type {
  PenaltyOutcome,
  ReportTargetType,
  SafetyPersistedState,
  SafetyReport,
  UserModerationRecord,
  ViolationCategory,
  ViolationMeta,
} from '../types/safety.ts';

export const SAFETY_STORAGE_KEY = 'nabd_safety_v1';
export const DAY_MS = 86_400_000;
export const TEN_YEARS_DAYS = 3650;

export const VIOLATION_CATALOG: readonly ViolationMeta[] = [
  {
    id: 'nudity_sexual',
    label: 'عري أو إيحاءات جنسية',
    description: 'أي شكل من أشكال العري، الإغراءات الجنسية، أو المحتوى الإباحي الصريح أو المبطّن.',
    severity: 'standard',
    shortRule: '7 أيام ← 7 أيام ← 10 سنوات',
  },
  {
    id: 'profanity_abuse',
    label: 'ألفاظ نابية أو سب وقذف',
    description: 'السب، القذف، الشتائم، أو اللغة السوقية المسيئة.',
    severity: 'standard',
    shortRule: '7 أيام ← 7 أيام ← 10 سنوات',
  },
  {
    id: 'weapons_drugs',
    label: 'أسلحة أو مخدرات',
    description: 'استعراض أو ترويج أو بيع أو تعليم استخدام الأسلحة أو المخدرات أو الأنشطة غير القانونية.',
    severity: 'standard',
    shortRule: '7 أيام ← 7 أيام ← 10 سنوات',
  },
  {
    id: 'fraud_impersonation',
    label: 'تحريض أو احتيال أو انتحال شخصية',
    description: 'انتحال الشخصية، النصب المالي، الروابط المشبوهة، أو الترويج لمنصات غير آمنة.',
    severity: 'standard',
    shortRule: '7 أيام ← 7 أيام ← 10 سنوات',
  },
  {
    id: 'islam_insult',
    label: 'سب أو الإساءة للدين الإسلامي (خط أحمر)',
    description: 'الإساءة أو السب للدين الإسلامي أو المقدسات بأي شكل من الأشكال.',
    severity: 'critical',
    shortRule: 'حظر فوري 10 سنوات',
  },
  {
    id: 'respectful_opinion',
    label: 'رأي سياسي / ديني / القضية الفلسطينية (بأدب)',
    description: 'مناقشة الموضوعات السياسية أو الدينية أو القضية الفلسطينية بأدب ودون سب أو شتائم.',
    severity: 'allowed',
    shortRule: 'مسموح تماماً (لا مخالفة)',
  },
] as const;

export const INITIAL_SAFETY_STATE: SafetyPersistedState = {
  blockedUserIds: [],
  mutedUserIds: [],
  reports: [
    {
      id: 'rep_seed_1',
      targetType: 'comment',
      targetId: 'cmt_seed_review',
      targetLabel: 'تعليق تجريبي قيد المراجعة',
      targetUserId: 'creator_fahad',
      targetUserName: 'فهد المحرك',
      category: 'profanity_abuse',
      note: 'بلاغ تجريبي لاختبار نظام العقوبات (المرة الأولى = 7 أيام).',
      reporterId: 'system_demo',
      createdAtIso: new Date(Date.now() - 3600_000 * 3).toISOString(),
      status: 'pending',
    },
  ],
  moderationRecords: {},
  accountDeleted: false,
};

export function normalizeModerationRecord(
  raw: Partial<UserModerationRecord> & Pick<UserModerationRecord, 'userId' | 'userName' | 'handle'>
): UserModerationRecord {
  const count = Math.max(
    0,
    Math.floor(raw.violationCount ?? raw.strikeCount ?? 0)
  );
  const banUntil = raw.banUntil ?? raw.activeBan?.expiresAtIso ?? null;
  const banReason = raw.banReason ?? raw.activeBan?.reason ?? null;
  const isIslamicInsultBan =
    typeof raw.isIslamicInsultBan === 'boolean'
      ? raw.isIslamicInsultBan
      : raw.activeBan?.category === 'islam_insult';

  return {
    userId: raw.userId,
    userName: raw.userName,
    handle: raw.handle,
    strikeCount: count,
    violationCount: count,
    banUntil,
    banReason,
    isIslamicInsultBan,
    activeBan: raw.activeBan,
    history: Array.isArray(raw.history) ? raw.history : [],
  };
}

export function toggleMutedUser(mutedUserIds: string[], userId: string): string[] {
  return mutedUserIds.includes(userId)
    ? mutedUserIds.filter((id) => id !== userId)
    : [...mutedUserIds, userId];
}

export function getViolationMeta(category: ViolationCategory): ViolationMeta {
  return (
    VIOLATION_CATALOG.find((item) => item.id === category) ?? VIOLATION_CATALOG[0]
  );
}

export function computePenaltyOutcome(
  category: ViolationCategory,
  currentStrikeCount: number
): PenaltyOutcome {
  const safeStrikes = Math.max(0, Math.floor(currentStrikeCount));

  if (category === 'respectful_opinion') {
    return {
      allowed: true,
      penaltyApplied: false,
      durationDays: 0,
      label: 'مسموح تماماً (لا توجد مخالفة)',
      nextStrikeCount: safeStrikes,
      freezeBalance: false,
    };
  }

  if (category === 'islam_insult') {
    return {
      allowed: false,
      penaltyApplied: true,
      durationDays: TEN_YEARS_DAYS,
      label: 'حظر فوري لمدة 10 سنوات',
      nextStrikeCount: safeStrikes + 1,
      freezeBalance: true,
    };
  }

  const nextStrikeCount = safeStrikes + 1;
  if (nextStrikeCount <= 2) {
    return {
      allowed: false,
      penaltyApplied: true,
      durationDays: 7,
      label:
        nextStrikeCount === 1
          ? 'حظر لمدة أسبوع (7 أيام) — المخالفة الأولى'
          : 'حظر لمدة أسبوع (7 أيام) — المخالفة الثانية',
      nextStrikeCount,
      freezeBalance: false,
    };
  }

  return {
    allowed: false,
    penaltyApplied: true,
    durationDays: TEN_YEARS_DAYS,
    label: 'حظر لمدة 10 سنوات — المخالفة الثالثة',
    nextStrikeCount,
    freezeBalance: true,
  };
}

export function applyPenaltyToRecord(
  existing: UserModerationRecord | undefined,
  user: { userId: string; userName: string; handle: string },
  category: ViolationCategory,
  actorEmail: string,
  note?: string,
  nowMs = Date.now()
): { record: UserModerationRecord; outcome: PenaltyOutcome } {
  const base: UserModerationRecord = existing
    ? normalizeModerationRecord(existing)
    : {
        userId: user.userId,
        userName: user.userName,
        handle: user.handle,
        strikeCount: 0,
        violationCount: 0,
        banUntil: null,
        banReason: null,
        isIslamicInsultBan: false,
        history: [],
      };

  const outcome = computePenaltyOutcome(category, base.violationCount);
  const nowIso = new Date(nowMs).toISOString();

  if (!outcome.penaltyApplied || category === 'respectful_opinion') {
    return {
      record: {
        ...base,
        userName: user.userName,
        handle: user.handle,
        history: [
          {
            id: `pen_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
            category,
            actionLabel: outcome.label,
            durationDays: 0,
            strikeAfter: outcome.nextStrikeCount,
            freezeBalance: false,
            actorEmail,
            note,
            createdAtIso: nowIso,
          },
          ...base.history,
        ],
      },
      outcome,
    };
  }

  const expiresAtIso = new Date(nowMs + outcome.durationDays * DAY_MS).toISOString();
  const reasonLabel = getViolationMeta(category).label;
  const isIslamicInsultBan = category === 'islam_insult';

  return {
    record: {
      ...base,
      userName: user.userName,
      handle: user.handle,
      strikeCount: outcome.nextStrikeCount,
      violationCount: outcome.nextStrikeCount,
      banUntil: expiresAtIso,
      banReason: reasonLabel,
      isIslamicInsultBan,
      activeBan: {
        category,
        reason: reasonLabel,
        bannedAtIso: nowIso,
        expiresAtIso,
        durationDays: outcome.durationDays,
        freezeBalance: outcome.freezeBalance,
      },
      history: [
        {
          id: `pen_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
          category,
          actionLabel: outcome.label,
          durationDays: outcome.durationDays,
          strikeAfter: outcome.nextStrikeCount,
          freezeBalance: outcome.freezeBalance,
          actorEmail,
          note,
          createdAtIso: nowIso,
        },
        ...base.history,
      ],
    },
    outcome,
  };
}

export function liftBanFromRecord(
  existing: UserModerationRecord,
  actorEmail: string,
  nowMs = Date.now()
): UserModerationRecord {
  const normalized = normalizeModerationRecord(existing);
  return {
    ...normalized,
    banUntil: null,
    banReason: null,
    isIslamicInsultBan: false,
    activeBan: undefined,
    history: [
      {
        id: `unban_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
        category: 'respectful_opinion',
        actionLabel: 'رفع الحظر من قبل الإدارة',
        durationDays: 0,
        strikeAfter: normalized.violationCount,
        freezeBalance: false,
        actorEmail,
        createdAtIso: new Date(nowMs).toISOString(),
      },
      ...normalized.history,
    ],
  };
}

export function isUserCurrentlyBanned(
  record: UserModerationRecord | undefined,
  nowMs = Date.now()
): boolean {
  if (!record) return false;
  const untilIso = record.banUntil ?? record.activeBan?.expiresAtIso;
  if (!untilIso) return false;
  const expMs = new Date(untilIso).getTime();
  if (Number.isNaN(expMs)) return false;
  return expMs > nowMs;
}

export function createSafetyReport(input: {
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  targetUserId: string;
  targetUserName: string;
  category: ViolationCategory;
  note: string;
  reporterId: string;
  nowMs?: number;
}): SafetyReport {
  const now = input.nowMs ?? Date.now();
  return {
    id: `rep_${now}_${Math.random().toString(36).slice(2, 6)}`,
    targetType: input.targetType,
    targetId: input.targetId,
    targetLabel: input.targetLabel.trim().slice(0, 120) || input.targetId,
    targetUserId: input.targetUserId,
    targetUserName: input.targetUserName,
    category: input.category,
    note: input.note.trim().slice(0, 400),
    reporterId: input.reporterId,
    createdAtIso: new Date(now).toISOString(),
    status: input.category === 'respectful_opinion' ? 'dismissed' : 'pending',
    resolutionNote:
      input.category === 'respectful_opinion'
        ? 'مسموح تماماً — حرية الرأي بأدب ودون سب أو إساءة'
        : undefined,
  };
}

export function loadSafetyState(): SafetyPersistedState {
  if (typeof localStorage === 'undefined') return INITIAL_SAFETY_STATE;
  try {
    const raw = localStorage.getItem(SAFETY_STORAGE_KEY);
    if (!raw) return INITIAL_SAFETY_STATE;
    const parsed = JSON.parse(raw) as Partial<SafetyPersistedState>;
    const rawRecords =
      parsed.moderationRecords && typeof parsed.moderationRecords === 'object'
        ? parsed.moderationRecords
        : {};
    const normalizedRecords: Record<string, UserModerationRecord> = {};
    for (const [uid, rec] of Object.entries(rawRecords)) {
      if (rec && typeof rec === 'object') {
        normalizedRecords[uid] = normalizeModerationRecord({
          ...rec,
          userId: rec.userId ?? uid,
          userName: rec.userName ?? uid,
          handle: rec.handle ?? uid,
        });
      }
    }
    return {
      acceptedTermsAtIso: parsed.acceptedTermsAtIso,
      blockedUserIds: Array.isArray(parsed.blockedUserIds) ? parsed.blockedUserIds : [],
      mutedUserIds: Array.isArray(parsed.mutedUserIds) ? parsed.mutedUserIds : [],
      reports: Array.isArray(parsed.reports) ? parsed.reports : INITIAL_SAFETY_STATE.reports,
      moderationRecords: normalizedRecords,
      accountDeleted: Boolean(parsed.accountDeleted),
      deletedAtIso: parsed.deletedAtIso,
    };
  } catch {
    return INITIAL_SAFETY_STATE;
  }
}

export function saveSafetyState(state: SafetyPersistedState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SAFETY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatBanDate(iso: string, intlLocale = 'ar-EG-u-nu-latn'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(intlLocale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
