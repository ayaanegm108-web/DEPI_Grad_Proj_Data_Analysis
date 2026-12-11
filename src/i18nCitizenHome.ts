import { Language } from './types';

export interface CitizenHomeStrings {
  roleMetaEyebrow: string;
  heroHeadline: string;
  heroDesc: string;
  ctaSubmit311: string;
  ctaExploreMap: string;
  ctaGameCenter: string;
  libertyCaption: string;
  libertySubcaption: string;
  // Metrics strip
  metricRecordsLabel: string;
  metricRecordsSub: string;
  metricClosureLabel: string;
  metricClosureSub: string;
  metricSlaLabel: string;
  metricSlaSub: string;
  metricResolutionLabel: string;
  metricResolutionSub: string;
  // Complaint sectors
  sectorsEyebrow: string;
  sectorsTitle: string;
  sectorsSubtitle: string;
  sectorActionLabel: string;
  sectors: {
    water: { title: string; agency: string; desc: string; sampleTitle: string };
    housing: { title: string; agency: string; desc: string; sampleTitle: string };
    roads: { title: string; agency: string; desc: string; sampleTitle: string };
    health: { title: string; agency: string; desc: string; sampleTitle: string };
  };
  // Tracker & Live Feed section
  trackerSectionEyebrow: string;
  trackerSectionTitle: string;
  trackerSectionSubtitle: string;
  trackerTitle: string;
  trackerSubtitle: string;
  trackerPlaceholder: string;
  trackerSearchBtn: string;
  trackerRecentLabel: string;
  trackerNotFound: string;
  trackerAgencyLabel: string;
  trackerBoroughLabel: string;
  trackerViewMapBtn: string;
  trackerStepSubmitted: string;
  trackerStepTriaged: string;
  trackerStepDispatched: string;
  trackerStepResolved: string;
  // Borough filter
  allBoroughsFilter: string;
  boroughFilterEmpty: string;
  // Top Bar Notification Bell & 200m Safety Radar Popover
  notifBellAria: string;
  notifDrawerTitle: string;
  notifDrawerSubtitle: string;
  notifMarkAllRead: string;
  notifCloseAria: string;
  notifNearbyListTitle: string;
  notifViewMapShort: string;
  notifAllClear: string;
}

