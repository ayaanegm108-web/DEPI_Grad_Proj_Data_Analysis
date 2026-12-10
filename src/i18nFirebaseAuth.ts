import { Language } from './types';

export interface FirebaseAuthStrings {
  signInGoogleBtn: string;
  signingInBtn: string;
  signOutBtn: string;
  signedInAs: string;
  guestDemoBadge: string;
  cloudSyncedBadge: string;
  prefsSyncedHint: string;
  authAccountSection: string;
  // Citizen Portal — My Saved Reports
  myReportsTitle: string;
  myReportsSubtitle: string;
  myReportsCountBadge: string;
  myReportsGuestTitle: string;
  myReportsGuestBody: string;
  myReportsEmpty: string;
  myReportsSavedToast: string;
  myReportsDeleteBtn: string;
  myReportsDeletedToast: string;
  // Official / Researcher — Watchlist & Filter Presets
  watchlistTitle: string;
  watchlistSubtitle: string;
  watchlistEmpty: string;
  watchlistGuestHint: string;
  bookmarkBtn: string;
  bookmarkedBtn: string;
  bookmarkAddedToast: string;
  bookmarkRemovedToast: string;
  removeBookmarkAria: string;
  inspectTicketBtn: string;
  presetsTitle: string;
  presetsSubtitle: string;
  presetNamePlaceholder: string;
  savePresetBtn: string;
  presetSavedToast: string;
  presetAppliedToast: string;
  presetDeletedToast: string;
  presetsEmpty: string;
  presetsGuestHint: string;
  deletePresetAria: string;
  // Errors
  authPopupBlocked: string;
  authGenericError: string;
  quotaExceededNotice: string;
}

const EN_AUTH: FirebaseAuthStrings = {
  signInGoogleBtn: 'Sign in with Google',
  signingInBtn: 'Signing in...',
  signOutBtn: 'Sign out',
  signedInAs: 'Signed in as',
  guestDemoBadge: 'Guest / Demo Mode',
  cloudSyncedBadge: 'Cloud Synced',
  prefsSyncedHint: 'Preferred role & language sync automatically across reloads.',
  authAccountSection: 'Google Account & Cloud Sync',
  myReportsTitle: 'My Saved Reports',
  myReportsSubtitle: 'Citizen 311 reports saved to your account with live status tracking.',
  myReportsCountBadge: '{count} saved',
  myReportsGuestTitle: 'Save & Track Your 311 Reports Across Reloads',
  myReportsGuestBody:
    'Guest browsing stays open. Sign in with Google to save submitted reports to your personal history with live status badges.',
  myReportsEmpty:
    'No saved reports yet. Submit a 311 report above while signed in to store it in your account history.',
  myReportsSavedToast: 'Report saved to your account history.',
  myReportsDeleteBtn: 'Remove',
  myReportsDeletedToast: 'Removed report from your saved history.',
  watchlistTitle: 'Saved Watchlist & Filter Presets',
  watchlistSubtitle:
    'Bookmark high-priority incidents and save reusable filter presets to your account.',
  watchlistEmpty:
    'No bookmarked tickets yet. Click the bookmark icon on any ticket row to track it here.',
  watchlistGuestHint:
    'Sign in with Google to bookmark high-priority tickets and save filter presets across sessions.',
  bookmarkBtn: 'Bookmark',
  bookmarkedBtn: 'Saved',
  bookmarkAddedToast: 'Bookmarked {ticketId} to your watchlist.',
  bookmarkRemovedToast: 'Removed {ticketId} from your watchlist.',
  removeBookmarkAria: 'Remove bookmarked ticket',
  inspectTicketBtn: 'Inspect on Map',
  presetsTitle: 'Saved Filter Presets',
  presetsSubtitle: 'Save your active filter combination and re-apply it in one click.',
  presetNamePlaceholder: 'Preset name (e.g., Bronx Critical SLA)',
  savePresetBtn: 'Save Preset',
  presetSavedToast: 'Saved filter preset "{name}".',
  presetAppliedToast: 'Applied filter preset "{name}".',
  presetDeletedToast: 'Deleted filter preset "{name}".',
  presetsEmpty: 'No saved filter presets yet.',
  presetsGuestHint: 'Sign in with Google to save custom filter presets to your account.',
  deletePresetAria: 'Delete filter preset',
  authPopupBlocked: 'Sign-in popup was blocked by your browser. Please allow popups and try again.',
  authGenericError: 'Google sign-in could not be completed. Please try again.',
  quotaExceededNotice: 'Cloud database daily free-tier quota was reached. Quota resets daily at midnight Pacific.',
};

