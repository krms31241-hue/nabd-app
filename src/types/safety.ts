export type ViolationCategory =
  | 'nudity_sexual'
  | 'profanity_abuse'
  | 'weapons_drugs'
  | 'fraud_impersonation'
  | 'islam_insult'
  | 'respectful_opinion';

export type ReportTargetType = 'post' | 'comment' | 'message' | 'live' | 'user';

export type ReportStatus = 'pending' | 'action_taken' | 'dismissed';

export interface SafetyReport {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  targetLabel: string;
  targetUserId: string;
  targetUserName: string;
  category: ViolationCategory;
  note: string;
  reporterId: string;
  createdAtIso: string;
  status: ReportStatus;
  resolutionNote?: string;
}

export interface ActiveBan {
  category: Exclude<ViolationCategory, 'respectful_opinion'>;
  reason: string;
  bannedAtIso: string;
  expiresAtIso: string;
  durationDays: number;
  freezeBalance: boolean;
}

export interface PenaltyAuditEntry {
  id: string;
  category: ViolationCategory;
  actionLabel: string;
  durationDays: number;
  strikeAfter: number;
  freezeBalance: boolean;
  actorEmail: string;
  note?: string;
  createdAtIso: string;
}

export interface UserModerationRecord {
  userId: string;
  userName: string;
  handle: string;
  strikeCount: number;
  violationCount: number;
  banUntil: string | null;
  banReason: string | null;
  isIslamicInsultBan: boolean;
  activeBan?: ActiveBan;
  history: PenaltyAuditEntry[];
}

export interface SafetyPersistedState {
  acceptedTermsAtIso?: string;
  blockedUserIds: string[];
  mutedUserIds: string[];
  reports: SafetyReport[];
  moderationRecords: Record<string, UserModerationRecord>;
  accountDeleted: boolean;
  deletedAtIso?: string;
}

export interface ViolationMeta {
  id: ViolationCategory;
  label: string;
  description: string;
  severity: 'allowed' | 'standard' | 'critical';
  shortRule: string;
}

export interface PenaltyOutcome {
  allowed: boolean;
  penaltyApplied: boolean;
  durationDays: number;
  label: string;
  nextStrikeCount: number;
  freezeBalance: boolean;
}
