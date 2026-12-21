import type { PromoteCampaign } from '../types/creatorTools.ts';
import type {
  DmPermission,
  PlatformPersistedState,
  PrivacyControlsState,
  ReliefOrgItem,
  SupportCategory,
  SupportTicket,
  SupportTicketStatus,
  WalletHistoryFilter,
  WalletHistoryRow,
} from '../types/platform.ts';
import type { ReelPost, WalletState } from '../types/social.ts';

export const PLATFORM_STORAGE_KEY = 'nabd_platform_state_v1';

export const DEFAULT_PRIVACY_CONTROLS: PrivacyControlsState = {
  isPrivateAccount: false,
  dmPermission: 'everyone',
  defaultAllowDuet: true,
  defaultAllowDownload: true,
  defaultAllowRepost: true,
};

export const DEFAULT_GAZA_WHITELIST: ReliefOrgItem[] = [
  {
    id: 'org_prcs_official',
    name: 'جمعية الهلال الأحمر الفلسطيني',
    description:
      'الجهة الوطنية الإنسانية الرسمية المعتمدة للإغاثة والإسعاف والطوارئ الطبية داخل فلسطين وقطاع غزة.',
    officialUrl: 'https://www.palestinercs.org',
    enabled: true,
    verifiedByAdmin: true,
    updatedAtIso: '2026-12-01T00:00:00.000Z',
  },
];

export const INITIAL_PLATFORM_STATE: PlatformPersistedState = {
  privacy: DEFAULT_PRIVACY_CONTROLS,
  supportTickets: [],
  maintenance: {
    topupsPaused: false,
    livePaused: false,
    notice: '',
  },
  pushEnabled: false,
  freeLaunchMode: false,
  gazaInitiative: {
    whitelist: DEFAULT_GAZA_WHITELIST.map((org) => ({ ...org })),
  },
};