const AR_AUTH: FirebaseAuthStrings = {
  signInGoogleBtn: 'تسجيل الدخول عبر Google',
  signingInBtn: 'جارٍ تسجيل الدخول...',
  signOutBtn: 'تسجيل الخروج',
  signedInAs: 'تم الدخول بحساب',
  guestDemoBadge: 'وضع الضيف / التجربة',
  cloudSyncedBadge: 'متزامن سحابياً',
  prefsSyncedHint: 'يتم حفظ الدور واللغة المفضلة تلقائياً عبر الجلسات.',
  authAccountSection: 'حساب Google والمزامنة السحابية',
  myReportsTitle: 'بلاغاتي المحفوظة',
  myReportsSubtitle: 'سجل بلاغات 311 المحفوظة في حسابك مع شارات الحالة الحية.',
  myReportsCountBadge: '{count} محفوظ',
  myReportsGuestTitle: 'احفظ وتابع بلاغاتك عبر الجلسات',
  myReportsGuestBody:
    'يمكنك التصفح كضيف بحرية. سجّل الدخول بحساب Google لحفظ البلاغات المُرسلة في سجلك الشخصي مع متابعة الحالة المباشرة.',
  myReportsEmpty:
    'لا توجد بلاغات محفوظة بعد. أرسل بلاغ 311 أعلاه أثناء تسجيل الدخول ليُحفظ في سجلك تلقائياً.',
  myReportsSavedToast: 'تم حفظ البلاغ في سجل حسابك السحابي.',
  myReportsDeleteBtn: 'حذف',
  myReportsDeletedToast: 'تمت إزالة البلاغ من سجل بلاغاتك المحفوظة.',
  watchlistTitle: 'قائمة المتابعة وإعدادات التصفية المحفوظة',
  watchlistSubtitle:
    'احفظ البلاغات عالية الأولوية ومجموعات الفلاتر المفضلة في حسابك للوصول السريع.',
  watchlistEmpty:
    'لا توجد بلاغات محفوظة في قائمة المتابعة بعد. اضغط على أيقونة الحفظ بجانب أي بلاغ لإضافته هنا.',
  watchlistGuestHint:
    'سجّل الدخول عبر Google لحفظ البلاغات عالية الأولوية وإعدادات التصفية المخصصة في حسابك.',
  bookmarkBtn: 'حفظ',
  bookmarkedBtn: 'محفوظ',
  bookmarkAddedToast: 'تمت إضافة البلاغ {ticketId} إلى قائمة المتابعة.',
  bookmarkRemovedToast: 'تمت إزالة البلاغ {ticketId} من قائمة المتابعة.',
  removeBookmarkAria: 'إزالة البلاغ المحفوظ',
  inspectTicketBtn: 'عرض على الخريطة',
  presetsTitle: 'إعدادات التصفية المحفوظة',
  presetsSubtitle: 'احفظ الفلاتر الحالية وأعد تطبيقها بنقرة واحدة في أي وقت.',
  presetNamePlaceholder: 'اسم الإعداد (مثال: حالات برونكس الحرجة)',
  savePresetBtn: 'حفظ الإعداد',
  presetSavedToast: 'تم حفظ إعداد التصفية "{name}".',
  presetAppliedToast: 'تم تطبيق إعداد التصفية "{name}".',
  presetDeletedToast: 'تم حذف إعداد التصفية "{name}".',
  presetsEmpty: 'لا توجد إعدادات تصفية محفوظة بعد.',
  presetsGuestHint: 'سجّل الدخول عبر Google لحفظ إعدادات التصفية المخصصة في حسابك.',
  deletePresetAria: 'حذف إعداد التصفية',
  authPopupBlocked: 'قام المتصفح بحظر نافذة تسجيل الدخول. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.',
  authGenericError: 'تعذر إكمال تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.',
  quotaExceededNotice: 'تم بلوغ الحد اليومي المجاني لقاعدة البيانات السحابية. يُعاد التعيين يومياً منتصف الليل بتوقيت المحيط الهادئ.',
};

