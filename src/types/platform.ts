export type DmPermission = 'everyone' | 'followers' | 'none';

export interface PrivacyControlsState {
  isPrivateAccount: boolean;
  dmPermission: DmPermission;
  defaultAllowDuet: boolean;
  defaultAllowDownload: boolean;
  defaultAllowRepost: boolean;
}

export type SupportCategory =
  | 'etisalat_cash'
  | 'payout'
  | 'ban_appeal'
  | 'technical'
  | 'other';

export type SupportTicketStatus = 'open' | 'in_review' | 'resolved';

export interface SupportTicket {
  id: string;
  referenceCode: string;
  category: SupportCategory;
  subject: string;
  message: string;
  orderRef?: string;
  userName: string;
  userHandle: string;
  userEmail?: string;
  status: SupportTicketStatus;
  adminNote?: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface MaintenanceModeState {
  topupsPaused: boolean;
  livePaused: boolean;
  notice: string;
  updatedAtIso?: string;
  updatedBy?: string;
}

export interface TrackedClientError {
  id: string;
  source: 'react' | 'window' | 'promise';
  message: string;
  route?: string;
  timestampIso: string;
}

export interface ReliefOrgItem {
  id: string;
  name: string;
  description: string;
  officialUrl: string;
  enabled: boolean;
  verifiedByAdmin: boolean;
  updatedAtIso: string;
}

export interface GazaInitiativeState {
  whitelist: ReliefOrgItem[];
}

export interface PlatformPersistedState {
  privacy: PrivacyControlsState;
  supportTickets: SupportTicket[];
  maintenance: MaintenanceModeState;
  pushEnabled: boolean;
  freeLaunchMode: boolean;
  gazaInitiative: GazaInitiativeState;
}

export type WalletHistoryFilter = 'all' | 'gifts' | 'topup' | 'payout' | 'promote';

export interface WalletHistoryRow {
  id: string;
  kind: Exclude<WalletHistoryFilter, 'all'>;
  title: string;
  counterparty: string;
  amountLabel: string;
  coins?: number;
  egp?: number;
  status: 'completed' | 'pending_review' | 'pending_payout' | 'approved' | 'paid' | 'rejected' | 'active';
  statusLabel: string;
  referenceCode?: string;
  dateLabel: string;
  sortKey: number;
}
