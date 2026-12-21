import type {
  ActivityCategory,
  ActivityEntry,
  BalanceEventItem,
  PromoteCampaign,
  PromoteGoalId,
  PromotePaymentMethodId,
  PromoteStoreState,
  PromoteVoucher,
  SubscriptionItem,
  ToolsPersistedState,
} from '../types/creatorTools';
import { normalizeDigits } from './paymentEngine';

export const TOOLS_STORAGE_KEY = 'nabd_creator_tools_v1';
export const ACTIVITY_STORAGE_KEY = 'nabd_activity_log_v1';
export const PROMOTE_VAT_RATE = 0.14; // 14% VAT
export const MAX_ACTIVITY_ENTRIES = 200;

export const ACTIVITY_TABS: Array<{
  id: ActivityCategory;
  label: string;
  description: string;
}> = [
  { id: 'watch', label: 'سجل المشاهدة', description: 'آخر المقاطع التي شاهدتها داخل نبض.' },
  { id: 'comments', label: 'التعليقات', description: 'التعليقات والردود التي أضفتها.' },
  { id: 'search', label: 'البحث', description: 'عمليات البحث والوسوم التي فتحتها.' },
  { id: 'ads', label: 'نشاط الإعلان', description: 'حملات الترويج وطلبات المراجعة والفواتير.' },
  { id: 'mentions', label: 'الذكر (@)', description: 'الإشارات والمنشن لحسابك.' },
  { id: 'account', label: 'الحساب', description: 'أحداث تسجيل الدخول وتحديثات الملف الشخصي.' },
  { id: 'reuse', label: 'إعادة استخدام المحتوى', description: 'مقاطع الدويتو وإعادة الاستخدام الصوتي.' },
];

export const PROMOTE_GOALS: Array<{
  id: PromoteGoalId;
  label: string;
  description: string;
  cpmFactor: number;
  defaultCta: string;
  defaultCreativeKind: 'video' | 'live';
}> = [
  {
    id: 'account_boost',
    label: 'تعزيز الحساب',
    description: 'زيادة وصول صفحتك وكسب متابعين جدد مهتمين بمحتواك.',
    cpmFactor: 1.0,
    defaultCta: 'متابعة الحساب',
    defaultCreativeKind: 'video',
  },
  {
    id: 'sales',
    label: 'الحصول على مبيعات',
    description: 'توجيه الجمهور مباشرة نحو صفحة العرض أو رابط المتجر.',
    cpmFactor: 0.72,
    defaultCta: 'تسوق الآن',
    defaultCreativeKind: 'video',
  },
  {
    id: 'live_boost',
    label: 'تعزيز بث LIVE',
    description: 'رفع عدد المشاهدين في البث المباشر وزيادة تفاعل الهدايا.',
    cpmFactor: 1.28,
    defaultCta: 'دخول البث',
    defaultCreativeKind: 'live',
  },
  {
    id: 'engaged_visits',
    label: 'زيارات أكثر تفاعلًا',
    description: 'جذب مشاهدات طويلة وتفاعل حقيقي باللايكات والتعليقات.',
    cpmFactor: 0.9,
    defaultCta: 'اعرف المزيد',
    defaultCreativeKind: 'video',
  },
];

export const PROMOTE_CTAS = [
  'متابعة الحساب',
  'تسوق الآن',
  'دخول البث',
  'اعرف المزيد',
  'تواصل معنا',
] as const;

export function createDefaultSubscriptions(): SubscriptionItem[] {
  return [
    {
      id: 'sub_creator_pro',
      name: 'اشتراك نادي المبدعين (تجريبي)',
      tierLabel: 'تحليلات متقدمة ومزايا بث',
      priceEgpMonthly: 99,
      status: 'active',
      renewsAtLabel: 'يتجدد شهرياً (عرض تجريبي)',
    },
    {
      id: 'sub_music_plus',
      name: 'مكتبة أصوات نبض للمبدعين',
      tierLabel: 'مقاطع صوتية خالية من الحقوق',
      priceEgpMonthly: 49,
      status: 'paused',
      renewsAtLabel: 'متوقف مؤقتاً',
    },
  ];
}

