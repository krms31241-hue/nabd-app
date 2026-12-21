import type { LocaleId } from './translations.ts';

export interface PoliciesLocaleCopy {
  lastUpdated: string;
  intro: string;
  acceptedBadge: string;
  acceptBtn: string;
  tabTerms: string;
  tabPrivacy: string;
  tabEconomy: string;
  tabAccount: string;

  // Section 1: Terms & Community Guidelines
  eligibilityTitle: string;
  eligibilityBullets: [string, string];
  prohibitedTitle: string;
  prohibitedIntro: string;
  prohibitedItems: Array<{ title: string; desc: string }>;
  expressionTitle: string;
  expressionAllowed: string;
  redLineLabel: string;
  redLineBody: string;
  penaltiesTitle: string;
  colViolation: string;
  colStrike1: string;
  colStrike2: string;
  colStrike3: string;
  rowStandard: string;
  ban7Days: string;
  ban10Years: string;
  rowIslam: string;
  banInstant10Years: string;
  rowOpinion: string;
  allowedNoViolation: string;
  penaltyFootnotes: [string, string];

  // Section 2: Privacy & Permissions
  dataCollectedTitle: string;
  dataCollectedItems: Array<{ strong: string; body: string }>;
  permissionsTitle: string;
  permissionsIntro: string;
  permissions: Array<{ title: string; desc: string }>;
  rightsTitle: string;
  rightsBody: string;

  // Section 3: Economy 70/30 Net
  economyTitle: string;
  splitTitle: string;
  splitBody: string;
  manualTopupTitle: string;
  manualTopupBody: string;
  payoutTitle: string;
  payoutBullets: [string, string, string];
  promoteTitle: string;
  promoteBody: string;
  initiativeTitle: string;
  initiativeBody: string;

  // Section 4: Blocked Users & Delete Account
  blockedTitle: string;
  blockedEmpty: string;
  unblockBtn: string;
  mutedTitle: string;
  mutedEmpty: string;
  unmuteBtn: string;
  reportsTitle: string;
  reportsEmpty: string;
  statusTaken: string;
  statusDismissed: string;
  statusPending: string;
  deleteDesc: string;
  deleteConfirmPrompt: string;
  deleteConfirmBtn: string;
  cancelBtn: string;

  // Auth Consent Modal
  consentTitle: string;
  consentBullets: string[];
  consentAgreePrefix: string;
  consentAgreeLink: string;
  consentAgreeSuffix: string;
  consentContinue: string;
}