const EN: CitizenHomeStrings = {
  roleMetaEyebrow: 'Citizen / NYC Resident · Premium Civic Intelligence',
  heroHeadline: 'Report a Street Issue & Track Your Neighborhood',
  heroDesc:
    'File street, housing, water, or environmental 311 requests in seconds, monitor live 200m neighborhood safety alerts, and track real-time agency dispatch across Brooklyn, Queens, The Bronx, Manhattan, and Staten Island.',
  ctaSubmit311: 'Submit 311 Report',
  ctaExploreMap: 'Explore Live 311 Map',
  ctaGameCenter: 'Game Center',
  libertyCaption: 'NYC 311 Civic Intelligence & Public Safety',
  libertySubcaption: 'Live five-borough signal monitoring · 2026 verified dataset',
  metricRecordsLabel: 'Verified 2026 Records',
  metricRecordsSub: 'Cleaned NYC 311 civic requests (3.60M)',
  metricClosureLabel: 'Closure Rate',
  metricClosureSub: 'Citywide resolved & closed service volume',
  metricSlaLabel: 'SLA Compliance',
  metricSlaSub: 'On-time resolution vs 85.0% civic target',
  metricResolutionLabel: 'Avg Resolution Time',
  metricResolutionSub: 'Median resolution: 7.32 hrs citywide',
  sectorsEyebrow: 'Quick 311 Intake',
  sectorsTitle: 'Citizen Complaint Sectors',
  sectorsSubtitle:
    'Select a municipal service sector to open the full 311 submission form with agency routing pre-selected.',
  sectorActionLabel: 'Report in Portal',
  sectors: {
    water: {
      title: 'Water & Sewer',
      agency: 'DEP Water & Sewer',
      desc: 'Flooded catch basins, street water main leaks, sewer backups, and open fire hydrants.',
      sampleTitle: 'Clogged storm catch basin causing street ponding',
    },
    housing: {
      title: 'Housing & Buildings',
      agency: 'HPD · DOB',
      desc: 'No heat or hot water, unsafe scaffolding, elevator outages, and structural building hazards.',
      sampleTitle: 'Residential heat and hot water outage reported',
    },
    roads: {
      title: 'Roads & Traffic',
      agency: 'DOT · NYPD Traffic',
      desc: 'Potholes, broken traffic signals, downed streetlights, sidewalk damage, and blocked bike lanes.',
      sampleTitle: 'Malfunctioning traffic signal at busy NYC crosswalk',
    },
    health: {
      title: 'Public Health & Environment',
      agency: 'DSNY · DOHMH · Parks',
      desc: 'Missed sanitation pickup, illegal dumping, fallen street trees, air odor, and noise hazards.',
      sampleTitle: 'Overflowing public sanitation bin and street debris',
    },
  },
  trackerSectionEyebrow: 'Live Five-Borough Tracking',
  trackerSectionTitle: '311 Report Status Tracker & Neighborhood Feed',
  trackerSectionSubtitle:
    'Filter active reports across Manhattan, Brooklyn, Queens, The Bronx, and Staten Island, or trace live agency dispatch milestones by ticket ID.',
  trackerTitle: 'Track a 311 Report Status',
  trackerSubtitle: 'Search by ticket ID, NYC street address, or assigned agency.',
  trackerPlaceholder: 'Enter Ticket ID (e.g. NYC-311-2026-...) or NYC street',
  trackerSearchBtn: 'Track',
  trackerRecentLabel: 'Quick lookup:',
  trackerNotFound: 'No matching active report found in this borough. Try another ticket ID or switch to All 5 Boroughs.',
  trackerAgencyLabel: 'Assigned Agency',
  trackerBoroughLabel: 'Borough',
  trackerViewMapBtn: 'Inspect on Live Map',
  trackerStepSubmitted: 'Submitted',
  trackerStepTriaged: 'Triaged',
  trackerStepDispatched: 'Dispatched',
  trackerStepResolved: 'Resolved',
  allBoroughsFilter: 'All 5 Boroughs',
  boroughFilterEmpty: 'No recent reports match this borough filter yet.',
  notifBellAria: 'Open 200m Safety Radar & Notifications',
  notifDrawerTitle: '200m Safety Radar & Alerts',
  notifDrawerSubtitle: 'Nearby NYC hazard alerts & proximity monitoring',
  notifMarkAllRead: 'Mark read',
  notifCloseAria: 'Close notifications',
  notifNearbyListTitle: 'Active NYC Priority Alerts',
  notifViewMapShort: 'Map',
  notifAllClear: 'No active critical alerts nearby right now.',
};