export function createDefaultBalanceEvents(): BalanceEventItem[] {
  return [
    {
      id: 'evt_weekly_live',
      title: 'تحدي البث الأسبوعي',
      description: 'أكمل 15 دقيقة بث مباشر لتحصل على مكافأة تجريبية.',
      rewardCoins: 40,
      category: 'live_reward',
      claimed: false,
    },
    {
      id: 'evt_creator_streak',
      title: 'فعالية صُنّاع المحتوى',
      description: 'مكافأة نشر مقاطع قصيرة منتظمة خلال الأسبوع.',
      rewardCoins: 25,
      category: 'event',
      claimed: false,
    },
  ];
}

export function createDefaultPromoteState(): PromoteStoreState {
  const vouchers: PromoteVoucher[] = [
    {
      id: 'vch_nabd20',
      code: 'NABD20',
      title: 'خصم ترحيبي 20% على أول حملة',
      discountPercent: 20,
      minBudgetEgp: 100,
      expiresLabel: 'سارٍ للوضع التجريبي',
      used: false,
    },
    {
      id: 'vch_live10',
      code: 'LIVE10',
      title: 'خصم 10% لتعزيز البث المباشر',
      discountPercent: 10,
      minBudgetEgp: 150,
      expiresLabel: 'سارٍ للوضع التجريبي',
      used: false,
    },
  ];

  const nowIso = new Date().toISOString();
  const sampleCampaign: PromoteCampaign = {
    id: 'prm_demo_101',
    goal: 'account_boost',
    creativeKind: 'video',
    creativeId: 'post-1',
    creativeTitle: 'ليلة صافية في وديان العلا',
    ctaLabel: 'متابعة الحساب',
    budgetEgp: 250,
    durationDays: 3,
    estimatedReachMin: 8200,
    estimatedReachMax: 15400,
    spentEgp: 145,
    viewsGenerated: 9120,
    profileViews: 780,
    newFollowers: 164,
    status: 'active',
    paymentMethod: 'card_fawry_demo',
    maskedPaymentRef: 'وضع تجريبي (فوري/بطاقة)',
    invoice: {
      invoiceNumber: 'INV-PRM-1001',
      campaignId: 'prm_demo_101',
      subtotalEgp: 250,
      discountEgp: 0,
      vatRate: PROMOTE_VAT_RATE,
      vatEgp: 35,
      totalEgp: 285,
      paymentMethod: 'card_fawry_demo',
      maskedPaymentRef: 'وضع تجريبي (فوري/بطاقة)',
      issuedAtIso: nowIso,
      status: 'demo_paid',
    },
    createdAtIso: nowIso,
  };

  return {
    promoteBalanceEgp: 500,
    vouchers,
    campaigns: [sampleCampaign],
    transactions: [
      {
        id: 'ptx_init_1',
        label: 'رصيد ترويج ترحيبي (تجريبي)',
        amountEgp: 500,
        kind: 'topup_demo',
        createdAtIso: nowIso,
      },
      {
        id: 'ptx_init_2',
        label: 'حملة تعزيز الحساب — #INV-PRM-1001',
        amountEgp: -285,
        kind: 'charge',
        createdAtIso: nowIso,
      },
    ],
    rewardsPoints: 180,
  };
}

export function createDefaultActivityLog(): ActivityEntry[] {
  const now = Date.now();
  return [
    {
      id: 'act_seed_1',
      category: 'account',
      title: 'تم تفعيل حسابك المحلي في نبض',
      detail: 'السجل يُحفظ محلياً ويمكنك تصفيته أو مسحه في أي وقت.',
      createdAtIso: new Date(now - 1000 * 60 * 35).toISOString(),
    },
    {
      id: 'act_seed_2',
      category: 'mentions',
      title: 'ذكرك @tariq_lens في تعليق',
      detail: '«إضاءة رائعة ومونتاج سريع!»',
      createdAtIso: new Date(now - 1000 * 60 * 20).toISOString(),
    },
  ];
}

export function createDefaultToolsState(): ToolsPersistedState {
  return {
    activityLog: createDefaultActivityLog(),
    subscriptions: createDefaultSubscriptions(),
    balanceEvents: createDefaultBalanceEvents(),
    promote: createDefaultPromoteState(),
  };
}

export function appendActivityEntry(
  list: ActivityEntry[],
  input: Omit<ActivityEntry, 'id' | 'createdAtIso'>
): ActivityEntry[] {
  const entry: ActivityEntry = {
    id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    category: input.category,
    title: input.title.trim().slice(0, 120),
    detail: input.detail?.trim().slice(0, 220),
    targetId: input.targetId,
    createdAtIso: new Date().toISOString(),
  };
  return [entry, ...list].slice(0, MAX_ACTIVITY_ENTRIES);
}

