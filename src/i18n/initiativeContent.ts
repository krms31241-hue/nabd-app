import type { LocaleId } from './translations.ts';

export interface InitiativeLocaleCopy {
  title: string;
  subtitle: string;
  zeroFeeBadge: string;
  optInBadge: string;
  demoPreviewBadge: string;
  liveDirectBadge: string;
  transparencyNotice: string;
  demoPreviewNote: string;
  livePaymentNote: string;
  visitOfficialBtn: string;
  previewDisabledBtn: string;
  noActiveOrgs: string;
  adminOnlyNotice: string;
  compactLinkLabel: string;
  badgeLabel: string;
  profileToggleTitle: string;
  profileToggleDesc: string;
  closeBtn: string;
  policyLinkLabel: string;
  adminTabShortLabel: string;

  // Free Launch Mode
  freeLaunchTitle: string;
  freeLaunchNotice: string;
  freeLaunchGiftsLabel: string;
  freeLaunchSendBtn: string;
  freeLaunchPointsUnit: string;
  freeLaunchTopupDisabled: string;
  freeLaunchPayoutDisabled: string;
  freeLaunchAdminTitle: string;
  freeLaunchAdminDesc: string;

  // Admin Whitelist Panel
  adminWhitelistTitle: string;
  adminWhitelistSubtitle: string;
  adminAddOrg: string;
  adminEditOrg: string;
  adminSaveOrg: string;
  adminCancel: string;
  adminNameLabel: string;
  adminNamePlaceholder: string;
  adminDescLabel: string;
  adminDescPlaceholder: string;
  adminUrlLabel: string;
  adminUrlPlaceholder: string;
  adminEnableBtn: string;
  adminDisableBtn: string;
  adminDeleteBtn: string;
  adminEnabledStatus: string;
  adminDisabledStatus: string;
  adminAntiFraudWarning: string;
  adminErrorMap: Record<string, string>;
}