const ar: PoliciesLocaleCopy = {
  lastUpdated: 'آخر تحديث: ديسمبر 2026',
  intro: 'باستخدامك لتطبيق أو موقع «نبض | Nabd»، فإنك توافق على الالتزام الكامل بالشروط والإرشادات والخصوصية التالية.',
  acceptedBadge: 'تمت الموافقة على الشروط',
  acceptBtn: 'أوافق على الشروط والإرشادات',
  tabTerms: 'الشروط وإرشادات المجتمع',
  tabPrivacy: 'الخصوصية والأذونات',
  tabEconomy: 'سياسة الهدايا والمبادرات',
  tabAccount: 'المحظورون وحذف الحساب',

  eligibilityTitle: 'أولاً: الأهلية والعمر',
  eligibilityBullets: [
    'يجب ألا يقل عمر المستخدم عن 18 عاماً لاستخدام ميزات البث المباشر (LIVE)، إرسال أو استقبال الهدايا الافتراضية، الترويج، وطلب سحب الأرباح.',
    'يلتزم المستخدم بتقديم بيانات صحيحة عند إنشاء الحساب أو عند طلب سحب الأرباح.',
  ],
  prohibitedTitle: 'ثانياً: المحتوى المحظور تماماً',
  prohibitedIntro: 'يُمنع منعاً باتاً نشر أو بث أو مشاركة أي محتوى (فيديو، بث مباشر، غرف صوتية، صور، تعليقات، أو رسائل خاصة) يتضمن:',
  prohibitedItems: [
    {
      title: '1. العري والإيحاءات الجنسية',
      desc: 'أي شكل من أشكال العري، الإغراءات الجنسية، أو المحتوى الإباحي الصريح أو المبطّن.',
    },
    {
      title: '2. الألفاظ النابية والسب',
      desc: 'السب، القذف، الشتائم، أو اللغة السوقية المسيئة.',
    },
    {
      title: '3. الأسلحة والمخدرات',
      desc: 'استعراض أو ترويج أو بيع أو تعليم استخدام الأسلحة النارية والبيضاء، المخدرات، أو الأنشطة غير القانونية.',
    },
    {
      title: '4. الاحتيال أو الروابط المشبوهة',
      desc: 'انتحال الشخصية، النصب المالي، الروابط المشبوهة، أو الترويج لمنصات غير آمنة.',
    },
  ],
  expressionTitle: 'ثالثاً: حرية الرأي والتعبير والضوابط الدينية والوطنية',
  expressionAllowed: 'تكفل منصة «نبض» حرية الرأي والتعبير في الموضوعات السياسية والدينية والقضية الفلسطينية وغيرها من القضايا العامة، شريطة الالتزام بأدب الحوار وعدم وجود سب أو شتائم.',
  redLineLabel: 'خط أحمر:',
  redLineBody: 'يُمنع منعاً باتاً سب أو الإساءة للدين الإسلامي أو المقدسات بأي شكل من الأشكال، ويُعاقب هذا الانتهاك بحظر فوري لمدة 10 سنوات.',
  penaltiesTitle: 'رابعاً: نظام المخالفات والعقوبات (الحظر / Ban)',
  colViolation: 'نوع المخالفة',
  colStrike1: 'المرة الأولى',
  colStrike2: 'المرة الثانية',
  colStrike3: 'المرة الثالثة',
  rowStandard: 'المحتوى المحظور (عري، إغراءات، ألفاظ، أسلحة، مخدرات، احتيال)',
  ban7Days: 'حظر لمدة أسبوع (7 أيام)',
  ban10Years: 'حظر لمدة 10 سنوات',
  rowIslam: 'سب أو الإساءة للإسلام',
  banInstant10Years: 'حظر فوري لمدة 10 سنوات',
  rowOpinion: 'السياسة / الدين / القضية الفلسطينية (بأدب ودون سب)',
  allowedNoViolation: 'مسموح تماماً (لا توجد مخالفة)',
  penaltyFootnotes: [
    'يحتفظ فريق الإدارة بالحق في حذف المحتوى المخالف فوراً أو إنهاء غرفة البث المباشر دون إشعار مسبق.',
    'في حال الحظر الدائم (10 سنوات) بسبب مخالفة جسيمة، يُجمّد الرصيد المرتبط بالمحتوى المخالف لحين المراجعة الإدارية.',
  ],

  dataCollectedTitle: 'البيانات التي نجمعها',
  dataCollectedItems: [
    { strong: 'بيانات الحساب:', body: 'الاسم، اسم المستخدم، البريد الإلكتروني، الصورة الشخصية، واللغة المفضلة.' },
    { strong: 'المحتوى والتفاعل:', body: 'الفيديوهات، الصوتيات، التعليقات، الرسائل، وسجل البلاغات والأنشطة.' },
    { strong: 'البيانات المالية التشغيلية:', body: 'سجل الهدايا، طلبات الشحن اليدوي، وطلبات السحب (دون تخزين أرقام البطاقات البنكية أو CVV).' },
  ],
  permissionsTitle: 'الأذونات المطلوبة على الجهاز',
  permissionsIntro: 'يستخدم تطبيق «نبض» الأذونات التالية عند حاجتك للميزة المرتبطة بها فقط:',
  permissions: [
    { title: 'الكاميرا (Camera)', desc: 'لتصوير المقاطع القصيرة، القصص، وتشغيل البث المباشر (LIVE).' },
    { title: 'الميكروفون (Microphone)', desc: 'لتسجيل الصوت في الفيديوهات، الغرف الصوتية، والبث المباشر.' },
    { title: 'الوسائط والملفات (Storage / Media)', desc: 'لاختيار فيديوهات أو صور أو ملفات صوتية لرفعها أو لحفظ بطاقة QR.' },
    { title: 'الإشعارات (Notifications)', desc: 'لتنبيهك عند المتابعة، التعليقات، الرسائل، أو بدء بث مباشر.' },
    { title: 'الحافظة (Clipboard)', desc: 'عند الضغط على «نسخ الرابط» لمشاركة حسابك أو فيديو.' },
  ],
  rightsTitle: 'حقوق المستخدم وحذف الحساب',
  rightsBody: 'يحق لكل مستخدم تعديل بياناته أو حذف حسابه نهائياً في أي وقت من تبويب «المحظورون وحذف الحساب»، مع مسح البيانات الشخصية والاحتفاظ فقط بسجلات التدقيق المالي الضرورية لمنع الاحتيال.',

  economyTitle: 'سياسة الهدايا والأرباح والسحب (70 / 30 صافي)',
  splitTitle: 'توزيع الأرباح 70 / 30 من الصافي',
  splitBody: 'يحصل المبدع على 70% وتحتفظ المنصة بنسبة 30% من «الصافي القابل للتوزيع» بعد خصم رسوم بوابات الدفع والتحويلات المباشرة والاستردادات المؤكدة (Chargebacks).',
  manualTopupTitle: 'شحن اتصالات كاش (يدوي)',
  manualTopupBody: 'تبقى طلبات شحن اتصالات كاش بحالة pending_review حتى موافقة الإدارة، مع منع تكرار رقم الإيصال/العملية، ولا يُضاف الرصيد تلقائياً قبل التأكيد.',
  payoutTitle: 'سحب الأرباح وحجز الرصيد',
  payoutBullets: [
    'الحد الأدنى لطلب السحب هو 50 عملة (25 ج.م)، وعند الطلب يُحجز الرصيد مؤقتاً بحالة pending_payout لمنع السحب المكرر أو السالب.',
    'عند الرفض من الإدارة، يُعاد الرصيد تلقائياً مع تسجيل العملية في سجل التدقيق (Audit Log).',
    'تُراجع طلبات السحب والشحن اليدوي خلال 24 إلى 48 ساعة عمل.',
  ],
  promoteTitle: 'الترويج والإعلانات',
  promoteBody: 'تخضع باقات الترويج للضريبة المقررة (مثل 14% ضريبة القيمة المضافة)، دون تخزين أرقام البطاقات البنكية أو CVV داخل التطبيق.',
  initiativeTitle: 'مبادرة دعم فلسطين وغزة (تطوعية 100% — 0% رسوم)',
  initiativeBody: 'مبادرة دعم فلسطين وغزة تطوعية واختيارية بالكامل؛ لا تستلم منصة «نبض» أو تحتفظ بأي أموال تبرعات، ولا تفرض أي رسوم أو خصم من أرباح المبدعين (70/30 من الصافي)، ويقتصر دورها على التوجيه المباشر إلى القنوات الرسمية للجهات الإغاثية الفلسطينية المعتمدة داخل فلسطين، مع خضوع أي مساهمة للقوانين المعمول بها في بلد التشغيل.',

  blockedTitle: 'المستخدمون المحظورون',
  blockedEmpty: 'لا يوجد مستخدمون محظورون حالياً. يمكنك حظر أي حساب مزعج من زر الإبلاغ/الحظر.',
  unblockBtn: 'إلغاء الحظر',
  mutedTitle: 'الحسابات المكتومة',
  mutedEmpty: 'لا توجد حسابات مكتومة حالياً. يمكنك كتم أي حساب من التعليقات أو الرسائل أو زر الإبلاغ.',
  unmuteBtn: 'إلغاء الكتم',
  reportsTitle: 'سجل البلاغات',
  reportsEmpty: 'لم يتم تقديم أي بلاغات.',
  statusTaken: 'تم اتخاذ إجراء',
  statusDismissed: 'مسموح / مرفوض',
  statusPending: 'قيد المراجعة',
  deleteDesc: 'يؤدي حذف الحساب إلى مسح بياناتك الشخصية من هذا الجهاز مع الإبقاء فقط على سجل التدقيق المالي الضروري لمنع الاحتيال.',
  deleteConfirmPrompt: 'للتأكيد النهائي اكتب «حذف» أو DELETE:',
  deleteConfirmBtn: 'تأكيد حذف الحساب نهائياً',
  cancelBtn: 'إلغاء',

  consentTitle: 'التسجيل والسياسات والأمان',
  consentBullets: [
    'العمر الأدنى 18+ لاستخدام البث المباشر (LIVE)، الهدايا (70/30 من الصافي بعد الرسوم)، الترويج، والسحب.',
    'حظر تام للعري، الألفاظ النابية، الأسلحة، المخدرات، والاحتيال (7 أيام ← 7 أيام ← 10 سنوات).',
    'خط أحمر: سب أو الإساءة للإسلام يعاقب بحظر فوري لمدة 10 سنوات.',
    'مسموح تماماً: حرية الرأي في السياسة والدين والقضية الفلسطينية بدون سب أو شتائم.',
    'تُطلب الأذونات (الكاميرا، الميكروفون، الوسائط، الإشعارات، الحافظة) عند الحاجة فقط، ويمكنك حذف الحساب في أي وقت.',
  ],
  consentAgreePrefix: 'أوافق على ',
  consentAgreeLink: 'شروط الاستخدام وسياسة الخصوصية والأمان',
  consentAgreeSuffix: ' وأؤكد التزامي بإرشادات مجتمع «نبض».',
  consentContinue: 'متابعة تسجيل الدخول بجوجل',
};

