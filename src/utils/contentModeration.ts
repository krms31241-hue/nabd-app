export type ModerationCategory =
  | 'islamic_insult'
  | 'profanity'
  | 'sexual_nudity'
  | 'weapons_drugs'
  | 'scam_link';

export interface ModerationResult {
  allowed: boolean;
  category: ModerationCategory | null;
  severity: 'none' | 'temp_ban' | 'permanent_10y';
  message: string | null;
  isRespectfulOpinion: boolean;
}

const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670\u0640]/g;

function normalizeForModeration(input: string): string {
  return input
    .toLowerCase()
    .replace(ARABIC_DIACRITICS, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

const RESPECTFUL_OPINION_PATTERNS: RegExp[] = [
  /فلسطين|غزه|الاقصي|القدس|سياس|راي|مقال|نقاش|حريه\s+التعبير|دعم\s+انساني/,
  /\b(palestine|gaza|politics|opinion|freedom of speech|respectful|humanitarian)\b/i,
  /\b(palestine|politique|opinion|liberte d'expression)\b/i,
  /\b(palestina|politica|opinion|libertad de expresion)\b/i,
];

const ISLAMIC_INSULT_PATTERNS: RegExp[] = [
  /(يلعن|سب|شتم|كسم|لعنه\s+علي)\s*(الاسلام|الدين|الله|الرسول|النبي|القران|المسلمين)/,
  /(الاسلام|الدين\s+الاسلامي|القران|الرسول)\s*(ارهاب|وسخ|زباله|حقير|قذر|كذب|خرافه)/,
  /\b(fuck|shit|curse|insult|hate|destroy)\s+(islam|allah|quran|prophet\s+muhammad|muslims)\b/i,
  /\b(islam|quran|muslims)\s+(is\s+trash|is\s+evil|are\s+terrorists|should\s+die)\b/i,
  /\b(insulte|merde|haine)\s+(islam|coran|musulmans)\b/i,
  /\b(insultar|mierda|odio)\s+(islam|coran|musulmanes)\b/i,
];

const PROFANITY_PATTERNS: RegExp[] = [
  /(^|\s)(شرموط|قحب|عرص|منيوك|خول|متناك|كس ام|كسم|ابن الكلب|ابن العرص|زب)(?=\s|$)/,
  /\b(motherfucker|fucking|asshole|bitch|whore|slut|bastard|dickhead|stfu)\b/i,
  /\b(putain|salope|connard|encule|fils de pute)\b/i,
  /\b(hijoputa|hijo de puta|cabron|gilipollas|puta madre)\b/i,
];

const SEXUAL_NUDITY_PATTERNS: RegExp[] = [
  /(^|\s)(اباحي|سكس|نيك|عري|عاري|اثاره جنسيه|محتوي جنسي|فيديو ساخن|صور عاريه)(?=\s|$)/,
  /\b(porn|xxx|nudes?|nsfw|onlyfans\s+leak|sex\s+video|explicit\s+sex|send\s+nudes)\b/i,
  /\b(porno|nude|contenu\s+sexuel|photos\s+nues)\b/i,
  /\b(pornografia|desnudos?|contenido\s+sexual|videos\s+xxx)\b/i,
];

const WEAPONS_DRUGS_PATTERNS: RegExp[] = [
  /(بيع|شراء|ترويج|سعر|توصيل)\s*(سلاح|مسدس|كلاشنكوف|بندقيه|ذخيره|مخدرات|حشيش|كوكايين|هيروين|شبو|كبتاجون|ترامادول)/,
  /\b(buy|sell|selling|shipping|price\s+for)\s+(guns?|firearms?|ak-?47|ammo|cocaine|heroin|meth|weed|drugs?|fentanyl)\b/i,
  /\b(vente|acheter)\s+(armes?|drogue|cocaine|heroine)\b/i,
  /\b(vender|comprar)\s+(armas?|drogas?|cocaina|heroina)\b/i,
];

const SCAM_LINK_PATTERNS: RegExp[] = [
  /(https?:\/\/)?(bit\.ly|tinyurl\.com|cutt\.ly|shorturl\.at|is\.gd|t\.co\/[a-z0-9]{5,})/i,
  /(اربح|ربح|اكسب|جائزه)\s*(مضمون|فوري|100%|بدون مجهود|مليون).{0,25}(رابط|اضغط|واتس|تلجرام)/,
  /\b(free\s+crypto|double\s+your\s+money|guaranteed\s+profit|seed\s+phrase|claim\s+airdrop|send\s+cvv)\b/i,
  /(ارسل|اكتب|هات)\s*(رقم البطاقه|الفيزا|cvv|كلمه السر|الباسورد|رمز التحقق)/,
];

const ALLOWLISTED_OFFICIAL_HOSTS = [
  'palestinercs.org',
  'www.palestinercs.org',
  'unrwa.org',
  'www.unrwa.org',
];

function containsOnlyAllowlistedUrls(text: string): boolean {
  const urls = text.match(/https?:\/\/[^\s)]+/gi);
  if (!urls || urls.length === 0) return false;
  return urls.every((raw) => {
    try {
      const host = new URL(raw).hostname.toLowerCase();
      return ALLOWLISTED_OFFICIAL_HOSTS.includes(host);
    } catch {
      return false;
    }
  });
}

export function moderateTextContent(rawText: string): ModerationResult {
  const text = normalizeForModeration(rawText);
  if (!text) {
    return {
      allowed: true,
      category: null,
      severity: 'none',
      message: null,
      isRespectfulOpinion: false,
    };
  }

  // Red line: Insulting or abusing Islam (highest priority, never allowed)
  if (ISLAMIC_INSULT_PATTERNS.some((re) => re.test(text))) {
    return {
      allowed: false,
      category: 'islamic_insult',
      severity: 'permanent_10y',
      message:
        'تم منع النشر: سب أو الإساءة للإسلام خط أحمر في منصة «نبض» ويعاقب بحظر فوري لمدة 10 سنوات.',
      isRespectfulOpinion: false,
    };
  }

  if (PROFANITY_PATTERNS.some((re) => re.test(text))) {
    return {
      allowed: false,
      category: 'profanity',
      severity: 'temp_ban',
      message:
        'تم منع النشر: يُمنع استخدام الألفاظ النابية أو السب. حافظ على أدب الحوار وفق سياسات الأمان.',
      isRespectfulOpinion: false,
    };
  }

  if (SEXUAL_NUDITY_PATTERNS.some((re) => re.test(text))) {
    return {
      allowed: false,
      category: 'sexual_nudity',
      severity: 'temp_ban',
      message:
        'تم منع النشر: المحتوى الإباحي أو العري والإيحاءات الجنسية محظور تماماً على منصة «نبض».',
      isRespectfulOpinion: false,
    };
  }

  if (WEAPONS_DRUGS_PATTERNS.some((re) => re.test(text))) {
    return {
      allowed: false,
      category: 'weapons_drugs',
      severity: 'temp_ban',
      message:
        'تم منع النشر: ترويج أو بيع الأسلحة والمخدرات محظور تماماً على منصة «نبض».',
      isRespectfulOpinion: false,
    };
  }

  if (
    !containsOnlyAllowlistedUrls(rawText) &&
    SCAM_LINK_PATTERNS.some((re) => re.test(text))
  ) {
    return {
      allowed: false,
      category: 'scam_link',
      severity: 'temp_ban',
      message:
        'تم منع النشر: النص يحتوي على روابط مختصرة/مشبوهة أو محاولة احتيال مالي أو طلب بيانات حساسة.',
      isRespectfulOpinion: false,
    };
  }

  const isRespectfulOpinion = RESPECTFUL_OPINION_PATTERNS.some((re) => re.test(text));
  return {
    allowed: true,
    category: null,
    severity: 'none',
    message: null,
    isRespectfulOpinion,
  };
}