const AR: CitizenHomeStrings = {
  roleMetaEyebrow: 'مواطن / مقيم في نيويورك · ذكاء حضري متكامل 2026',
  heroHeadline: 'أبلغ عن مشكلة في شارعك وتابع حيك لحظيًا',
  heroDesc:
    'قدّم بلاغات 311 للطرق والإسكان والمياه والبيئة في ثوانٍ، وتابع تنبيهات رادار السلامة ضمن 200 متر، وراقب استجابة الجهات البلدية في بروكلين وكوينز وبرونكس ومانهاتن وستاتن آيلاند.',
  ctaSubmit311: 'تقديم بلاغ 311',
  ctaExploreMap: 'استكشاف خريطة 311 الحية',
  ctaGameCenter: 'مركز الألعاب',
  libertyCaption: 'منظومة ذكاء نيويورك 311 للسلامة العامة',
  libertySubcaption: 'رصد حي لإشارات الأحياء الخمسة · بيانات 2026 الموثقة',
  metricRecordsLabel: 'سجلات 2026 الموثقة',
  metricRecordsSub: 'بلاغات NYC 311 المنقحة (3.60M)',
  metricClosureLabel: 'نسبة الإغلاق',
  metricClosureSub: 'نسبة البلاغات المكتملة على مستوى المدينة',
  metricSlaLabel: 'الالتزام بـ SLA',
  metricSlaSub: 'الاستجابة ضمن المدة مقارنة بهدف 85.0%',
  metricResolutionLabel: 'متوسط وقت الحل',
  metricResolutionSub: 'الوسيط الحسابي للحل: 7.32 ساعة',
  sectorsEyebrow: 'إبلاغ سريع 311',
  sectorsTitle: 'قطاعات بلاغات المواطنين',
  sectorsSubtitle:
    'اختر قطاع الخدمة البلدية لفتح نموذج بلاغ 311 الكامل مع توجيه الجهة المختصة تلقائيًا.',
  sectorActionLabel: 'تقديم في البوابة',
  sectors: {
    water: {
      title: 'المياه والصرف الصحي',
      agency: 'DEP المياه والصرف',
      desc: 'انسداد مصارف الأمطار، تسرب خطوط المياه الرئيسية، ارتداد الصرف الصحي، وفوهات الحريق.',
      sampleTitle: 'انسداد مصرف أمطار وتجمع مياه في الشارع',
    },
    housing: {
      title: 'الإسكان والمباني',
      agency: 'HPD · DOB',
      desc: 'انقطاع التدفئة أو المياه الساخنة، السقالات غير الآمنة، أعطال المصاعد، ومخاطر المباني.',
      sampleTitle: 'انقطاع التدفئة والمياه الساخنة في مبنى سكني',
    },
    roads: {
      title: 'الطرق والمرور',
      agency: 'DOT · مرور NYPD',
      desc: 'الحفر، أعطال إشارات المرور، إنارة الشوارع، أضرار الأرصفة، وإغلاق مسارات الدراجات.',
      sampleTitle: 'عطل في إشارة مرور عند تقاطع مزدحم في نيويورك',
    },
    health: {
      title: 'الصحة العامة والبيئة',
      agency: 'DSNY · DOHMH · الحدائق',
      desc: 'تأخر جمع النفايات، الرمي العشوائي، سقوط الأشجار، روائح الهواء، والضوضاء.',
      sampleTitle: 'تراكم نفايات وحاوية ممتلئة على الرصيف',
    },
  },
  trackerSectionEyebrow: 'متابعة حية للأحياء الخمسة',
  trackerSectionTitle: 'متتبع حالة بلاغات 311 وبلاغات الحي',
  trackerSectionSubtitle:
    'صفِّ البلاغات النشطة عبر مانهاتن وبروكلين وكوينز وبرونكس وستاتن آيلاند، أو تتبع مراحل معالجة أي بلاغ برقم التذكرة.',
  trackerTitle: 'تتبع حالة بلاغ 311',
  trackerSubtitle: 'ابحث برقم البلاغ أو اسم الشارع في نيويورك أو الجهة المختصة.',
  trackerPlaceholder: 'أدخل رقم البلاغ (مثل NYC-311-2026-...) أو اسم الشارع',
  trackerSearchBtn: 'تتبع',
  trackerRecentLabel: 'بحث سريع:',
  trackerNotFound: 'لم يتم العثور على بلاغ مطابق في هذا الحي. جرّب رقمًا آخر أو اختر جميع الأحياء الخمسة.',
  trackerAgencyLabel: 'الجهة المختصة',
  trackerBoroughLabel: 'الحي',
  trackerViewMapBtn: 'عرض على الخريطة الحية',
  trackerStepSubmitted: 'تم الإرسال',
  trackerStepTriaged: 'تم الفرز',
  trackerStepDispatched: 'تم التوجيه',
  trackerStepResolved: 'تم الحل',
  allBoroughsFilter: 'جميع الأحياء الخمسة',
  boroughFilterEmpty: 'لا توجد بلاغات حديثة مطابقة لهذا الحي حاليًا.',
  notifBellAria: 'فتح رادار السلامة 200 متر والتنبيهات',
  notifDrawerTitle: 'رادار السلامة 200 متر والتنبيهات',
  notifDrawerSubtitle: 'تنبيهات المخاطر القريبة والمراقبة الميدانية في نيويورك',
  notifMarkAllRead: 'تحديد كمقروء',
  notifCloseAria: 'إغلاق التنبيهات',
  notifNearbyListTitle: 'التنبيهات النشطة ذات الأولوية في نيويورك',
  notifViewMapShort: 'الخريطة',
  notifAllClear: 'لا توجد تنبيهات حرجة نشطة بالقرب منك حاليًا.',
};