const en: PoliciesLocaleCopy = {
  lastUpdated: 'Last updated: December 2026',
  intro: 'By using the Nabd app or website, you agree to comply fully with the following terms, community guidelines, and privacy policies.',
  acceptedBadge: 'Terms Accepted',
  acceptBtn: 'I Agree to the Terms',
  tabTerms: 'Terms & Guidelines',
  tabPrivacy: 'Privacy & Permissions',
  tabEconomy: 'Gifts & Initiatives Policy',
  tabAccount: 'Blocked & Delete Account',

  eligibilityTitle: '1. Eligibility & Age Requirement',
  eligibilityBullets: [
    'You must be at least 18 years old to use LIVE streaming, send or receive virtual gifts, promote content, or request payouts.',
    'Users must provide accurate information when creating an account or requesting earnings withdrawals.',
  ],
  prohibitedTitle: '2. Strictly Prohibited Content',
  prohibitedIntro: 'Publishing, streaming, or sharing any content (video, LIVE, audio rooms, images, comments, or DMs) containing the following is strictly prohibited:',
  prohibitedItems: [
    {
      title: '1. Nudity & Sexual Content',
      desc: 'Any form of nudity, sexual solicitation, or explicit/implied adult content.',
    },
    {
      title: '2. Profanity & Abuse',
      desc: 'Insults, defamation, cursing, or abusive offensive language.',
    },
    {
      title: '3. Weapons & Drugs',
      desc: 'Displaying, promoting, selling, or instructing on weapons, narcotics, or illegal activities.',
    },
    {
      title: '4. Fraud & Suspicious Links',
      desc: 'Impersonation, financial scams, phishing links, or promoting unsafe platforms.',
    },
  ],
  expressionTitle: '3. Freedom of Expression & Religious Respect',
  expressionAllowed: 'Nabd protects respectful freedom of expression on politics, religion, the Palestinian cause, and public affairs—provided there are no insults or profanity.',
  redLineLabel: 'Red Line:',
  redLineBody: 'Insulting or defaming Islam or sacred symbols in any form is strictly prohibited and results in an immediate 10-year ban.',
  penaltiesTitle: '4. Enforcement & Ban Escalation',
  colViolation: 'Violation Type',
  colStrike1: '1st Offense',
  colStrike2: '2nd Offense',
  colStrike3: '3rd Offense',
  rowStandard: 'Prohibited content (nudity, profanity, weapons, drugs, fraud)',
  ban7Days: '7-day ban (1 week)',
  ban10Years: '10-year ban',
  rowIslam: 'Insulting or defaming Islam',
  banInstant10Years: 'Immediate 10-year ban',
  rowOpinion: 'Politics / Religion / Palestinian cause (respectful, no abuse)',
  allowedNoViolation: 'Fully Allowed (no violation)',
  penaltyFootnotes: [
    'Administrators may immediately remove violating content or end a LIVE room without prior notice.',
    'For severe 10-year bans, earnings linked to violating content may be frozen pending administrative review.',
  ],

  dataCollectedTitle: 'Data We Collect',
  dataCollectedItems: [
    { strong: 'Account info:', body: 'Name, handle, email, profile photo, and preferred language.' },
    { strong: 'Content & activity:', body: 'Videos, audio tracks, comments, messages, reports, and activity history.' },
    { strong: 'Operational finance records:', body: 'Gift history, manual top-up orders, and payout records (never raw card numbers or CVV).' },
  ],
  permissionsTitle: 'Device Permissions',
  permissionsIntro: 'Nabd requests the following permissions only when you use the related feature:',
  permissions: [
    { title: 'Camera', desc: 'To record reels, stories, and stream LIVE video.' },
    { title: 'Microphone', desc: 'To record audio in videos, audio rooms, and LIVE streams.' },
    { title: 'Media / Files (Storage)', desc: 'To pick videos, images, or audio files to upload, or save your QR card.' },
    { title: 'Notifications', desc: 'To notify you about follows, comments, DMs, or creators going LIVE.' },
    { title: 'Clipboard', desc: 'Only when you tap Copy Link to share a profile or reel.' },
  ],
  rightsTitle: 'Your Rights & Account Deletion',
  rightsBody: 'You may update your info or permanently delete your account anytime from the Blocked & Delete Account tab. Personal data is wiped while retaining only essential financial audit logs to prevent fraud.',

  economyTitle: 'Gifts, Earnings & Payout Policy (70 / 30 Net)',
  splitTitle: '70 / 30 Distributable Net Split',
  splitBody: 'Creators receive 70% and Nabd retains 30% of Distributable Net (after payment gateway fees, direct transfer fees, and confirmed chargebacks).',
  manualTopupTitle: 'Manual Etisalat Cash Top-Ups',
  manualTopupBody: 'Etisalat Cash top-up orders remain pending_review until approved by an admin. Duplicate receipt/transaction numbers are blocked, and coins are never credited before verification.',
  payoutTitle: 'Payouts & Balance Reservation',
  payoutBullets: [
    'Minimum payout is 50 coins (25 EGP). Funds are reserved under pending_payout to prevent duplicate or negative withdrawals.',
    'If rejected by admin, reserved balance is refunded automatically and recorded in the Audit Log.',
    'Payout and manual top-up requests are reviewed within 24–48 business hours.',
  ],
  promoteTitle: 'Promotions & Ads',
  promoteBody: 'Promotion packages apply applicable taxes (e.g., 14% VAT). No raw bank card numbers or CVV codes are accepted or stored.',
  initiativeTitle: 'Palestine & Gaza Support Initiative (100% Voluntary — 0% Fees)',
  initiativeBody: 'The Palestine & Gaza Support Initiative is completely voluntary and opt-in. Nabd never receives, collects, or holds donation funds, charges 0% fees, and makes zero deductions from creator earnings (70/30 net). It only redirects users directly to verified official Palestinian relief channels inside Palestine, and any voluntary contribution remains subject to applicable laws in the operating country.',

  blockedTitle: 'Blocked Users',
  blockedEmpty: 'No blocked users yet. You can block any account from the Report/Block button.',
  unblockBtn: 'Unblock',
  mutedTitle: 'Muted Users',
  mutedEmpty: 'No muted users yet. You can mute any account from messages or the Report dialog.',
  unmuteBtn: 'Unmute',
  reportsTitle: 'Reports Log',
  reportsEmpty: 'No reports submitted.',
  statusTaken: 'Action Taken',
  statusDismissed: 'Allowed / Dismissed',
  statusPending: 'Pending Review',
  deleteDesc: 'Deleting your account removes your personal data from this device while preserving only essential financial audit records to prevent fraud.',
  deleteConfirmPrompt: 'Type "DELETE" or "حذف" to confirm permanently:',
  deleteConfirmBtn: 'Permanently Delete Account',
  cancelBtn: 'Cancel',

  consentTitle: 'Sign-In, Policies & Safety',
  consentBullets: [
    'Minimum age 18+ for LIVE streaming, 70/30 net gifts, promotions, and payouts.',
    'Zero tolerance for nudity, profanity, weapons, drugs, or scams (7d -> 7d -> 10y).',
    'Red Line: Insulting Islam results in an immediate 10-year ban.',
    'Allowed: Respectful opinions on politics, religion, and the Palestinian cause with no insults.',
    'Camera, mic, media, notifications, and clipboard are requested only when needed. Delete your account anytime.',
  ],
  consentAgreePrefix: 'I agree to the ',
  consentAgreeLink: 'Terms of Use, Privacy & Safety Policy',
  consentAgreeSuffix: ' and Nabd community guidelines.',
  consentContinue: 'Continue with Google',
};

