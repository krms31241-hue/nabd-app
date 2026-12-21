import type { LocaleId } from './translations.ts';

export interface CreatorAgreementClause {
  title: string;
  body: string;
}

export interface CreatorAgreementLocaleCopy {
  summaryLine: string;
  openLinkLabel: string;
  modalTitle: string;
  modalSubtitle: string;
  badgeLabel: string;
  formulaTitle: string;
  creatorPctLabel: string;
  platformPctLabel: string;
  formulaNote: string;
  clauses: CreatorAgreementClause[];
  initiativeNoteTitle: string;
  initiativeNoteBody: string;
  closeBtn: string;
}

const ar: CreatorAgreementLocaleCopy = {
  summaryLine: '70% للمبدع / 30% صافي للمنصة بعد الرسوم',
  openLinkLabel: 'اتفاقية المبدع',
  modalTitle: 'اتفاقية المبدع وتوزيع الأرباح (70 / 30 صافي)',
  modalSubtitle: 'الإصدار المحدّث: ديسمبر 2026 — تسري على الهدايا الافتراضية وأرباح البث المباشر (LIVE) والمقاطع.',
  badgeLabel: '70% / 30% صافي',
  formulaTitle: 'معادلة توزيع الصافي القابل للتوزيع',
  creatorPctLabel: '70% للمبدع',
  platformPctLabel: '30% للمنصة',
  formulaNote: 'تُحتسب النسب من «الصافي القابل للتوزيع» فقط بعد خصم رسوم بوابات الدفع والتحويلات المباشرة وأي استردادات مؤكدة (Chargebacks).',
  clauses: [
    {
      title: '1. تعريف «الصافي القابل للتوزيع»',
      body: 'يُقصد بـ «الصافي القابل للتوزيع» إجمالي قيمة الهدايا الافتراضية المكتملة والمؤكدة بعد خصم: (أ) رسوم بوابات الدفع والتحصيل الإلكتروني، (ب) رسوم التحويلات المباشرة أو المصرفية، (ج) الضرائب أو الاستقطاعات القانونية المقررة إن وُجدت، و(د) أي عمليات استرداد أو نزاعات دفع مؤكدة (Chargebacks).',
    },
    {
      title: '2. معادلة التوزيع (70% للمبدع / 30% للمنصة)',
      body: 'يستحق المبدع 70% من الصافي القابل للتوزيع عن كل هدية مكتملة على مقاطعه أو غرف البث المباشر (LIVE)، بينما تحتفظ منصة «نبض | Nabd» بنسبة 30% لتغطية تكاليف التشغيل والاستضافة والبنية التحتية والتطوير والأمان.',
    },
    {
      title: '3. معالجة رسوم السحب',
      body: 'قد تفرض جهات الصرف (المحافظ الإلكترونية، التحويلات البنكية، أو مزوّدو الدفع) رسوماً خارجية عند التحويل. تُوضَّح أي رسوم سحب قابلة للتطبيق قبل تأكيد الطلب، ولا تفرض المنصة رسوماً مخفية، ويظل المبلغ المحوَّل محصوراً بالصافي المستحق للمبدع بعد توثيق رقم العملية.',
    },
    {
      title: '4. الحد الأدنى للسحب وحجز الرصيد',
      body: 'الحد الأدنى لطلب سحب الأرباح هو 50 عملة (ما يعادل 25 ج.م تقديرياً). عند تقديم الطلب يُحجز المبلغ فوراً بحالة pending_payout لمنع السحب المكرر أو السالب، ويُسجّل كل تغيير في سجل التدقيق (Audit Log)، وفي حال الرفض الإداري يُعاد الرصيد تلقائياً إلى الحساب.',
    },
    {
      title: '5. مواعيد التسوية والمراجعة',
      body: 'تُراجع طلبات السحب والشحن اليدوي (مثل اتصالات كاش) خلال 24 إلى 48 ساعة عمل بعد استيفاء التحقق من الهوية ومنع الاحتيال. لا تُضاف عملات الشحن اليدوي إلا بعد الموافقة الإدارية الصريحة ومنع تكرار رقم الإيصال/العملية.',
    },
    {
      title: '6. حق المنصة في تعديل النسب بإشعار مسبق',
      body: 'تحتفظ منصة «نبض» بحق تعديل نسب التوزيع أو رسوم الخدمة أو الحدود الدنيا للسحب مستقبلاً لمواكبة تكاليف التشغيل واللوائح التنظيمية، وذلك بعد إشعار المبدعين مسبقاً بمدة لا تقل عن 14 يوماً داخل التطبيق أو عبر الإعدادات، وتسري التعديلات على المعاملات اللاحقة لتاريخ النفاذ فقط.',
    },
    {
      title: '7. وضع الإطلاق التجريبي / المجاني',
      body: 'عند تفعيل وضع الإطلاق المجاني (بدون بوابة دفع)، تتحوّل الهدايا داخل التطبيق إلى نقاط دعم وتفاعل مجانية دون أي تحصيل مالي أو استحقاق نقدي، وتبقى المدفوعات التجارية والسحب النقدي متوقفَين لحين استيفاء التراخيص وبوابات الدفع المعتمدة.',
    },
  ],
  initiativeNoteTitle: 'استثناء مبادرة دعم فلسطين وغزة (0% رسوم إدارية)',
  initiativeNoteBody:
    'مبادرة دعم فلسطين وغزة اختيارية بالكامل وتُوجِّه المستخدم مباشرة إلى القنوات الرسمية للجهات الإغاثية المعتمدة في القائمة البيضاء (Whitelist) داخل فلسطين. تفرض منصة نبض 0% رسوم إدارية على هذه المبادرة ولا تستلم أو تحتفظ بأي أموال تبرعات، ودون أي خصم من أرباح المبدعين (70/30).',
  closeBtn: 'إغلاق',
};