const ar: InitiativeLocaleCopy = {
  title: 'مبادرة دعم فلسطين وغزة',
  subtitle: 'توجيه مباشر واختياري إلى القنوات الرسمية للجهات الإغاثية الفلسطينية المعتمدة داخل فلسطين.',
  zeroFeeBadge: '0% رسوم',
  optInBadge: 'اختيارية 100%',
  demoPreviewBadge: 'معاينة (Demo)',
  liveDirectBadge: 'توجيه رسمي مباشر',
  transparencyNotice:
    'التبرع اختياري بالكامل ويتم مباشرة عبر القنوات الرسمية للجهات الإغاثية الفلسطينية المعتمدة داخل فلسطين. منصة نبض لا تستلم أو تحتفظ بأي أموال تبرعات وتأخذ 0% رسوم، دون أي خصم من أرباح المبدعين (70/30 صافي).',
  demoPreviewNote:
    'وضع العرض التجريبي (demo) مفعّل حالياً: تُعرض هذه البطاقات كمعاينة للمبادرة والجهات المعتمدة دون تفعيل روابط دفع حقيقية.',
  livePaymentNote:
    'تتحدد طرق الدفع المتاحة (بطاقة بنكية، تحويل، إلخ) مباشرة على الموقع الرسمي للجهة الإغاثية نفسها.',
  visitOfficialBtn: 'الانتقال إلى الموقع الرسمي',
  previewDisabledBtn: 'معاينة فقط في وضع Demo',
  noActiveOrgs: 'لا توجد جهات إغاثية مفعّلة في القائمة البيضاء حالياً.',
  adminOnlyNotice: 'تقتصر إدارة الجهات المعتمدة على الإدارة فقط، ويُمنع إضافة روابط شخصية أو غير موثقة.',
  compactLinkLabel: 'مبادرة دعم فلسطين وغزة (اختياري · 0% رسوم)',
  badgeLabel: 'يدعم مبادرة غزة',
  profileToggleTitle: 'تفعيل شارة «يدعم مبادرة غزة»',
  profileToggleDesc: 'تظهر كشارة اختيارية على حسابك ومقاطعك دون أي خصم أو اقتطاع من أرباح الهدايا (70/30 صافي).',
  closeBtn: 'إغلاق',
  policyLinkLabel: 'سياسة الهدايا والمبادرات',
  adminTabShortLabel: 'مبادرة غزة',

  freeLaunchTitle: 'وضع الإطلاق المجاني (بدون بوابة دفع)',
  freeLaunchNotice:
    'المدفوعات التجارية المباشرة والسحب النقدي غير مفعّلين في النسخة الحالية لحين استيفاء التراخيص وبوابات الدفع',
  freeLaunchGiftsLabel: 'نقاط دعم وتفاعل مجانية داخل المنصة (دون رسوم أو خصم نقدي)',
  freeLaunchSendBtn: 'إرسال دعم مجاني',
  freeLaunchPointsUnit: 'نقطة دعم',
  freeLaunchTopupDisabled: 'الشحن التجاري المباشر متوقف في وضع الإطلاق المجاني',
  freeLaunchPayoutDisabled: 'السحب النقدي متوقف في وضع الإطلاق المجاني',
  freeLaunchAdminTitle: 'وضع الإطلاق المجاني / بدون بوابة دفع (Free Launch Mode)',
  freeLaunchAdminDesc:
    'يعطّل أزرار الشحن التجاري المباشر والسحب النقدي، ويستبدل الهدايا بنقاط تفاعل مجانية مع بقاء سجل الأنشطة وبطاقة مبادرة دعم فلسطين وغزة (0% رسوم) فعّالين.',

  adminWhitelistTitle: 'مبادرة دعم فلسطين وغزة — القائمة البيضاء الرسمية',
  adminWhitelistSubtitle:
    'أضف أو عدّل أو فعّل أو احذف الجهات الإغاثية الفلسطينية الرسمية المعتمدة فقط.',
  adminAddOrg: 'إضافة جهة إغاثية رسمية',
  adminEditOrg: 'تعديل بيانات الجهة',
  adminSaveOrg: 'حفظ الجهة المعتمدة',
  adminCancel: 'إلغاء',
  adminNameLabel: 'اسم الجهة الرسمية',
  adminNamePlaceholder: 'مثال: جمعية الهلال الأحمر الفلسطيني',
  adminDescLabel: 'وصف مختصر',
  adminDescPlaceholder: 'وصف واضح ومختصر لنشاط الجهة الإغاثي داخل فلسطين...',
  adminUrlLabel: 'الرابط الرسمي الموثق (HTTPS فقط)',
  adminUrlPlaceholder: 'https://www.palestinercs.org',
  adminEnableBtn: 'تفعيل',
  adminDisableBtn: 'إيقاف',
  adminDeleteBtn: 'حذف',
  adminEnabledStatus: 'مفعّلة',
  adminDisabledStatus: 'متوقفة',
  adminAntiFraudWarning:
    'يُمنع منعاً باتاً إدراج روابط شخصية أو محافظ فردية أو روابط مختصرة. يُسمح فقط بالروابط الرسمية الآمنة (HTTPS).',
  adminErrorMap: {
    NAME_LENGTH_INVALID: 'اسم الجهة يجب أن يكون بين 3 و 80 حرفاً.',
    DESCRIPTION_LENGTH_INVALID: 'الوصف المختصر يجب أن يكون بين 8 و 240 حرفاً.',
    URL_REQUIRED: 'يرجى إدخال الرابط الرسمي للجهة.',
    URL_INVALID: 'صيغة الرابط غير صالحة.',
    HTTPS_REQUIRED: 'يجب أن يبدأ الرابط الرسمي ببروتوكول https:// الآمن فقط.',
    URL_CREDENTIALS_BLOCKED: 'الرابط لا يجب أن يحتوي على بيانات دخول.',
    URL_HOST_INVALID: 'نطاق الموقع غير صالح أو يشير إلى عنوان IP غير موثق.',
    URL_PERSONAL_OR_SHORTENER_BLOCKED: 'الروابط الشخصية أو المختصرة أو منصات التواصل ممنوعة تماماً.',
    DUPLICATE_URL: 'هذا الرابط الرسمي مضاف بالفعل في القائمة البيضاء.',
  },
};