const fr: PoliciesLocaleCopy = {
  lastUpdated: 'Dernière mise à jour : décembre 2026',
  intro: 'En utilisant l’application ou le site Nabd, vous acceptez de respecter intégralement les conditions, règles de la communauté et la politique de confidentialité ci-dessous.',
  acceptedBadge: 'Conditions acceptées',
  acceptBtn: 'J’accepte les conditions',
  tabTerms: 'Conditions & Règles',
  tabPrivacy: 'Confidentialité & Accès',
  tabEconomy: 'Cadeaux & Initiatives',
  tabAccount: 'Bloqués & Suppression',

  eligibilityTitle: '1. Éligibilité et âge minimum',
  eligibilityBullets: [
    'Vous devez avoir au moins 18 ans pour utiliser le LIVE, envoyer ou recevoir des cadeaux, promouvoir du contenu ou retirer des gains.',
    'Les utilisateurs doivent fournir des informations exactes lors de l’inscription ou d’un retrait.',
  ],
  prohibitedTitle: '2. Contenu strictement interdit',
  prohibitedIntro: 'Il est strictement interdit de publier, diffuser ou partager tout contenu (vidéo, LIVE, salon audio, commentaire, message) contenant :',
  prohibitedItems: [
    {
      title: '1. Nudité et contenu sexuel',
      desc: 'Toute forme de nudité, sollicitation sexuelle ou contenu explicite.',
    },
    {
      title: '2. Vulgarité et insultes',
      desc: 'Insultes, diffamation, injures ou langage offensant.',
    },
    {
      title: '3. Armes et drogues',
      desc: 'Présentation, vente ou promotion d’armes, de stupéfiants ou d’activités illégales.',
    },
    {
      title: '4. Fraude et liens suspects',
      desc: 'Usurpation d’identité, arnaques financières ou liens malveillants.',
    },
  ],
  expressionTitle: '3. Liberté d’expression et respect religieux',
  expressionAllowed: 'Nabd garantit la liberté d’expression respectueuse sur la politique, la religion et la cause palestinienne, sans insultes ni propos abusifs.',
  redLineLabel: 'Ligne rouge :',
  redLineBody: 'Toute insulte ou offense envers l’islam ou les symboles sacrés entraîne un bannissement immédiat de 10 ans.',
  penaltiesTitle: '4. Sanctions et bannissements',
  colViolation: 'Type d’infraction',
  colStrike1: '1re fois',
  colStrike2: '2e fois',
  colStrike3: '3e fois',
  rowStandard: 'Contenu interdit (nudité, insultes, armes, drogues, fraude)',
  ban7Days: 'Suspension de 7 jours',
  ban10Years: 'Bannissement de 10 ans',
  rowIslam: 'Insulte envers l’islam',
  banInstant10Years: 'Bannissement immédiat de 10 ans',
  rowOpinion: 'Politique / Religion / Palestine (avec respect, sans insultes)',
  allowedNoViolation: 'Totalement autorisé (aucune infraction)',
  penaltyFootnotes: [
    'L’administration peut supprimer immédiatement un contenu interdit ou fermer un LIVE sans préavis.',
    'En cas de bannissement de 10 ans, les gains liés à l’infraction peuvent être gelés pour examen.',
  ],

  dataCollectedTitle: 'Données collectées',
  dataCollectedItems: [
    { strong: 'Compte :', body: 'Nom, identifiant, e-mail, photo et langue préférée.' },
    { strong: 'Contenu et activité :', body: 'Vidéos, sons, commentaires, messages et signalements.' },
    { strong: 'Données financières opérationnelles :', body: 'Historique des cadeaux, recharges manuelles et retraits (aucun numéro de carte ou CVV stocké).' },
  ],
  permissionsTitle: 'Autorisations de l’appareil',
  permissionsIntro: 'Nabd demande ces autorisations uniquement lorsque vous utilisez la fonctionnalité concernée :',
  permissions: [
    { title: 'Caméra', desc: 'Pour filmer des clips, des stories et diffuser en LIVE.' },
    { title: 'Microphone', desc: 'Pour enregistrer le son dans les vidéos, salons audio et LIVE.' },
    { title: 'Médias / Fichiers', desc: 'Pour importer des médias ou enregistrer votre carte QR.' },
    { title: 'Notifications', desc: 'Pour recevoir les alertes de suivis, commentaires, messages et LIVE.' },
    { title: 'Presse-papiers', desc: 'Uniquement lorsque vous copiez un lien de partage.' },
  ],
  rightsTitle: 'Droits et suppression du compte',
  rightsBody: 'Vous pouvez supprimer définitivement votre compte à tout moment depuis l’onglet Bloqués & Suppression ; vos données personnelles sont effacées tout en conservant les journaux d’audit financier nécessaires.',

  economyTitle: 'Politique Cadeaux, Revenus & Retraits (70 / 30 net)',
  splitTitle: 'Partage 70 / 30 du net distribuable',
  splitBody: 'Le créateur perçoit 70 % et la plateforme conserve 30 % du net distribuable (après frais de paiement, transfert et rétrofacturations confirmées).',
  manualTopupTitle: 'Recharge Etisalat Cash (manuelle)',
  manualTopupBody: 'Les commandes restent en statut pending_review jusqu’à validation par l’administration, avec blocage des numéros de reçu en double.',
  payoutTitle: 'Retraits et réservation du solde',
  payoutBullets: [
    'Le retrait minimum est de 50 pièces (25 EGP). Chaque demande réserve le solde en pending_payout pour éviter les doublons.',
    'En cas de refus, le montant est remboursé automatiquement avec une entrée dans le journal d’audit.',
    'Délai de vérification des retraits et recharges : 24 à 48 heures ouvrées.',
  ],
  promoteTitle: 'Promotion et publicités',
  promoteBody: 'La TVA applicable (ex. 14 %) est ajoutée aux campagnes. Aucun numéro de carte ni CVV n’est conservé.',
  initiativeTitle: 'Initiative de soutien à la Palestine et Gaza (100 % volontaire — 0 % frais)',
  initiativeBody: 'L’initiative est entièrement volontaire et facultative. Nabd ne reçoit ni ne conserve aucun fonds de don, applique 0 % de frais et ne prélève rien sur les revenus créateurs (70/30 net). Toute contribution directe auprès des organisations palestiniennes officielles reste soumise aux lois applicables dans le pays d’exploitation.',

  blockedTitle: 'Utilisateurs bloqués',
  blockedEmpty: 'Aucun utilisateur bloqué pour le moment.',
  unblockBtn: 'Débloquer',
  mutedTitle: 'Comptes mis en sourdine',
  mutedEmpty: 'Aucun compte mis en sourdine pour le moment.',
  unmuteBtn: 'Réactiver',
  reportsTitle: 'Signalements',
  reportsEmpty: 'Aucun signalement enregistré.',
  statusTaken: 'Action appliquée',
  statusDismissed: 'Autorisé / Rejeté',
  statusPending: 'En attente',
  deleteDesc: 'La suppression efface vos données personnelles de cet appareil tout en conservant uniquement les journaux d’audit financier nécessaires.',
  deleteConfirmPrompt: 'Tapez « DELETE » ou « حذف » pour confirmer :',
  deleteConfirmBtn: 'Supprimer définitivement le compte',
  cancelBtn: 'Annuler',

  consentTitle: 'Inscription, Politiques & Sécurité',
  consentBullets: [
    'Âge minimum 18+ pour le LIVE, les cadeaux 70/30 net, la promotion et les retraits.',
    'Contenu interdit (nudité, insultes, armes, drogues, fraude) : 7j -> 7j -> 10 ans.',
    'Ligne rouge : insulter l’islam entraîne un bannissement immédiat de 10 ans.',
    'Autorisé : opinions respectueuses sur la politique, la religion et la Palestine sans insultes.',
    'Autorisations demandées uniquement au besoin. Suppression de compte possible à tout moment.',
  ],
  consentAgreePrefix: 'J’accepte les ',
  consentAgreeLink: 'Conditions d’utilisation et la Politique de confidentialité',
  consentAgreeSuffix: ' de Nabd.',
  consentContinue: 'Continuer avec Google',
};