export function filterActivityEntries(
  list: ActivityEntry[],
  category: ActivityCategory,
  searchQuery = ''
): ActivityEntry[] {
  const q = searchQuery.trim().toLowerCase();
  return list.filter((item) => {
    if (item.category !== category) return false;
    if (!q) return true;
    return `${item.title} ${item.detail ?? ''}`.toLowerCase().includes(q);
  });
}

export function clearActivityByCategory(
  list: ActivityEntry[],
  category: ActivityCategory | 'all'
): ActivityEntry[] {
  if (category === 'all') return [];
  return list.filter((item) => item.category !== category);
}

export function calculatePromoteQuote(params: {
  goal: PromoteGoalId;
  budgetEgp: number;
  durationDays: number;
  voucher?: PromoteVoucher | null;
}): {
  subtotalEgp: number;
  discountEgp: number;
  vatRate: number;
  vatEgp: number;
  totalEgp: number;
  estimatedReachMin: number;
  estimatedReachMax: number;
  estProfileViews: number;
  estNewFollowers: number;
} {
  const safeBudget = Math.max(50, Math.min(50000, Math.round(Number(params.budgetEgp) || 0)));
  const safeDays = Math.max(1, Math.min(30, Math.round(Number(params.durationDays) || 1)));
  const goalMeta = PROMOTE_GOALS.find((g) => g.id === params.goal) ?? PROMOTE_GOALS[0];

  const voucherEligible =
    params.voucher &&
    !params.voucher.used &&
    safeBudget >= params.voucher.minBudgetEgp;
  const discountEgp = voucherEligible
    ? Math.round((safeBudget * params.voucher!.discountPercent) / 100)
    : 0;

  const taxableBase = Math.max(0, safeBudget - discountEgp);
  const vatEgp = Math.round(taxableBase * PROMOTE_VAT_RATE * 100) / 100;
  const totalEgp = Math.round((taxableBase + vatEgp) * 100) / 100;

  const reachBase = safeBudget * 32 * goalMeta.cpmFactor * (1 + (safeDays - 1) * 0.04);
  const estimatedReachMin = Math.round(reachBase * 0.85);
  const estimatedReachMax = Math.round(reachBase * 1.45);
  const estProfileViews = Math.round(estimatedReachMin * 0.08);
  const estNewFollowers = Math.round(estProfileViews * 0.18);

  return {
    subtotalEgp: safeBudget,
    discountEgp,
    vatRate: PROMOTE_VAT_RATE,
    vatEgp,
    totalEgp,
    estimatedReachMin,
    estimatedReachMax,
    estProfileViews,
    estNewFollowers,
  };
}

export function isValidLandingUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function maskEtisalatPhone(rawPhone: string): { ok: true; masked: string } | { ok: false; error: string } {
  const digits = normalizeDigits(rawPhone);
  if (!/^011\d{8}$/.test(digits)) {
    return {
      ok: false,
      error: 'أدخل رقم محفظة اتصالات كاش صحيح (11 رقماً يبدأ بـ 011).',
    };
  }
  return {
    ok: true,
    masked: `${digits.slice(0, 3)}****${digits.slice(-4)}`,
  };
}