const ES_AUTH: FirebaseAuthStrings = {
  ...EN_AUTH,
  signInGoogleBtn: 'Iniciar sesión con Google',
  signingInBtn: 'Iniciando sesión...',
  signOutBtn: 'Cerrar sesión',
  signedInAs: 'Conectado como',
  guestDemoBadge: 'Modo Invitado / Demo',
  cloudSyncedBadge: 'Sincronizado',
  prefsSyncedHint: 'Tu rol e idioma preferido se guardan automáticamente.',
  authAccountSection: 'Cuenta de Google y Sincronización',
  myReportsTitle: 'Mis Reportes Guardados',
  myReportsSubtitle: 'Reportes 311 guardados en tu cuenta con estado en vivo.',
  myReportsCountBadge: '{count} guardados',
  myReportsGuestTitle: 'Guarda y sigue tus reportes 311',
  myReportsGuestBody:
    'La navegación como invitado sigue disponible. Inicia sesión con Google para guardar tus reportes enviados.',
  myReportsEmpty: 'Aún no tienes reportes guardados.',
  myReportsSavedToast: 'Reporte guardado en tu cuenta.',
  myReportsDeleteBtn: 'Eliminar',
  watchlistTitle: 'Lista de Seguimiento y Filtros Guardados',
  watchlistEmpty: 'Sin tickets guardados todavía.',
  watchlistGuestHint: 'Inicia sesión con Google para guardar tickets prioritarios y filtros.',
  bookmarkBtn: 'Guardar',
  bookmarkedBtn: 'Guardado',
  presetsTitle: 'Filtros Guardados',
  presetNamePlaceholder: 'Nombre del filtro (ej. Bronx Crítico)',
  savePresetBtn: 'Guardar Filtro',
  presetsEmpty: 'Sin filtros guardados.',
  presetsGuestHint: 'Inicia sesión con Google para guardar tus filtros.',
};

const RU_AUTH: FirebaseAuthStrings = {
  ...EN_AUTH,
  signInGoogleBtn: 'Войти через Google',
  signingInBtn: 'Вход...',
  signOutBtn: 'Выйти',
  signedInAs: 'Вы вошли как',
  guestDemoBadge: 'Гостевой режим',
  cloudSyncedBadge: 'Синхронизировано',
  prefsSyncedHint: 'Выбранная роль и язык сохраняются автоматически.',
  authAccountSection: 'Аккаунт Google и синхронизация',
  myReportsTitle: 'Мои сохранённые заявки',
  myReportsSubtitle: 'Заявки 311, сохранённые в вашем аккаунте со статусами в реальном времени.',
  myReportsCountBadge: 'Сохранено: {count}',
  myReportsGuestTitle: 'Сохраняйте историю своих заявок 311',
  myReportsGuestBody: 'Гостевой просмотр открыт. Войдите через Google, чтобы сохранять отправленные заявки.',
  myReportsEmpty: 'Пока нет сохранённых заявок.',
  watchlistTitle: 'Избранные заявки и пресеты фильтров',
  bookmarkBtn: 'В избранное',
  bookmarkedBtn: 'Сохранено',
  presetsTitle: 'Сохранённые фильтры',
  savePresetBtn: 'Сохранить фильтр',
};

const ZH_AUTH: FirebaseAuthStrings = {
  ...EN_AUTH,
  signInGoogleBtn: '使用 Google 登录',
  signingInBtn: '正在登录...',
  signOutBtn: '退出登录',
  signedInAs: '已登录账号',
  guestDemoBadge: '访客 / 演示模式',
  cloudSyncedBadge: '云端已同步',
  prefsSyncedHint: '角色与语言偏好将自动跨会话保存。',
  authAccountSection: 'Google 账号与云端同步',
  myReportsTitle: '我保存的 311 报告',
  myReportsSubtitle: '保存在您账号下的市民 311 报告及实时状态。',
  myReportsCountBadge: '已保存 {count} 条',
  myReportsGuestTitle: '跨会话保存并追踪您的 311 报告',
  myReportsGuestBody: '访客浏览完全开放。使用 Google 登录后可将提交的报告保存到个人历史记录。',
  myReportsEmpty: '暂无保存的报告。',
  watchlistTitle: '收藏工单与筛选预设',
  bookmarkBtn: '收藏',
  bookmarkedBtn: '已收藏',
  presetsTitle: '已保存筛选预设',
  savePresetBtn: '保存预设',
};

