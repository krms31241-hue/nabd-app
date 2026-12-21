export type PaymentMethodId = 'meeza' | 'etisalat_cash' | 'instapay' | 'visa_card';
export type PaymentsMode = 'demo' | 'live';

export function resolvePaymentsMode(rawMode?: string): PaymentsMode {
  const normalized = (rawMode ?? '').trim().toLowerCase();
  if (normalized === 'live') return 'live';
  return 'demo';
}

export interface CoinPackage {
  id: string;
  coins: number;
  egpPrice: number;
  badge?: string;
}

export interface PaymentMethodMeta {
  id: PaymentMethodId;
  label: string;
  shortLabel: string;
  description: string;
  supportsTopUp: boolean;
  supportsPayout: boolean;
  placeholder: string;
  helperText: string;
}

export const COIN_PACKAGES: CoinPackage[] = [
  { id: 'pkg_10egp', coins: 20, egpPrice: 10, badge: 'بداية سريعة' },
  { id: 'pkg_100', coins: 100, egpPrice: 50 },
  { id: 'pkg_500', coins: 500, egpPrice: 250, badge: 'الأكثر طلباً' },
  { id: 'pkg_2500', coins: 2000, egpPrice: 1000, badge: 'توفير إضافي' },
  { id: 'pkg_15000egp', coins: 30000, egpPrice: 15000, badge: 'باقة الحوت' },
  { id: 'pkg_50000egp', coins: 100000, egpPrice: 50000, badge: 'VIP الملكي' },
];

export const EGP_PER_COIN_PAYOUT = 0.5;
export const MIN_PAYOUT_COINS = 50;

export const PAYMENT_METHODS: PaymentMethodMeta[] = [
  {
    id: 'instapay',
    label: 'إنستا باي (InstaPay)',
    shortLabel: 'إنستا باي',
    description: 'تحويل لحظي برقم الموبايل أو عنوان الدفع الفوري IPA',
    supportsTopUp: true,
    supportsPayout: true,
    placeholder: 'username@instapay أو 010xxxxxxxx',
    helperText: 'يدعم حسابات إنستا باي البنكية والمحافظ اللحظية في مصر.',
  },
  {
    id: 'etisalat_cash',
    label: 'اتصالات كاش (e& Cash)',
    shortLabel: 'اتصالات كاش',
    description: 'الدفع والسحب الفوري عبر محفظة اتصالات كاش',
    supportsTopUp: true,
    supportsPayout: true,
    placeholder: '011xxxxxxxx',
    helperText: 'أدخل رقم محفظة اتصالات كاش المكون من 11 رقماً (يبدأ بـ 011).',
  },
  {
    id: 'meeza',
    label: 'بطاقة ميزة (Meeza)',
    shortLabel: 'فيزا ميزة',
    description: 'البطاقات البنكية والمحلية المصرية ميزة (خصم أو مسبقة الدفع)',
    supportsTopUp: true,
    supportsPayout: true,
    placeholder: '5078 xxxx xxxx xxxx',
    helperText: 'أدخل رقم بطاقة ميزة (16 رقماً) أو رقم محفظة ميزة للشحن والسحب.',
  },
  {
    id: 'visa_card',
    label: 'فيزا / ماستركارد (Visa / Mastercard)',
    shortLabel: 'فيزا كارد',
    description: 'جميع بطاقات فيزا وماستركارد المحلية والدولية',
    supportsTopUp: true,
    supportsPayout: true,
    placeholder: '4xxx xxxx xxxx xxxx',
    helperText: 'يدعم بطاقات Visa و Mastercard للشحن والسحب المباشر.',
  },
];

export function getPaymentMethodMeta(id: PaymentMethodId): PaymentMethodMeta {
  return PAYMENT_METHODS.find((m) => m.id === id) ?? PAYMENT_METHODS[0];
}

export function normalizeDigits(raw: string): string {
  const arabicNums = '٠١٢٣٤٥٦٧٨٩';
  const converted = raw.replace(/[٠-٩]/g, (d) => String(arabicNums.indexOf(d)));
  return converted.replace(/[\s-]/g, '');
}

export function isValidPaymentMethod(val: unknown): val is PaymentMethodId {
  return (
    val === 'meeza' ||
    val === 'etisalat_cash' ||
    val === 'instapay' ||
    val === 'visa_card'
  );
}

export function coinsToPayoutEgp(coins: number): number {
  const safe = Math.max(0, Math.floor(coins));
  return Number((safe * EGP_PER_COIN_PAYOUT).toFixed(2));
}

export type ServerPayoutStatus = 'pending' | 'approved' | 'paid' | 'rejected';

export const PAYOUT_ALLOWED_TRANSITIONS: Record<
  ServerPayoutStatus,
  Array<'approved' | 'paid' | 'rejected'>