const en: CreatorAgreementLocaleCopy = {
  summaryLine: '70% Creator / 30% Platform net after fees',
  openLinkLabel: 'Creator Agreement',
  modalTitle: 'Creator Agreement & Revenue Split (70 / 30 Net)',
  modalSubtitle: 'Last updated: December 2026 — Applies to virtual gifts on LIVE streams and reels.',
  badgeLabel: '70% / 30% Net',
  formulaTitle: 'Distributable Net Split Formula',
  creatorPctLabel: '70% Creator',
  platformPctLabel: '30% Platform',
  formulaNote: 'Percentages apply strictly to Distributable Net after deducting payment gateway fees, direct transfer fees, and confirmed chargebacks.',
  clauses: [
    {
      title: '1. Definition of “Distributable Net”',
      body: 'Distributable Net means gross completed virtual gift value minus: (a) payment gateway and processing fees, (b) direct bank or wallet transfer fees, (c) applicable statutory taxes/withholdings, and (d) confirmed refunds or chargebacks.',
    },
    {
      title: '2. Revenue Split (70% Creator / 30% Platform)',
      body: 'Creators earn 70% of Distributable Net on completed gifts received on reels or LIVE broadcasts. Nabd retains 30% to cover hosting, infrastructure, moderation, security, and platform operations.',
    },
    {
      title: '3. Payout Fee Handling',
      body: 'Third-party disbursement channels (wallets, bank transfers, payment providers) may charge external transfer fees. Any applicable payout fees are disclosed clearly prior to confirmation with zero hidden platform deductions.',
    },
    {
      title: '4. Minimum Payout & Balance Reservation',
      body: 'Minimum payout threshold is 50 coins (25 EGP equivalent). Requested funds are reserved under pending_payout to prevent duplicates or negative balances, logged in the Audit Log, and automatically refunded upon rejection.',
    },
    {
      title: '5. Settlement & Review Timelines',
      body: 'Payout and manual top-up orders (e.g., Etisalat Cash) are reviewed within 24–48 business hours. Manual top-ups remain pending_review until verified, and duplicate receipt numbers are blocked.',
    },
    {
      title: '6. Right to Modify Rates with Prior Notice',
      body: 'Nabd reserves the right to adjust split percentages, fees, or payout thresholds with at least 14 days prior in-app notice. Adjustments apply solely to transactions occurring after the effective date.',
    },
    {
      title: '7. Free / Trial Launch Mode',
      body: 'While Free Launch Mode (no payment gateway) is active, gifts operate purely as free in-app interaction points with no monetary charge or cash payout entitlement.',
    },
  ],
  initiativeNoteTitle: 'Palestine & Gaza Initiative Carve-Out (0% Admin Fees)',
  initiativeNoteBody:
    'The Palestine & Gaza Support Initiative is 100% voluntary and redirects directly to Whitelisted official Palestinian relief organizations. Nabd charges 0% administrative fees, never holds donation funds, and makes zero deduction from creator earnings (70/30).',
  closeBtn: 'Close',
};