export function loadPlatformState(): PlatformPersistedState {
  const defaultState = (): PlatformPersistedState => ({
    privacy: { ...DEFAULT_PRIVACY_CONTROLS },
    supportTickets: [],
    maintenance: { ...INITIAL_PLATFORM_STATE.maintenance },
    pushEnabled: false,
    freeLaunchMode: false,
    gazaInitiative: {
      whitelist: DEFAULT_GAZA_WHITELIST.map((org) => ({ ...org })),
    },
  });

  if (typeof window === 'undefined' || !window.localStorage) {
    return defaultState();
  }
  try {
    const raw = window.localStorage.getItem(PLATFORM_STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<PlatformPersistedState>;
    const rawPerm = parsed.privacy?.dmPermission;
    const dmPermission: DmPermission =
      rawPerm === 'everyone' || rawPerm === 'followers' || rawPerm === 'none'
        ? rawPerm
        : 'everyone';
    const rawWhitelist = parsed.gazaInitiative?.whitelist;
    const whitelist = Array.isArray(rawWhitelist)
      ? rawWhitelist
          .filter(
            (item): item is ReliefOrgItem =>
              Boolean(item) &&
              typeof item.id === 'string' &&
              typeof item.name === 'string' &&
              typeof item.officialUrl === 'string' &&
              validateReliefOrgUrl(item.officialUrl).valid
          )
          .map((item) => ({
            id: item.id,
            name: item.name.trim().slice(0, 80),
            description: typeof item.description === 'string' ? item.description.trim().slice(0, 240) : '',
            officialUrl: item.officialUrl.trim(),
            enabled: item.enabled !== false,
            verifiedByAdmin: true,
            updatedAtIso:
              typeof item.updatedAtIso === 'string' ? item.updatedAtIso : new Date().toISOString(),
          }))
      : DEFAULT_GAZA_WHITELIST.map((org) => ({ ...org }));

    return {
      privacy: {
        isPrivateAccount: Boolean(parsed.privacy?.isPrivateAccount),
        dmPermission,
        defaultAllowDuet: parsed.privacy?.defaultAllowDuet !== false,
        defaultAllowDownload: parsed.privacy?.defaultAllowDownload !== false,
        defaultAllowRepost: parsed.privacy?.defaultAllowRepost !== false,
      },
      supportTickets: Array.isArray(parsed.supportTickets)
        ? parsed.supportTickets.slice(0, 100)
        : [],
      maintenance: {
        topupsPaused: Boolean(parsed.maintenance?.topupsPaused),
        livePaused: Boolean(parsed.maintenance?.livePaused),
        notice:
          typeof parsed.maintenance?.notice === 'string'
            ? parsed.maintenance.notice.slice(0, 240)
            : '',
        updatedAtIso:
          typeof parsed.maintenance?.updatedAtIso === 'string'
            ? parsed.maintenance.updatedAtIso
            : undefined,
        updatedBy:
          typeof parsed.maintenance?.updatedBy === 'string'
            ? parsed.maintenance.updatedBy
            : undefined,
      },
      pushEnabled: Boolean(parsed.pushEnabled),
      freeLaunchMode: Boolean(parsed.freeLaunchMode),
      gazaInitiative: {
        whitelist,
      },
    };
  } catch {
    return defaultState();
  }
}

export function savePlatformState(state: PlatformPersistedState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(PLATFORM_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function generateSupportReference(now: Date = new Date()): string {
  const y = String(now.getUTCFullYear()).slice(-2);
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X');
  return `NBD-SUP-${y}${m}${d}-${rand}`;
}

export interface CreateSupportTicketInput {
  category: SupportCategory;
  subject: string;
  message: string;
  orderRef?: string;
  userName: string;
  userHandle: string;
  userEmail?: string;
}

export function createSupportTicket(
  input: CreateSupportTicketInput,
  now: Date = new Date()
): { ticket: SupportTicket | null; error?: string } {
  const subject = input.subject.trim();
  const message = input.message.trim();
  if (subject.length < 4) {
    return { ticket: null, error: 'SUBJECT_TOO_SHORT' };
  }
  if (subject.length > 120) {
    return { ticket: null, error: 'SUBJECT_TOO_LONG' };
  }
  if (message.length < 10) {
    return { ticket: null, error: 'MESSAGE_TOO_SHORT' };
  }
  if (message.length > 1200) {
    return { ticket: null, error: 'MESSAGE_TOO_LONG' };
  }
  const iso = now.toISOString();
  const cleanOrderRef = input.orderRef?.trim().slice(0, 64) || undefined;
  return {
    ticket: {
      id: `sup_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
      referenceCode: generateSupportReference(now),
      category: input.category,
      subject,
      message,
      orderRef: cleanOrderRef,
      userName: input.userName.trim().slice(0, 60) || 'مستخدم نبض',
      userHandle: input.userHandle.trim().slice(0, 40) || 'nabd_user',
      userEmail: input.userEmail?.trim().slice(0, 120) || undefined,
      status: 'open',
      createdAtIso: iso,
      updatedAtIso: iso,
    },
  };
}

export function transitionSupportTicketStatus(
  tickets: SupportTicket[],
  ticketId: string,
  nextStatus: SupportTicketStatus,
  adminNote?: string,
  now: Date = new Date()
): SupportTicket[] {
  const cleanNote = adminNote?.trim().slice(0, 400);
  return tickets.map((t) =>
    t.id === ticketId
      ? {
          ...t,
          status: nextStatus,
          adminNote: cleanNote ? cleanNote : t.adminNote,
          updatedAtIso: now.toISOString(),
        }
      : t
  );
}

export function getPostInteractionFlags(
  post: Pick<ReelPost, 'allowDuet' | 'allowDownload' | 'allowRepost'>
): {
  allowDuet: boolean;
  allowDownload: boolean;
  allowRepost: boolean;
} {
  return {
    allowDuet: post.allowDuet !== false,
    allowDownload: post.allowDownload !== false,
    allowRepost: post.allowRepost !== false,
  };
}

export function canReceiveDmFrom(
  privacy: Pick<PrivacyControlsState, 'isPrivateAccount' | 'dmPermission'>,
  senderFollowsRecipient: boolean,
  isBlocked: boolean
): { allowed: boolean; reason?: 'blocked' | 'disabled' | 'followers_only' } {
  if (isBlocked) return { allowed: false, reason: 'blocked' };
  if (privacy.dmPermission === 'none') return { allowed: false, reason: 'disabled' };
  if (privacy.dmPermission === 'followers' && !senderFollowsRecipient) {
    return { allowed: false, reason: 'followers_only' };
  }
  if (privacy.isPrivateAccount && !senderFollowsRecipient) {
    return { allowed: false, reason: 'followers_only' };
  }
  return { allowed: true };
}

export function buildWalletHistoryRows(
  wallet: WalletState,
  campaigns: PromoteCampaign[] = []
): WalletHistoryRow[] {
  const rows: WalletHistoryRow[] = [];
  let seq = 1;

  for (const tx of wallet.transactions ?? []) {
    rows.push({
      id: `gift_${tx.id}`,
      kind: 'gifts',
      title: tx.giftName,
      counterparty: tx.recipientName,
      amountLabel: `${tx.totalCoins} عملة`,
      coins: tx.totalCoins,
      status: 'completed',
      statusLabel: 'completed',
      referenceCode: tx.id,
      dateLabel: tx.createdAtLabel,
      sortKey: 10000 - seq++,
    });
  }

  for (const order of wallet.topUpOrders ?? []) {
    rows.push({
      id: `topup_${order.id}`,
      kind: 'topup',
      title: `شحن ${order.amountCoins} عملة`,
      counterparty: order.method === 'etisalat_cash' ? 'اتصالات كاش' : order.method,
      amountLabel: `${order.amountEgp} ج.م`,
      coins: order.amountCoins,
      egp: order.amountEgp,
      status: order.status,
      statusLabel: order.status,
      referenceCode: order.referenceCode,
      dateLabel: order.createdAtLabel,
      sortKey: 20000 - seq++,
    });
  }

  for (const payout of wallet.payouts ?? []) {
    const pStatus = payout.status ?? 'pending_payout';
    rows.push({
      id: `payout_${payout.id}`,
      kind: 'payout',
      title: `طلب سحب ${payout.amountCoins} عملة`,
      counterparty: payout.methodLabel,
      amountLabel:
        typeof payout.amountEgp === 'number'
          ? `${payout.amountEgp} ج.م`
          : `${payout.amountCoins} عملة`,
      coins: payout.amountCoins,
      egp: payout.amountEgp,
      status: pStatus,
      statusLabel: payout.statusLabel || pStatus,
      referenceCode: payout.referenceCode ?? payout.id,
      dateLabel: payout.createdAtLabel,
      sortKey: 30000 - seq++,
    });
  }

  for (const camp of campaigns) {
    rows.push({
      id: `promote_${camp.id}`,
      kind: 'promote',
      title: camp.creativeTitle,
      counterparty: camp.paymentMethod,
      amountLabel: `${camp.invoice.totalEgp.toFixed(2)} ج.م`,
      egp: camp.invoice.totalEgp,
      status:
        camp.status === 'completed'
          ? 'completed'
          : camp.status === 'active'
            ? 'active'
            : camp.status === 'closed'
              ? 'rejected'
              : 'pending_review',
      statusLabel: camp.status,
      referenceCode: camp.invoice.invoiceNumber,
      dateLabel: camp.createdAtIso.slice(0, 10),
      sortKey: 15000 - seq++,
    });
  }

  return rows.sort((a, b) => b.sortKey - a.sortKey);
}

export function filterWalletHistory(
  rows: WalletHistoryRow[],
  filter: WalletHistoryFilter
): WalletHistoryRow[] {
  if (filter === 'all') return rows;
  return rows.filter((r) => r.kind === filter);
}

export function sanitizeErrorMessage(raw: unknown): string {
  const text =
    raw instanceof Error
      ? raw.message
      : typeof raw === 'string'
        ? raw
        : 'Unexpected runtime error';

  return text
    .replace(/Bearer\s+[A-Za-z0-9._\-]+/gi, 'Bearer [REDACTED]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL]')
    .replace(/\b(?:\d[ -]*?){13,19}\b/g, '[NUMBER]')
    .replace(/([?&](?:token|key|hmac|sig|signature|secret)=)[^&\s]+/gi, '$1[REDACTED]')
    .slice(0, 260);
}

const BLOCKED_DONATION_HOSTS = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'shorturl.at',
  'rb.gy',
  'paypal.me',
  'paypal.com',
  'gofundme.com',
  'buymeacoffee.com',
  'patreon.com',
  'ko-fi.com',
  'venmo.com',
  'cash.app',
  'wa.me',
  't.me',
  'telegram.me',
  'facebook.com',
  'instagram.com',
  'tiktok.com',
  'x.com',
  'twitter.com',
  'localhost',
];

export function validateReliefOrgUrl(
  rawUrl: string
): { valid: boolean; normalizedUrl?: string; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'URL_REQUIRED' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'URL_INVALID' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'HTTPS_REQUIRED' };
  }
  if (parsed.username || parsed.password) {
    return { valid: false, error: 'URL_CREDENTIALS_BLOCKED' };
  }
  const host = parsed.hostname.toLowerCase();
  if (!host.includes('.') || /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[')) {
    return { valid: false, error: 'URL_HOST_INVALID' };
  }
  if (
    BLOCKED_DONATION_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`))
  ) {
    return { valid: false, error: 'URL_PERSONAL_OR_SHORTENER_BLOCKED' };
  }
  return { valid: true, normalizedUrl: parsed.toString() };
}

export interface ReliefOrgInput {
  name: string;
  description: string;
  officialUrl: string;
  enabled?: boolean;
}

function urlCompareKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\/+$/, '');
}