> = {
  pending: ['approved', 'rejected'],
  approved: ['paid', 'rejected'],
  paid: [],
  rejected: [],
};

export function canTransitionPayoutStatus(
  fromStatus: ServerPayoutStatus | 'pending_payout',
  toStatus: 'approved' | 'paid' | 'rejected'
): boolean {
  const normalizedFrom: ServerPayoutStatus =
    fromStatus === 'pending_payout' ? 'pending' : fromStatus;
  return PAYOUT_ALLOWED_TRANSITIONS[normalizedFrom].includes(toStatus);
}

export function validatePayoutAmount(
  rawAmount: unknown,
  availableCoins?: number
): { valid: boolean; amountCoins: number; error?: string } {
  const num = typeof rawAmount === 'number' ? rawAmount : Number(rawAmount);
  if (!Number.isFinite(num) || num <= 0) {
    return {
      valid: false,
      amountCoins: 0,
      error: 'أدخل مبلغ سحب موجباً أكبر من صفر.',
    };
  }
  if (!Number.isInteger(num)) {
    return {
      valid: false,
      amountCoins: 0,
      error: 'يجب أن يكون مبلغ السحب عدداً صحيحاً من العملات.',
    };
  }
  if (num < MIN_PAYOUT_COINS) {
    return {
      valid: false,
      amountCoins: 0,
      error: `الحد الأدنى لطلب السحب هو ${MIN_PAYOUT_COINS} عملة.`,
    };
  }
  if (num > 1_000_000) {
    return {
      valid: false,
      amountCoins: 0,
      error: 'الحد الأقصى لطلب السحب الواحد هو 1,000,000 عملة.',
    };
  }
  if (typeof availableCoins === 'number' && num > availableCoins) {
    return {
      valid: false,
      amountCoins: 0,
      error: 'الرصيد المتاح للسحب غير كافٍ.',
    };
  }
  return { valid: true, amountCoins: num };
}

export interface PaymentValidationResult {
  valid: boolean;
  maskedTarget: string;
  normalizedTarget: string;
  normalizedReceipt?: string;
  error?: string;
}

export function validateTransferReceipt(rawReceipt?: string): string | null {
  const arabicNums = '٠١٢٣٤٥٦٧٨٩';
  const normalized = (rawReceipt ?? '')
    .trim()
    .replace(/[٠-٩]/g, (d) => String(arabicNums.indexOf(d)))
    .replace(/\s+/g, '');
  if (!/^[a-zA-Z0-9._-]{4,40}$/.test(normalized)) {
    return null;
  }
  return normalized.toUpperCase();
}

export function validateCheckoutInput(input: {
  method: PaymentMethodId;
  accountOrCard: string;
  expiry?: string;
  cvv?: string;
  holderName?: string;
  transferReceipt?: string;
  requireReceipt?: boolean;
}): PaymentValidationResult {
  const clean = normalizeDigits(input.accountOrCard.trim());

  if (input.method === 'etisalat_cash') {
    if (!/^011\d{8}$/.test(clean)) {
      return {
        valid: false,
        maskedTarget: '',
        normalizedTarget: '',
        error: 'أدخل رقم محفظة اتصالات كاش صحيحاً (11 رقماً يبدأ بـ 011).',
      };
    }
    let normalizedReceipt: string | undefined;
    if (input.requireReceipt || (input.transferReceipt && input.transferReceipt.trim().length > 0)) {
      const parsedReceipt = validateTransferReceipt(input.transferReceipt);
      if (!parsedReceipt) {
        return {
          valid: false,
          maskedTarget: '',
          normalizedTarget: '',
          error: 'أدخل رقم إيصال / مرجع التحويل (4 أحرف أو أرقام على الأقل).',
        };
      }
      normalizedReceipt = parsedReceipt;
    }
    return {
      valid: true,
      normalizedTarget: clean,
      normalizedReceipt,
      maskedTarget: `اتصالات كاش ${clean.slice(0, 3)}••••${clean.slice(-3)}`,
    };
  }

  if (input.method === 'instapay') {
    const trimmed = input.accountOrCard.trim();
    const isIpa = /^[a-zA-Z0-9._-]{3,40}@instapay$/i.test(trimmed);
    const isPhone = /^01[0125]\d{8}$/.test(clean);
    if (!isIpa && !isPhone) {
      return {
        valid: false,
        maskedTarget: '',
        normalizedTarget: '',
        error: 'أدخل عنوان إنستا باي (مثل name@instapay) أو رقم هاتف مصري صحيح.',
      };
    }
    return {
      valid: true,
      normalizedTarget: isIpa ? trimmed.toLowerCase() : clean,
      maskedTarget: isIpa
        ? `InstaPay (${trimmed.toLowerCase()})`
        : `InstaPay (${clean.slice(0, 3)}••••${clean.slice(-3)})`,
    };
  }

  if (input.method === 'meeza' || input.method === 'visa_card') {
    if (!/^\d{16}$/.test(clean)) {
      return {
        valid: false,
        maskedTarget: '',
        normalizedTarget: '',
        error:
          input.method === 'meeza'
            ? 'أدخل رقم بطاقة ميزة المكون من 16 رقماً.'
            : 'أدخل رقم بطاقة الفيزا أو الماستركارد المكون من 16 رقماً.',
      };
    }
    const exp = normalizeDigits((input.expiry ?? '').trim());
    if (!/^(0[1-9]|1[0-2])\/?\d{2}$/.test(exp)) {
      return {
        valid: false,
        maskedTarget: '',
        normalizedTarget: '',
        error: 'أدخل تاريخ انتهاء البطاقة بصيغة MM/YY.',
      };
    }
    const cvvClean = normalizeDigits((input.cvv ?? '').trim());
    if (!/^\d{3,4}$/.test(cvvClean)) {
      return {
        valid: false,
        maskedTarget: '',
        normalizedTarget: '',
        error: 'أدخل رمز الأمان CVV المكون من 3 أو 4 أرقام.',
      };
    }
    const prefixLabel = input.method === 'meeza' ? 'ميزة' : clean.startsWith('5') ? 'Mastercard' : 'Visa';
    return {
      valid: true,
      normalizedTarget: clean,
      maskedTarget: `${prefixLabel} •••• ${clean.slice(-4)}`,
    };
  }

  return {
    valid: false,
    maskedTarget: '',
    normalizedTarget: '',
    error: 'وسيلة دفع غير مدعومة.',
  };
}