const FR_AUTH: FirebaseAuthStrings = {
  ...EN_AUTH,
  signInGoogleBtn: 'Connexion avec Google',
  signingInBtn: 'Connexion...',
  signOutBtn: 'Déconnexion',
  signedInAs: 'Connecté en tant que',
  guestDemoBadge: 'Mode Invité / Démo',
  cloudSyncedBadge: 'Synchronisé',
  myReportsTitle: 'Mes signalements enregistrés',
  bookmarkBtn: 'Favori',
  bookmarkedBtn: 'Enregistré',
  presetsTitle: 'Filtres enregistrés',
  savePresetBtn: 'Enregistrer',
};

const IT_AUTH: FirebaseAuthStrings = {
  ...EN_AUTH,
  signInGoogleBtn: 'Accedi con Google',
  signingInBtn: 'Accesso...',
  signOutBtn: 'Esci',
  guestDemoBadge: 'Modalità Ospite / Demo',
  myReportsTitle: 'Le mie segnalazioni salvate',
  bookmarkBtn: 'Salva',
  bookmarkedBtn: 'Salvato',
  presetsTitle: 'Filtri salvati',
  savePresetBtn: 'Salva filtro',
};

const KO_AUTH: FirebaseAuthStrings = {
  ...EN_AUTH,
  signInGoogleBtn: 'Google로 로그인',
  signingInBtn: '로그인 중...',
  signOutBtn: '로그아웃',
  guestDemoBadge: '게스트 / 데모 모드',
  myReportsTitle: '내 저장된 신고 내역',
  bookmarkBtn: '북마크',
  bookmarkedBtn: '저장됨',
  presetsTitle: '저장된 필터 프리셋',
  savePresetBtn: '프리셋 저장',
};

const BN_AUTH: FirebaseAuthStrings = {
  ...EN_AUTH,
  signInGoogleBtn: 'Google দিয়ে সাইন ইন',
  signingInBtn: 'সাইন ইন হচ্ছে...',
  signOutBtn: 'সাইন আউট',
  guestDemoBadge: 'অতিথি / ডেমো মোড',
  myReportsTitle: 'আমার সংরক্ষিত রিপোর্ট',
  bookmarkBtn: 'বুকমার্ক',
  bookmarkedBtn: 'সংরক্ষিত',
  presetsTitle: 'সংরক্ষিত ফিল্টার প্রিসেট',
  savePresetBtn: 'প্রিসেট সংরক্ষণ',
};

const HT_AUTH: FirebaseAuthStrings = {
  ...EN_AUTH,
  signInGoogleBtn: 'Konekte ak Google',
  signingInBtn: 'Ap konekte...',
  signOutBtn: 'Dekonekte',
  guestDemoBadge: 'Mòd Envite / Demo',
  myReportsTitle: 'Rapò Mwen Anrejistre Yo',
  bookmarkBtn: 'Anrejistre',
  bookmarkedBtn: 'Anrejistre',
  presetsTitle: 'Filtè Anrejistre Yo',
  savePresetBtn: 'Anrejistre Filtè',
};

const AUTH_STRINGS: Record<Language, FirebaseAuthStrings> = {
  en: EN_AUTH,
  ar: AR_AUTH,
  es: ES_AUTH,
  ru: RU_AUTH,
  zh: ZH_AUTH,
  fr: FR_AUTH,
  it: IT_AUTH,
  ko: KO_AUTH,
  bn: BN_AUTH,
  ht: HT_AUTH,
};

export function getFirebaseAuthStrings(language: Language): FirebaseAuthStrings {
  return AUTH_STRINGS[language] ?? EN_AUTH;
}