const ES: CitizenHomeStrings = {
  ...EN,
  roleMetaEyebrow: 'Ciudadano / Residente de NYC · Inteligencia Cívica 2026',
  heroHeadline: 'Reporta un Problema Vial y Sigue tu Vecindario',
  heroDesc:
    'Envía solicitudes 311 de calles, vivienda, agua o medio ambiente en segundos, revisa alertas del radar de seguridad de 200m y sigue el despacho en los 5 distritos de NYC.',
  ctaSubmit311: 'Enviar Reporte 311',
  ctaExploreMap: 'Explorar Mapa 311 en Vivo',
  ctaGameCenter: 'Centro de Juegos',
  metricRecordsLabel: 'Registros Verificados 2026',
  metricClosureLabel: 'Tasa de Cierre',
  metricSlaLabel: 'Cumplimiento SLA',
  metricResolutionLabel: 'Resolución Promedio',
  sectorsEyebrow: 'Ingreso Rápido 311',
  sectorsTitle: 'Sectores de Quejas Ciudadanas',
  sectorActionLabel: 'Abrir en Portal',
  trackerSectionTitle: 'Rastreador de Reportes 311 y Feed del Vecindario',
  trackerTitle: 'Rastrear Estado de Reporte 311',
  trackerSearchBtn: 'Rastrear',
  allBoroughsFilter: 'Los 5 Distritos',
  notifBellAria: 'Abrir Radar de Seguridad 200m y Alertas',
  notifDrawerTitle: 'Radar de Seguridad 200m y Alertas',
};

const ZH: CitizenHomeStrings = {
  ...EN,
  roleMetaEyebrow: '市民 / 纽约居民 · 2026 城市智能平台',
  heroHeadline: '快速上报街道问题，实时追踪社区动态',
  ctaSubmit311: '提交 311 报告',
  ctaExploreMap: '探索 311 实时地图',
  ctaGameCenter: '游戏中心',
  metricRecordsLabel: '2026 已核验记录',
  metricClosureLabel: '结案率',
  metricSlaLabel: 'SLA 达标率',
  metricResolutionLabel: '平均处理时长',
  sectorsTitle: '市民投诉服务领域',
  sectorActionLabel: '前往上报',
  trackerSectionTitle: '311 报告进度追踪与社区动态',
  trackerTitle: '追踪 311 报告状态',
  trackerSearchBtn: '查询',
  allBoroughsFilter: '五大行政区',
  notifBellAria: '打开 200米安全雷达与通知',
  notifDrawerTitle: '200米安全雷达与警报',
};

const RU: CitizenHomeStrings = {
  ...EN,
  roleMetaEyebrow: 'Житель Нью-Йорка · Городская аналитика 2026',
  heroHeadline: 'Сообщите о проблеме на улице и следите за районом',
  ctaSubmit311: 'Отправить заявку 311',
  ctaExploreMap: 'Открыть карту 311',
  ctaGameCenter: 'Игровой центр',
  metricRecordsLabel: 'Записей за 2026',
  metricClosureLabel: 'Уровень закрытия',
  metricSlaLabel: 'Соблюдение SLA',
  metricResolutionLabel: 'Среднее решение',
  sectorsTitle: 'Секторы обращений граждан',
  sectorActionLabel: 'Открыть форму',
  trackerSectionTitle: 'Трекер заявок 311 и лента района',
  trackerTitle: 'Проверить статус заявки 311',
  trackerSearchBtn: 'Найти',
  allBoroughsFilter: 'Все 5 боро',
  notifBellAria: 'Открыть радар безопасности 200м и уведомления',
  notifDrawerTitle: 'Радар безопасности 200м и оповещения',
};