const fr: CreatorAgreementLocaleCopy = {
  summaryLine: '70 % créateur / 30 % net plateforme après frais',
  openLinkLabel: 'Accord créateur',
  modalTitle: 'Accord créateur et partage des revenus (70 / 30 net)',
  modalSubtitle: 'Mise à jour : décembre 2026 — Applicable aux cadeaux virtuels LIVE et reels.',
  badgeLabel: '70 % / 30 % net',
  formulaTitle: 'Formule sur le net distribuable',
  creatorPctLabel: '70 % créateur',
  platformPctLabel: '30 % plateforme',
  formulaNote: 'Les taux s’appliquent au net distribuable après déduction des frais de paiement, virements directs et rétrofacturations (chargebacks).',
  clauses: [
    {
      title: '1. Définition du « Net distribuable »',
      body: 'Valeur brute des cadeaux complétés diminuée des frais de passerelle de paiement, frais de virement direct, taxes légales applicables et remboursements/chargebacks confirmés.',
    },
    {
      title: '2. Répartition (70 % créateur / 30 % plateforme)',
      body: 'Le créateur perçoit 70 % du net distribuable ; Nabd conserve 30 % pour l’hébergement, la sécurité, la modération et le fonctionnement de la plateforme.',
    },
    {
      title: '3. Frais de retrait',
      body: 'Les frais éventuels des prestataires externes (portefeuilles, banques) sont indiqués avant confirmation, sans frais cachés.',
    },
    {
      title: '4. Seuil minimum et réservation',
      body: 'Retrait minimum : 50 pièces (25 EGP). Les fonds sont réservés en pending_payout avec journal d’audit (Audit Log) et remboursés automatiquement en cas de refus.',
    },
    {
      title: '5. Délais de règlement',
      body: 'Les demandes de retrait et recharges manuelles sont examinées sous 24 à 48 heures ouvrées.',
    },
    {
      title: '6. Modification avec préavis',
      body: 'Nabd peut modifier les taux ou seuils avec un préavis minimum de 14 jours avant application aux transactions futures.',
    },
    {
      title: '7. Mode lancement gratuit',
      body: 'Lorsque le mode gratuit est actif, les cadeaux sont convertis en points de soutien gratuits sans encaissement ni retrait monétaire.',
    },
  ],
  initiativeNoteTitle: 'Initiative Palestine & Gaza (0 % de frais administratifs)',
  initiativeNoteBody:
    'Redirection directe et volontaire vers les organisations officielles palestiniennes de la liste blanche (Whitelist) à 0 % de frais administratifs et sans déduction des revenus créateurs (70/30).',
  closeBtn: 'Fermer',
};

const es: CreatorAgreementLocaleCopy = {
  summaryLine: '70% creador / 30% neto plataforma tras comisiones',
  openLinkLabel: 'Acuerdo de creador',
  modalTitle: 'Acuerdo de creador y reparto (70 / 30 neto)',
  modalSubtitle: 'Actualizado: diciembre 2026 — Aplicable a regalos virtuales en LIVE y reels.',
  badgeLabel: '70% / 30% neto',
  formulaTitle: 'Fórmula sobre el neto distribuible',
  creatorPctLabel: '70% creador',
  platformPctLabel: '30% plataforma',
  formulaNote: 'Los porcentajes se calculan sobre el neto distribuible tras descontar comisiones de pasarela, transferencias directas y contracargos (chargebacks).',
  clauses: [
    {
      title: '1. Definición de «Neto distribuible»',
      body: 'Valor bruto de regalos completados menos comisiones de pasarela de pago, comisiones de transferencia directa, impuestos aplicables y reembolsos o contracargos confirmados.',
    },
    {
      title: '2. Reparto (70% creador / 30% plataforma)',
      body: 'El creador recibe el 70% del neto distribuible; Nabd retiene el 30% para infraestructura, seguridad, moderación y operación.',
    },
    {
      title: '3. Comisiones de retiro',
      body: 'Las posibles tarifas externas de bancos o billeteras se informan antes de confirmar la solicitud, sin cargos ocultos.',
    },
    {
      title: '4. Mínimo de retiro y reserva',
      body: 'Retiro mínimo: 50 monedas (25 EGP). El saldo se reserva como pending_payout con registro de auditoría y reembolso automático en caso de rechazo.',
    },
    {
      title: '5. Plazos de liquidación',
      body: 'Las solicitudes de retiro y recargas manuales se revisan en 24–48 horas hábiles.',
    },
    {
      title: '6. Modificación con aviso previo',
      body: 'Nabd puede ajustar tasas o umbrales con al menos 14 días de aviso previo para transacciones futuras.',
    },
    {
      title: '7. Modo lanzamiento gratuito',
      body: 'Cuando el modo gratuito está activo, los regalos funcionan solo como puntos de apoyo gratuitos sin cobro ni retiro monetario.',
    },
  ],
  initiativeNoteTitle: 'Iniciativa Palestina y Gaza (0% comisiones administrativas)',
  initiativeNoteBody:
    'Redirección directa y voluntaria a organizaciones oficiales palestinas en la lista blanca (Whitelist) con 0% de comisiones administrativas y sin descuento sobre las ganancias de los creadores (70/30).',
  closeBtn: 'Cerrar',
};

export const CREATOR_AGREEMENT_CONTENT: Record<LocaleId, CreatorAgreementLocaleCopy> = {
  ar,
  en,
  fr,
  es,
};