const en: InitiativeLocaleCopy = {
  title: 'Palestine & Gaza Support Initiative',
  subtitle: 'Optional direct redirection to verified official Palestinian relief organizations.',
  zeroFeeBadge: '0% Fees',
  optInBadge: '100% Opt-in',
  demoPreviewBadge: 'Preview (Demo)',
  liveDirectBadge: 'Direct Official Link',
  transparencyNotice:
    'Donations are 100% voluntary and happen directly through the official channels of verified Palestinian relief organizations inside Palestine. Nabd never receives or holds donation funds and charges 0% fees, with zero deduction from creator gift earnings (70/30 net).',
  demoPreviewNote:
    'Demo mode is currently active: these cards are shown as a preview only without activating real payment links.',
  livePaymentNote:
    'Available payment methods (card, bank transfer, etc.) are determined directly on the organization’s official website.',
  visitOfficialBtn: 'Open Official Website',
  previewDisabledBtn: 'Preview Only (Demo Mode)',
  noActiveOrgs: 'No relief organizations are currently enabled in the whitelist.',
  adminOnlyNotice: 'Only platform admins manage verified organizations. Personal or unverified donation links are strictly blocked.',
  compactLinkLabel: 'Palestine & Gaza Support Initiative (Optional · 0% fees)',
  badgeLabel: 'Supports Gaza Initiative',
  profileToggleTitle: 'Show “Supports Gaza Initiative” badge',
  profileToggleDesc: 'Displays an optional badge on your profile and reels with zero cut from your 70/30 net gift earnings.',
  closeBtn: 'Close',
  policyLinkLabel: 'Gifts & Initiatives Policy',
  adminTabShortLabel: 'Gaza Initiative',

  freeLaunchTitle: 'Free Launch Mode (No Payment Gateway)',
  freeLaunchNotice:
    'Direct commercial payments and cash payouts are disabled in the current version until licenses and payment gateways are completed.',
  freeLaunchGiftsLabel: 'Free in-app interaction & support points (no real money charged)',
  freeLaunchSendBtn: 'Send Free Support',
  freeLaunchPointsUnit: 'support pts',
  freeLaunchTopupDisabled: 'Commercial top-ups are paused in Free Launch Mode',
  freeLaunchPayoutDisabled: 'Cash payouts are paused in Free Launch Mode',
  freeLaunchAdminTitle: 'Free Launch Mode / No Payment Gateway',
  freeLaunchAdminDesc:
    'Disables commercial top-up and cash payout actions, turns gifts into free interaction points, and keeps the activity log and Palestine & Gaza Initiative card (0% fees) active.',

  adminWhitelistTitle: 'Palestine & Gaza Initiative — Official Whitelist',
  adminWhitelistSubtitle: 'Add, edit, toggle, or remove verified official Palestinian relief organizations only.',
  adminAddOrg: 'Add Official Organization',
  adminEditOrg: 'Edit Organization',
  adminSaveOrg: 'Save Organization',
  adminCancel: 'Cancel',
  adminNameLabel: 'Organization Name',
  adminNamePlaceholder: 'e.g., Palestine Red Crescent Society',
  adminDescLabel: 'Short Description',
  adminDescPlaceholder: 'Brief description of verified relief work inside Palestine...',
  adminUrlLabel: 'Verified Official URL (HTTPS only)',
  adminUrlPlaceholder: 'https://www.palestinercs.org',
  adminEnableBtn: 'Enable',
  adminDisableBtn: 'Disable',
  adminDeleteBtn: 'Delete',
  adminEnabledStatus: 'Enabled',
  adminDisabledStatus: 'Disabled',
  adminAntiFraudWarning: 'Personal links, individual wallets, social profiles, and URL shorteners are strictly prohibited. Only official HTTPS domains are allowed.',
  adminErrorMap: {
    NAME_LENGTH_INVALID: 'Organization name must be between 3 and 80 characters.',
    DESCRIPTION_LENGTH_INVALID: 'Description must be between 8 and 240 characters.',
    URL_REQUIRED: 'Official URL is required.',
    URL_INVALID: 'Invalid URL format.',
    HTTPS_REQUIRED: 'Official URL must use https:// only.',
    URL_CREDENTIALS_BLOCKED: 'URLs cannot contain embedded credentials.',
    URL_HOST_INVALID: 'Invalid host or raw IP address.',
    URL_PERSONAL_OR_SHORTENER_BLOCKED: 'Personal links, social pages, and URL shorteners are blocked.',
    DUPLICATE_URL: 'This official URL already exists in the whitelist.',
  },
};