const es: PoliciesLocaleCopy = {
  lastUpdated: 'Última actualización: diciembre de 2026',
  intro: 'Al usar la aplicación o el sitio web de Nabd, aceptas cumplir plenamente los siguientes términos, normas de la comunidad y política de privacidad.',
  acceptedBadge: 'Términos aceptados',
  acceptBtn: 'Acepto los términos',
  tabTerms: 'Términos y Normas',
  tabPrivacy: 'Privacidad y Permisos',
  tabEconomy: 'Regalos e Iniciativas',
  tabAccount: 'Bloqueados y Cuenta',

  eligibilityTitle: '1. Elegibilidad y edad mínima',
  eligibilityBullets: [
    'Debes tener al menos 18 años para usar transmisiones LIVE, enviar o recibir regalos, promocionar o retirar ganancias.',
    'Los usuarios deben proporcionar datos verdaderos al registrarse o solicitar retiros.',
  ],
  prohibitedTitle: '2. Contenido estrictamente prohibido',
  prohibitedIntro: 'Está prohibido publicar, transmitir o compartir contenido (video, LIVE, salas de audio, comentarios o mensajes) que incluya:',
  prohibitedItems: [
    {
      title: '1. Desnudez y contenido sexual',
      desc: 'Cualquier forma de desnudez, insinuaciones sexuales o contenido explícito.',
    },
    {
      title: '2. Lenguaje ofensivo e insultos',
      desc: 'Insultos, difamación, groserías o lenguaje abusivo.',
    },
    {
      title: '3. Armas y drogas',
      desc: 'Mostrar, vender o promover armas, drogas o actividades ilegales.',
    },
    {
      title: '4. Fraude y enlaces sospechosos',
      desc: 'Suplantación de identidad, estafas financieras o enlaces maliciosos.',
    },
  ],
  expressionTitle: '3. Libertad de expresión y respeto religioso',
  expressionAllowed: 'Nabd protege la libertad de expresión respetuosa sobre política, religión y la causa palestina, sin insultos ni groserías.',
  redLineLabel: 'Línea roja:',
  redLineBody: 'Insultar u ofender al islam o los símbolos sagrados conlleva una expulsión inmediata de 10 años.',
  penaltiesTitle: '4. Sanciones y bloqueos',
  colViolation: 'Tipo de infracción',
  colStrike1: '1.ª vez',
  colStrike2: '2.ª vez',
  colStrike3: '3.ª vez',
  rowStandard: 'Contenido prohibido (desnudez, insultos, armas, drogas, fraude)',
  ban7Days: 'Suspensión de 7 días',
  ban10Years: 'Expulsión de 10 años',
  rowIslam: 'Insulto al islam',
  banInstant10Years: 'Expulsión inmediata de 10 años',
  rowOpinion: 'Política / Religión / Palestina (con respeto, sin insultos)',
  allowedNoViolation: 'Totalmente permitido (sin infracción)',
  penaltyFootnotes: [
    'La administración puede eliminar de inmediato contenido infractor o cerrar un LIVE sin previo aviso.',
    'En expulsiones de 10 años, las ganancias asociadas pueden congelarse para revisión.',
  ],

  dataCollectedTitle: 'Datos que recopilamos',
  dataCollectedItems: [
    { strong: 'Cuenta:', body: 'Nombre, usuario, correo electrónico, foto e idioma preferido.' },
    { strong: 'Contenido y actividad:', body: 'Videos, audios, comentarios, mensajes y reportes.' },
    { strong: 'Datos financieros operativos:', body: 'Historial de regalos, recargas manuales y retiros (sin guardar números de tarjeta ni CVV).' },
  ],
  permissionsTitle: 'Permisos del dispositivo',
  permissionsIntro: 'Nabd solicita estos permisos únicamente cuando usas la función correspondiente:',
  permissions: [
    { title: 'Cámara', desc: 'Para grabar videos, historias y transmitir LIVE.' },
    { title: 'Micrófono', desc: 'Para grabar audio en videos, salas de audio y LIVE.' },
    { title: 'Archivos / Multimedia', desc: 'Para elegir videos, fotos o audios y guardar tu tarjeta QR.' },
    { title: 'Notificaciones', desc: 'Para avisarte sobre seguidores, comentarios, mensajes y LIVE.' },
    { title: 'Portapapeles', desc: 'Solo cuando pulsas Copiar enlace para compartir.' },
  ],
  rightsTitle: 'Derechos y eliminación de cuenta',
  rightsBody: 'Puedes eliminar tu cuenta definitivamente en cualquier momento desde la pestaña Bloqueados y Cuenta; tus datos personales se borran conservando solo los registros de auditoría financiera necesarios.',

  economyTitle: 'Política de Regalos, Ganancias y Retiros (70 / 30 neto)',
  splitTitle: 'Reparto 70 / 30 del neto distribuible',
  splitBody: 'El creador recibe el 70% y la plataforma retiene el 30% del neto distribuible (tras comisiones de pasarela, transferencias directas y contracargos confirmados).',
  manualTopupTitle: 'Recargas Etisalat Cash (manual)',
  manualTopupBody: 'Los pedidos permanecen en pending_review hasta su aprobación por administración, con bloqueo de comprobantes/transacciones duplicadas.',
  payoutTitle: 'Retiros y reserva de saldo',
  payoutBullets: [
    'El retiro mínimo es de 50 monedas (25 EGP). El saldo se reserva como pending_payout para evitar duplicados.',
    'Si se rechaza, se reembolsa automáticamente y se registra en el registro de auditoría.',
    'Los retiros y recargas manuales se revisan en 24 a 48 horas hábiles.',
  ],
  promoteTitle: 'Promoción y anuncios',
  promoteBody: 'Los paquetes incluyen impuestos aplicables (como 14% IVA). No se guardan números de tarjeta ni CVV.',
  initiativeTitle: 'Iniciativa de apoyo a Palestina y Gaza (100% voluntaria — 0% comisiones)',
  initiativeBody: 'La iniciativa es completamente voluntaria y opcional. Nabd no recibe ni conserva fondos de donaciones, aplica 0% de comisiones y no descuenta nada de las ganancias de los creadores (70/30 neto). Cualquier contribución directa a canales oficiales palestinos está sujeta a las leyes aplicables en el país de operación.',

  blockedTitle: 'Usuarios bloqueados',
  blockedEmpty: 'No hay usuarios bloqueados actualmente.',
  unblockBtn: 'Desbloquear',
  mutedTitle: 'Usuarios silenciados',
  mutedEmpty: 'No hay usuarios silenciados actualmente.',
  unmuteBtn: 'Reactivar',
  reportsTitle: 'Historial de reportes',
  reportsEmpty: 'No hay reportes enviados.',
  statusTaken: 'Acción aplicada',
  statusDismissed: 'Permitido / Rechazado',
  statusPending: 'En revisión',
  deleteDesc: 'Eliminar tu cuenta borra tus datos personales de este dispositivo conservando únicamente los registros de auditoría financiera necesarios.',
  deleteConfirmPrompt: 'Escribe "DELETE" o "حذف" para confirmar:',
  deleteConfirmBtn: 'Eliminar cuenta definitivamente',
  cancelBtn: 'Cancelar',

  consentTitle: 'Registro, Políticas y Seguridad',
  consentBullets: [
    'Edad mínima 18+ para LIVE, regalos 70/30 neto, promoción y retiros.',
    'Prohibido desnudez, insultos, armas, drogas y fraude (7d -> 7d -> 10 años).',
    'Línea roja: insultar al islam conlleva expulsión inmediata de 10 años.',
    'Permitido: opiniones respetuosas sobre política, religión y Palestina sin insultos.',
    'Permisos solicitados solo cuando hacen falta. Puedes eliminar tu cuenta en cualquier momento.',
  ],
  consentAgreePrefix: 'Acepto los ',
  consentAgreeLink: 'Términos de uso y la Política de privacidad y seguridad',
  consentAgreeSuffix: ' de Nabd.',
  consentContinue: 'Continuar con Google',
};

export const POLICIES_CONTENT: Record<LocaleId, PoliciesLocaleCopy> = {
  ar,
  en,
  fr,
  es,
};
