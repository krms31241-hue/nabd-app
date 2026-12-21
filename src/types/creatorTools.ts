export type ActivityCategory =
  | 'watch'
  | 'comments'
  | 'search'
  | 'ads'
  | 'mentions'
  | 'account'
  | 'reuse';

export interface ActivityEntry {
  id: string;
  category: ActivityCategory;
  title: string;
  detail?: string;
  targetId?: string;
  createdAtIso: string;
}

export interface SubscriptionItem {
  id: string;
  name: string;
  tierLabel: string;
  priceEgpMonthly: number;
  status: 'active' | 'paused';
  renewsAtLabel: string;
}

export interface BalanceEventItem {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  category: 'event' | 'live_reward';
  claimed: boolean;
}

export type PromoteGoalId =
  | 'account_boost'
  | 'sales'
  | 'live_boost'
  | 'engaged_visits';

export type PromoteCreativeKind = 'video' | 'live';

export type PromotePaymentMethodId = 'etisalat_cash_manual' | 'card_fawry_demo';

export type PromoteOrderStatus =
  | 'pending'
  | 'under_review'
  | 'active'
  | 'completed'
  | 'closed';

export interface PromoteVoucher {
  id: string;
  code: string;
  title: string;
  discountPercent: number;
  minBudgetEgp: number;
  expiresLabel: string;
  used: boolean;
}

export interface PromoteInvoice {
  invoiceNumber: string;
  campaignId: string;
  subtotalEgp: number;
  discountEgp: number;
  vatRate: number;
  vatEgp: number;
  totalEgp: number;
  paymentMethod: PromotePaymentMethodId;
  maskedPaymentRef: string;
  issuedAtIso: string;
  status: 'pending_review' | 'demo_paid' | 'closed';
}

export interface PromoteCampaign {
  id: string;
  goal: PromoteGoalId;
  creativeKind: PromoteCreativeKind;
  creativeId: string;
  creativeTitle: string;
  landingUrl?: string;
  ctaLabel: string;
  budgetEgp: number;
  durationDays: number;
  estimatedReachMin: number;
  estimatedReachMax: number;
  spentEgp: number;
  viewsGenerated: number;
  profileViews: number;
  newFollowers: number;
  status: PromoteOrderStatus;
  paymentMethod: PromotePaymentMethodId;
  maskedPaymentRef: string;
  receiptRef?: string;
  invoice: PromoteInvoice;
  createdAtIso: string;
}

export interface PromoteTransaction {
  id: string;
  label: string;
  amountEgp: number;
  kind: 'charge' | 'refund' | 'voucher' | 'topup_demo';
  createdAtIso: string;
}

export interface PromoteStoreState {
  promoteBalanceEgp: number;
  vouchers: PromoteVoucher[];
  campaigns: PromoteCampaign[];
  transactions: PromoteTransaction[];
  rewardsPoints: number;
}

export interface ToolsPersistedState {
  activityLog: ActivityEntry[];
  subscriptions: SubscriptionItem[];
  balanceEvents: BalanceEventItem[];
  promote: PromoteStoreState;
}