export function buildPromoteCampaign(input: {
  goal: PromoteGoalId;
  creativeKind: 'video' | 'live';
  creativeId: string;
  creativeTitle: string;
  landingUrl?: string;
  ctaLabel: string;
  budgetEgp: number;
  durationDays: number;
  paymentMethod: PromotePaymentMethodId;
  etisalatWallet?: string;
  receiptRef?: string;
  voucher?: PromoteVoucher | null;
}): { ok: true; campaign: PromoteCampaign } | { ok: false; error: string } {
  if (!input.creativeId.trim()) {
    return { ok: false, error: 'اختر مقطع فيديو أو بث LIVE أولاً.' };
  }
  if (!isValidLandingUrl(input.landingUrl ?? '')) {
    return { ok: false, error: 'رابط الهبوط يجب أن يبدأ بـ http:// أو https://.' };
  }
  if (!Number.isFinite(input.budgetEgp) || input.budgetEgp < 50) {
    return { ok: false, error: 'الحد الأدنى للميزانية هو 50 ج.م.' };
  }
  if (!Number.isFinite(input.durationDays) || input.durationDays < 1 || input.durationDays > 30) {
    return { ok: false, error: 'المدة يجب أن تكون بين يوم واحد و30 يوماً.' };
  }

  let maskedPaymentRef = 'وضع تجريبي (فوري/بطاقة)';
  let receiptRef: string | undefined;

  if (input.paymentMethod === 'etisalat_cash_manual') {
    const phoneCheck = maskEtisalatPhone(input.etisalatWallet ?? '');
    if (!phoneCheck.ok) {
      return { ok: false, error: (phoneCheck as { error?: string }).error ?? 'رقم المحفظة غير صحيح' };
    }
    const cleanReceipt = (input.receiptRef ?? '').trim();
    if (!/^[a-zA-Z0-9_-]{4,40}$/.test(cleanReceipt)) {
      return { ok: false, error: 'أدخل مرجع عملية تحويل اتصالات كاش (4 أحرف/أرقام على الأقل).' };
    }
    maskedPaymentRef = `اتصالات كاش ${phoneCheck.masked}`;
    receiptRef = cleanReceipt;
  }

  const quote = calculatePromoteQuote({
    goal: input.goal,
    budgetEgp: input.budgetEgp,
    durationDays: input.durationDays,
    voucher: input.voucher,
  });

  const nowIso = new Date().toISOString();
  const shortHex = Math.floor(1000 + Math.random() * 8999);
  const campaignId = `prm_${Date.now()}_${shortHex}`;
  const invoiceNumber = `INV-PRM-${shortHex}`;
  const isManual = input.paymentMethod === 'etisalat_cash_manual';

  const campaign: PromoteCampaign = {
    id: campaignId,
    goal: input.goal,
    creativeKind: input.creativeKind,
    creativeId: input.creativeId,
    creativeTitle: input.creativeTitle.slice(0, 80),
    landingUrl: input.landingUrl?.trim() || undefined,
    ctaLabel: input.ctaLabel,
    budgetEgp: quote.subtotalEgp,
    durationDays: Math.round(input.durationDays),
    estimatedReachMin: quote.estimatedReachMin,
    estimatedReachMax: quote.estimatedReachMax,
    spentEgp: isManual ? 0 : Math.round(quote.subtotalEgp * 0.15),
    viewsGenerated: isManual ? 0 : Math.round(quote.estimatedReachMin * 0.12),
    profileViews: isManual ? 0 : Math.round(quote.estProfileViews * 0.12),
    newFollowers: isManual ? 0 : Math.round(quote.estNewFollowers * 0.12),
    status: isManual ? 'under_review' : 'active',
    paymentMethod: input.paymentMethod,
    maskedPaymentRef,
    receiptRef,
    invoice: {
      invoiceNumber,
      campaignId,
      subtotalEgp: quote.subtotalEgp,
      discountEgp: quote.discountEgp,
      vatRate: quote.vatRate,
      vatEgp: quote.vatEgp,
      totalEgp: quote.totalEgp,
      paymentMethod: input.paymentMethod,
      maskedPaymentRef,
      issuedAtIso: nowIso,
      status: isManual ? 'pending_review' : 'demo_paid',
    },
    createdAtIso: nowIso,
  };

  return { ok: true, campaign };
}

export function buildProfileShareUrl(handle: string, origin?: string): string {
  const cleanHandle = handle.replace(/^@+/, '').trim() || 'nabd_user';
  const base =
    origin && origin.startsWith('http')
      ? origin.replace(/\/+$/, '')
      : typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://nabd.app';
  return `${base}/?u=${encodeURIComponent(cleanHandle)}`;
}

export function safeLoadToolsState(): ToolsPersistedState {
  const fallback = createDefaultToolsState();
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(TOOLS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ToolsPersistedState>;
    return {
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : fallback.activityLog,
      subscriptions: Array.isArray(parsed.subscriptions)
        ? parsed.subscriptions
        : fallback.subscriptions,
      balanceEvents: Array.isArray(parsed.balanceEvents)
        ? parsed.balanceEvents
        : fallback.balanceEvents,
      promote:
        parsed.promote && Array.isArray(parsed.promote.campaigns)
          ? parsed.promote
          : fallback.promote,
    };
  } catch {
    return fallback;
  }
}

export function safeSaveToolsState(state: ToolsPersistedState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(TOOLS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