const fr: InitiativeLocaleCopy = {
  title: 'Initiative de soutien à la Palestine et Gaza',
  subtitle: 'Redirection directe et facultative vers des organisations humanitaires palestiniennes officielles vérifiées.',
  zeroFeeBadge: '0 % frais',
  optInBadge: '100 % facultatif',
  demoPreviewBadge: 'Aperçu (Démo)',
  liveDirectBadge: 'Lien officiel direct',
  transparencyNotice:
    'Les dons sont 100 % volontaires et s’effectuent directement via les canaux officiels des organisations humanitaires palestiniennes agréées en Palestine. Nabd ne reçoit ni ne conserve aucun fonds de don et prélève 0 % de frais, sans aucune déduction des revenus créateurs (70/30 net).',
  demoPreviewNote:
    'Le mode démo est actif : ces cartes s’affichent en aperçu uniquement sans activer de vrais liens de paiement.',
  livePaymentNote:
    'Les moyens de paiement disponibles (carte, virement, etc.) sont déterminés directement sur le site officiel de l’organisation.',
  visitOfficialBtn: 'Ouvrir le site officiel',
  previewDisabledBtn: 'Aperçu uniquement (Démo)',
  noActiveOrgs: 'Aucune organisation n’est actuellement activée dans la liste blanche.',
  adminOnlyNotice: 'Seule l’administration gère la liste officielle. Les liens personnels ou non vérifiés sont strictement interdits.',
  compactLinkLabel: 'Initiative Palestine & Gaza (Facultatif · 0 % frais)',
  badgeLabel: 'Soutient Gaza',
  profileToggleTitle: 'Afficher le badge « Soutient Gaza »',
  profileToggleDesc: 'Badge facultatif affiché sur votre profil sans aucune déduction sur vos cadeaux (70/30 net).',
  closeBtn: 'Fermer',
  policyLinkLabel: 'Politique cadeaux & initiatives',
  adminTabShortLabel: 'Initiative Gaza',

  freeLaunchTitle: 'Mode lancement gratuit (sans passerelle de paiement)',
  freeLaunchNotice:
    'Les paiements commerciaux directs et les retraits en espèces sont désactivés dans la version actuelle jusqu’à l’obtention des licences et passerelles de paiement.',
  freeLaunchGiftsLabel: 'Points de soutien et d’interaction gratuits (sans frais)',
  freeLaunchSendBtn: 'Envoyer un soutien gratuit',
  freeLaunchPointsUnit: 'pts soutien',
  freeLaunchTopupDisabled: 'Recharges commerciales désactivées en mode gratuit',
  freeLaunchPayoutDisabled: 'Retraits en espèces désactivés en mode gratuit',
  freeLaunchAdminTitle: 'Mode lancement gratuit / sans passerelle de paiement',
  freeLaunchAdminDesc:
    'Désactive les recharges commerciales et retraits en espèces, remplace les cadeaux par des points gratuits et conserve la carte de l’initiative (0 % frais).',

  adminWhitelistTitle: 'Initiative Palestine & Gaza — Liste blanche officielle',
  adminWhitelistSubtitle: 'Gérez uniquement les organisations humanitaires palestiniennes officielles vérifiées.',
  adminAddOrg: 'Ajouter une organisation officielle',
  adminEditOrg: 'Modifier l’organisation',
  adminSaveOrg: 'Enregistrer',
  adminCancel: 'Annuler',
  adminNameLabel: 'Nom de l’organisation',
  adminNamePlaceholder: 'ex. Croissant-Rouge palestinien',
  adminDescLabel: 'Description courte',
  adminDescPlaceholder: 'Brève description de l’action humanitaire en Palestine...',
  adminUrlLabel: 'URL officielle vérifiée (HTTPS uniquement)',
  adminUrlPlaceholder: 'https://www.palestinercs.org',
  adminEnableBtn: 'Activer',
  adminDisableBtn: 'Désactiver',
  adminDeleteBtn: 'Supprimer',
  adminEnabledStatus: 'Activée',
  adminDisabledStatus: 'Désactivée',
  adminAntiFraudWarning: 'Les liens personnels, portefeuilles privés et raccourcisseurs sont strictement interdits.',
  adminErrorMap: {
    NAME_LENGTH_INVALID: 'Le nom doit contenir entre 3 et 80 caractères.',
    DESCRIPTION_LENGTH_INVALID: 'La description doit contenir entre 8 et 240 caractères.',
    URL_REQUIRED: 'L’URL officielle est requise.',
    URL_INVALID: 'Format d’URL invalide.',
    HTTPS_REQUIRED: 'Seul le protocole https:// est autorisé.',
    URL_CREDENTIALS_BLOCKED: 'Les identifiants dans l’URL sont interdits.',
    URL_HOST_INVALID: 'Hôte invalide ou adresse IP directe.',
    URL_PERSONAL_OR_SHORTENER_BLOCKED: 'Liens personnels ou raccourcis interdits.',
    DUPLICATE_URL: 'Cette URL officielle existe déjà.',
  },
};