export function validatePayoutInput(input: {
  method: PaymentMethodId;
  destination: string;
  holderName?: string;
}): PaymentValidationResult {
  const raw = input.destination.trim();
  const clean = normalizeDigits(raw);

  if (input.method === 'etisalat_cash') {
    if (!/^011\d{8}$/.test(clean)) {
      return {
        valid: false,
        maskedTarget: '',
        normalizedTarget: '',
        error: 'أدخل رقم اتصالات كاش الصحيح للسحب (11 رقماً يبدأ بـ 011).',
      };
    }
    return {
      valid: true,
      normalizedTarget: clean,
      maskedTarget: `اتصالات كاش ${clean.slice(0, 3)}••••${clean.slice(-3)}`,
    };
  }

  if (input.method === 'instapay') {
    const isIpa = /^[a-zA-Z0-9._-]{3,40}@instapay$/i.test(raw);
    const isPhone = /^01[0125]\d{8}$/.test(clean);
    if (!isIpa && !isPhone) {
      return {
        valid: false,
        maskedTarget: '',
        normalizedTarget: '',
        error: 'أدخل عنوان إنستا باي (name@instapay) أو رقم الموبايل المرتبط.',
      };
    }
    return {
      valid: true,
      normalizedTarget: isIpa ? raw.toLowerCase() : clean,
      maskedTarget: isIpa
        ? `InstaPay (${raw.toLowerCase()})`
        : `InstaPay (${clean.slice(0, 3)}••••${clean.slice(-3)})`,
    };
  }

  if (input.method === 'meeza') {
    const isCard = /^\d{16}$/.test(clean);
    const isMobileWallet = /^01[0125]\d{8}$/.test(clean);
    if (!isCard && !isMobileWallet) {
      return {
        valid: false,
        maskedTarget: '',
        normalizedTarget: '',
        error: 'أدخل رقم بطاقة ميزة (16 رقماً) أو رقم محفظة ميزة (11 رقماً).',
      };
    }
    return {
      valid: true,
      normalizedTarget: clean,
      maskedTarget: isCard
        ? `بطاقة ميزة •••• ${clean.slice(-4)}`
        : `محفظة ميزة ${clean.slice(0, 3)}••••${clean.slice(-3)}`,
    };
  }

  if (input.method === 'visa_card') {
    if (!/^\d{16}$/.test(clean)) {
      return {
        valid: false,
        maskedTarget: '',
        normalizedTarget: '',
        error: 'أدخل رقم بطاقة فيزا أو ماستركارد الصحيح (16 رقماً).',
      };
    }
    const holder = (input.holderName ?? '').trim();
    if (holder.length < 2) {
      return {
        valid: false,
        maskedTarget: '',
        normalizedTarget: '',
        error: 'أدخل اسم صاحب البطاقة كما هو مكتوب عليها.',
      };
    }
    return {
      valid: true,
      normalizedTarget: clean,
      maskedTarget: `فيزا/ماستركارد •••• ${clean.slice(-4)}`,
    };
  }

  return {
    valid: false,
    maskedTarget: '',
    normalizedTarget: '',
    error: 'وسيلة السحب غير مدعومة.',
  };
}