export function createReliefOrg(
  list: ReliefOrgItem[],
  input: ReliefOrgInput,
  now: Date = new Date()
): { list: ReliefOrgItem[]; item?: ReliefOrgItem; error?: string } {
  const name = input.name.trim();
  const description = input.description.trim();
  if (name.length < 3 || name.length > 80) {
    return { list, error: 'NAME_LENGTH_INVALID' };
  }
  if (description.length < 8 || description.length > 240) {
    return { list, error: 'DESCRIPTION_LENGTH_INVALID' };
  }
  const urlCheck = validateReliefOrgUrl(input.officialUrl);
  if (!urlCheck.valid || !urlCheck.normalizedUrl) {
    return { list, error: urlCheck.error ?? 'URL_INVALID' };
  }
  const key = urlCompareKey(urlCheck.normalizedUrl);
  const duplicate = list.some((item) => urlCompareKey(item.officialUrl) === key);
  if (duplicate) {
    return { list, error: 'DUPLICATE_URL' };
  }
  const item: ReliefOrgItem = {
    id: `org_${now.getTime()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    description,
    officialUrl: urlCheck.normalizedUrl,
    enabled: input.enabled !== false,
    verifiedByAdmin: true,
    updatedAtIso: now.toISOString(),
  };
  return { list: [...list, item], item };
}

export function updateReliefOrg(
  list: ReliefOrgItem[],
  orgId: string,
  input: ReliefOrgInput,
  now: Date = new Date()
): { list: ReliefOrgItem[]; error?: string } {
  const name = input.name.trim();
  const description = input.description.trim();
  if (name.length < 3 || name.length > 80) {
    return { list, error: 'NAME_LENGTH_INVALID' };
  }
  if (description.length < 8 || description.length > 240) {
    return { list, error: 'DESCRIPTION_LENGTH_INVALID' };
  }
  const urlCheck = validateReliefOrgUrl(input.officialUrl);
  if (!urlCheck.valid || !urlCheck.normalizedUrl) {
    return { list, error: urlCheck.error ?? 'URL_INVALID' };
  }
  const key = urlCompareKey(urlCheck.normalizedUrl);
  const duplicate = list.some(
    (item) => item.id !== orgId && urlCompareKey(item.officialUrl) === key
  );
  if (duplicate) {
    return { list, error: 'DUPLICATE_URL' };
  }
  return {
    list: list.map((item) =>
      item.id === orgId
        ? {
            ...item,
            name,
            description,
            officialUrl: urlCheck.normalizedUrl!,
            enabled: typeof input.enabled === 'boolean' ? input.enabled : item.enabled,
            updatedAtIso: now.toISOString(),
          }
        : item
    ),
  };
}

export function toggleReliefOrgActive(
  list: ReliefOrgItem[],
  orgId: string,
  now: Date = new Date()
): ReliefOrgItem[] {
  return list.map((item) =>
    item.id === orgId
      ? { ...item, enabled: !item.enabled, updatedAtIso: now.toISOString() }
      : item
  );
}

export function deleteReliefOrg(list: ReliefOrgItem[], orgId: string): ReliefOrgItem[] {
  return list.filter((item) => item.id !== orgId);
}