const es: InitiativeLocaleCopy = {
  title: 'Iniciativa de apoyo a Palestina y Gaza',
  subtitle: 'Redirección directa y opcional a organizaciones humanitarias palestinas oficiales verificadas.',
  zeroFeeBadge: '0% comisiones',
  optInBadge: '100% opcional',
  demoPreviewBadge: 'Vista previa (Demo)',
  liveDirectBadge: 'Enlace oficial directo',
  transparencyNotice:
    'Las donaciones son 100% voluntarias y se realizan directamente a través de los canales oficiales de las organizaciones humanitarias palestinas acreditadas en Palestina. Nabd nunca recibe ni conserva fondos de donaciones y cobra 0% de comisiones, sin descontar nada de las ganancias de los creadores (70/30 neto).',
  demoPreviewNote:
    'El modo demo está activo: estas tarjetas se muestran solo como vista previa sin activar enlaces reales de pago.',
  livePaymentNote:
    'Los métodos de pago disponibles (tarjeta, transferencia, etc.) se determinan directamente en el sitio oficial de la organización.',
  visitOfficialBtn: 'Abrir sitio oficial',
  previewDisabledBtn: 'Solo vista previa (Demo)',
  noActiveOrgs: 'No hay organizaciones habilitadas actualmente en la lista blanca.',
  adminOnlyNotice: 'Solo la administración gestiona las organizaciones oficiales. Se bloquean enlaces personales o no verificados.',
  compactLinkLabel: 'Iniciativa Palestina y Gaza (Opcional · 0% comisiones)',
  badgeLabel: 'Apoya iniciativa Gaza',
  profileToggleTitle: 'Mostrar insignia «Apoya iniciativa Gaza»',
  profileToggleDesc: 'Insignia opcional en tu perfil sin ninguna deducción en tus ganancias (70/30 neto).',
  closeBtn: 'Cerrar',
  policyLinkLabel: 'Política de regalos e iniciativas',
  adminTabShortLabel: 'Iniciativa Gaza',

  freeLaunchTitle: 'Modo lanzamiento gratuito (sin pasarela de pago)',
  freeLaunchNotice:
    'Los pagos comerciales directos y los retiros en efectivo están desactivados en la versión actual hasta completar licencias y pasarelas de pago.',
  freeLaunchGiftsLabel: 'Puntos de apoyo e interacción gratuitos (sin coste)',
  freeLaunchSendBtn: 'Enviar apoyo gratis',
  freeLaunchPointsUnit: 'pts apoyo',
  freeLaunchTopupDisabled: 'Recargas comerciales desactivadas en modo gratuito',
  freeLaunchPayoutDisabled: 'Retiros en efectivo desactivados en modo gratuito',
  freeLaunchAdminTitle: 'Modo lanzamiento gratuito / sin pasarela de pago',
  freeLaunchAdminDesc:
    'Desactiva recargas comerciales y retiros en efectivo, convierte regalos en puntos gratuitos y mantiene activa la tarjeta de la iniciativa (0% comisiones).',

  adminWhitelistTitle: 'Iniciativa Palestina y Gaza — Lista blanca oficial',
  adminWhitelistSubtitle: 'Gestiona solo organizaciones humanitarias palestinas oficiales verificadas.',
  adminAddOrg: 'Añadir organización oficial',
  adminEditOrg: 'Editar organización',
  adminSaveOrg: 'Guardar',
  adminCancel: 'Cancelar',
  adminNameLabel: 'Nombre de la organización',
  adminNamePlaceholder: 'ej. Media Luna Roja Palestina',
  adminDescLabel: 'Descripción corta',
  adminDescPlaceholder: 'Breve descripción de la labor humanitaria en Palestina...',
  adminUrlLabel: 'URL oficial verificada (solo HTTPS)',
  adminUrlPlaceholder: 'https://www.palestinercs.org',
  adminEnableBtn: 'Activar',
  adminDisableBtn: 'Desactivar',
  adminDeleteBtn: 'Eliminar',
  adminEnabledStatus: 'Activa',
  adminDisabledStatus: 'Desactivada',
  adminAntiFraudWarning: 'Se prohíben enlaces personales, billeteras privadas y acortadores de URL.',
  adminErrorMap: {
    NAME_LENGTH_INVALID: 'El nombre debe tener entre 3 y 80 caracteres.',
    DESCRIPTION_LENGTH_INVALID: 'La descripción debe tener entre 8 y 240 caracteres.',
    URL_REQUIRED: 'La URL oficial es obligatoria.',
    URL_INVALID: 'Formato de URL no válido.',
    HTTPS_REQUIRED: 'Solo se permiten enlaces https://.',
    URL_CREDENTIALS_BLOCKED: 'No se permiten credenciales en la URL.',
    URL_HOST_INVALID: 'Host no válido o dirección IP directa.',
    URL_PERSONAL_OR_SHORTENER_BLOCKED: 'Enlaces personales o acortadores bloqueados.',
    DUPLICATE_URL: 'Esta URL oficial ya está registrada.',
  },
};

export const INITIATIVE_CONTENT: Record<LocaleId, InitiativeLocaleCopy> = {
  ar,
  en,
  fr,
  es,
};