const BN: CitizenHomeStrings = {
  ...EN,
  roleMetaEyebrow: 'নাগরিক / NYC বাসিন্দা · ২০২৬ সিভিক ইন্টেলিজেন্স',
  heroHeadline: 'রাস্তার সমস্যা জানান এবং আপনার এলাকা ট্র্যাক করুন',
  ctaSubmit311: '311 রিপোর্ট জমা দিন',
  ctaExploreMap: 'লাইভ 311 ম্যাপ দেখুন',
  ctaGameCenter: 'গেম সেন্টার',
  sectorsTitle: 'নাগরিক অভিযোগের খাতসমূহ',
  trackerTitle: '311 রিপোর্টের অবস্থা দেখুন',
  trackerSearchBtn: 'ট্র্যাক করুন',
  allBoroughsFilter: 'সব ৫টি বরো',
  notifDrawerTitle: '200m নিরাপত্তা রাডার ও সতর্কতা',
};

const HT: CitizenHomeStrings = {
  ...EN,
  roleMetaEyebrow: 'Sitwayen / Rezidan NYC · Entèlijans Sivik 2026',
  heroHeadline: 'Siyale yon Pwoblèm Lari epi Swiv Katye w la',
  ctaSubmit311: 'Soumèt Rapò 311',
  ctaExploreMap: 'Eksplore Kat 311 an Dirèk',
  ctaGameCenter: 'Sant Jwèt',
  sectorsTitle: 'Sektè Plent Sitwayen yo',
  trackerTitle: 'Swiv Estati yon Rapò 311',
  trackerSearchBtn: 'Chèche',
  allBoroughsFilter: 'Tout 5 Distri yo',
  notifDrawerTitle: 'Rada Sekirite 200m ak Alèt',
};

const KO: CitizenHomeStrings = {
  ...EN,
  roleMetaEyebrow: '시민 / 뉴욕 주민 · 2026 시빅 인텔리전스',
  heroHeadline: '거리 문제를 신고하고 우리 동네를 추적하세요',
  ctaSubmit311: '311 신고 접수',
  ctaExploreMap: '실시간 311 지도 보기',
  ctaGameCenter: '게임 센터',
  sectorsTitle: '시민 민원 서비스 분야',
  trackerTitle: '311 신고 상태 조회',
  trackerSearchBtn: '조회',
  allBoroughsFilter: '5개 자치구 전체',
  notifDrawerTitle: '200m 안전 레이더 및 알림',
};

const IT: CitizenHomeStrings = {
  ...EN,
  roleMetaEyebrow: 'Cittadino / Residente NYC · Intelligenza Civica 2026',
  heroHeadline: 'Segnala un Problema Stradale e Monitora il Quartiere',
  ctaSubmit311: 'Invia Segnalazione 311',
  ctaExploreMap: 'Esplora Mappa 311 Live',
  ctaGameCenter: 'Game Center',
  sectorsTitle: 'Settori di Segnalazione Cittadina',
  trackerTitle: 'Monitora una Segnalazione 311',
  trackerSearchBtn: 'Cerca',
  allBoroughsFilter: 'Tutti i 5 Distretti',
  notifDrawerTitle: 'Radar Sicurezza 200m e Avvisi',
};

const FR: CitizenHomeStrings = {
  ...EN,
  roleMetaEyebrow: 'Citoyen / Résident NYC · Intelligence Civique 2026',
  heroHeadline: 'Signalez un Problème de Voirie et Suivez Votre Quartier',
  ctaSubmit311: 'Soumettre un Signalement 311',
  ctaExploreMap: 'Explorer la Carte 311',
  ctaGameCenter: 'Centre de Jeux',
  sectorsTitle: 'Secteurs de Signalement Citoyen',
  trackerTitle: 'Suivre un Signalement 311',
  trackerSearchBtn: 'Suivre',
  allBoroughsFilter: 'Les 5 Arrondissements',
  notifDrawerTitle: 'Radar Sécurité 200m & Alertes',
};

const DICTIONARY: Record<Language, CitizenHomeStrings> = {
  en: EN,
  ar: AR,
  es: ES,
  zh: ZH,
  ru: RU,
  bn: BN,
  ht: HT,
  ko: KO,
  it: IT,
  fr: FR,
};

export function getCitizenHomeStrings(language: Language): CitizenHomeStrings {
  return DICTIONARY[language] ?? EN;
}
