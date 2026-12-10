import { Language } from './types';

export interface WorkspaceShellStrings {
  // Sidebar toggle & chrome
  openSidebarAria: string;
  closeSidebarAria: string;
  collapseSidebarAria: string;
  expandSidebarAria: string;
  sidebarNavigationLabel: string;
  // Top bar Settings gear
  settingsBtnLabel: string;
  openSettingsAria: string;
  closeSettingsAria: string;
  settingsDrawerTitle: string;
  settingsDrawerSubtitle: string;
  // Settings drawer sections
  sectionProfileAccount: string;
  sectionAppearanceLanguage: string;
  sectionDemoRoleSwitcher: string;
  demoRoleSwitcherHint: string;
  // Sidebar sections
  sectionNavigation: string;
  sectionWorkspace: string;
  sectionPinnedSaved: string;
  // Workspace role options
  roleCitizenTitle: string;
  roleOfficialTitle: string;
  roleResearcherTitle: string;
  // Quick workspace actions inside sidebar
  dispatchInboxLabel: string;
  alertsRadarLabel: string;
  // Pinned / saved items inside sidebar
  savedReportsShort: string;
  bookmarkedTicketsShort: string;
  savedPresetsShort: string;
  noPinnedItemsYet: string;
  pinnedGuestPrompt: string;
  viewAllActivityBtn: string;
  // Bottom user profile footer
  guestExplorerName: string;
  guestExplorerSubtitle: string;
  myProfileAndActivity: string;
  openProfileAria: string;
  // Unified Account & Profile Modal
  profileModalTitle: string;
  profileModalSubtitle: string;
  tabOverviewPrefs: string;
  tabSavedActivity: string;
  activeWorkspaceLabel: string;
  accountStatusLabel: string;
  cloudSyncedStatus: string;
  guestLocalStatus: string;
  preferencesSectionTitle: string;
  languageSettingLabel: string;
  appearanceSettingLabel: string;
  openFullSettingsBtn: string;
  profileDetailsSectionTitle: string;
  displayNameLabel: string;
  agencyOrNeighborhoodLabel: string;
  emailLabel: string;
  saveLocalProfileBtn: string;
  profileSavedConfirm: string;
  activityReportsTitle: string;
  activityBookmarksTitle: string;
  activityPresetsTitle: string;
  activityReportsEmpty: string;
  activityBookmarksEmpty: string;
  activityPresetsEmpty: string;
  activityGuestBannerTitle: string;
  activityGuestBannerBody: string;
  goToSectionBtn: string;
  presetScopeOfficial: string;
  presetScopeResearcher: string;
  // Voice Conversations in Ask City Pulse AI
  voiceStartBtn: string;
  voiceStopBtn: string;
  voiceConnecting: string;
  voiceListening: string;
  voiceThinking: string;
  voiceSpeaking: string;
  voiceMuted: string;
  voiceMuteMicAria: string;
  voiceUnmuteMicAria: string;
  voiceMuteSpeakerAria: string;
  voiceUnmuteSpeakerAria: string;
  voiceTranscriptTag: string;
  voiceBannerHint: string;
  voiceMicDeniedError: string;
  voiceConnectionError: string;
  voiceUnsupportedError: string;
  // Restored Profile page tabs, Email sign-in/save, and compact Sign out tab
  tabProfileDetails: string;
  tabSignOut: string;
  openProfileCardHint: string;
  emailSignInTitle: string;
  emailSignInSubtitle: string;
  emailSignInBtn: string;
  saveEmailBtn: string;
  emailSavedToast: string;
  emailInvalidError: string;
  signOutTabTitle: string;
  signOutTabDesc: string;
  signedInAsLabel: string;
  guestSessionTitle: string;
  guestSessionDesc: string;
}

const EN_SHELL: WorkspaceShellStrings = {
  openSidebarAria: 'Open navigation drawer',
  closeSidebarAria: 'Close navigation drawer',
  collapseSidebarAria: 'Collapse sidebar',
  expandSidebarAria: 'Expand sidebar',
  sidebarNavigationLabel: 'Workspace navigation',
  settingsBtnLabel: 'Settings',
  openSettingsAria: 'Open settings and account drawer',
  closeSettingsAria: 'Close settings drawer',
  settingsDrawerTitle: 'Settings & Account',
  settingsDrawerSubtitle: 'Profile, saved activity, language, appearance, and demo workspace.',
  sectionProfileAccount: 'Profile & Account',
  sectionAppearanceLanguage: 'Appearance & Language',
  sectionDemoRoleSwitcher: 'Demo Role Switcher',
  demoRoleSwitcherHint: 'Switch between Citizen, Gov. Official, and Data Researcher views for presentations.',
  sectionNavigation: 'Navigation',
  sectionWorkspace: 'Workspace Role',
  sectionPinnedSaved: 'Saved & Pinned',
  roleCitizenTitle: 'Citizen / NYC Resident',
  roleOfficialTitle: 'Gov. Official / Mayor',
  roleResearcherTitle: 'Data Researcher / Analyst',
  dispatchInboxLabel: 'Agency Dispatch Inbox',
  alertsRadarLabel: 'Alerts & Safety Radar',
  savedReportsShort: 'Saved Reports',
  bookmarkedTicketsShort: 'Bookmarked Tickets',
  savedPresetsShort: 'Filter Presets',
  noPinnedItemsYet: 'No saved items yet for this workspace.',
  pinnedGuestPrompt: 'Sign in with Google to sync reports, bookmarks, and filter presets.',
  viewAllActivityBtn: 'View all saved activity',
  guestExplorerName: 'Guest Explorer',
  guestExplorerSubtitle: 'Browsing without sign-in',
  myProfileAndActivity: 'Profile & Saved Activity',
  openProfileAria: 'Open account profile and saved activity',
  profileModalTitle: 'Account & Profile',
  profileModalSubtitle: 'Unified workspace identity, synced preferences, and saved activity across all roles.',
  tabOverviewPrefs: 'Profile & Preferences',
  tabSavedActivity: 'Saved Activity',
  activeWorkspaceLabel: 'Active Workspace',
  accountStatusLabel: 'Account Status',
  cloudSyncedStatus: 'Synced with Google & Firestore',
  guestLocalStatus: 'Guest Explorer (Local Session)',
  preferencesSectionTitle: 'Workspace & Display Preferences',
  languageSettingLabel: 'Interface Language',
  appearanceSettingLabel: 'Color Mode',
  openFullSettingsBtn: 'Open Full Role Settings',
  profileDetailsSectionTitle: 'Workspace Identity Details',
  displayNameLabel: 'Display Name',
  agencyOrNeighborhoodLabel: 'Agency / Organization',
  emailLabel: 'Contact Email',
  saveLocalProfileBtn: 'Save Changes',
  profileSavedConfirm: 'Profile updated',
  activityReportsTitle: 'My Saved Citizen Reports',
  activityBookmarksTitle: 'Bookmarked High-Priority Tickets',
  activityPresetsTitle: 'Saved Filter Presets',
  activityReportsEmpty: 'No citizen 311 reports saved yet.',
  activityBookmarksEmpty: 'No bookmarked dispatch tickets yet.',
  activityPresetsEmpty: 'No saved filter presets yet.',
  activityGuestBannerTitle: 'Sync your activity across reloads',
  activityGuestBannerBody:
    'Sign in with Google to save Citizen 311 reports, bookmark high-priority tickets, and store dispatch or researcher filter presets.',
  goToSectionBtn: 'Open',
  presetScopeOfficial: 'Official Dispatch',
  presetScopeResearcher: 'Researcher Trends',
  voiceStartBtn: 'Voice chat',
  voiceStopBtn: 'Stop voice',
  voiceConnecting: 'Connecting live voice…',
  voiceListening: 'Listening — speak now',
  voiceThinking: 'Thinking…',
  voiceSpeaking: 'Speaking…',
  voiceMuted: 'Mic muted',
  voiceMuteMicAria: 'Mute microphone',
  voiceUnmuteMicAria: 'Unmute microphone',
  voiceMuteSpeakerAria: 'Mute assistant audio',
  voiceUnmuteSpeakerAria: 'Unmute assistant audio',
  voiceTranscriptTag: 'Gemini Live Voice · NYC 311',
  voiceBannerHint: 'Grounded in 3,598,826 verified 2026 NYC 311 records & your active role.',
  voiceMicDeniedError: 'Microphone access was denied. Please allow microphone permission in your browser and try again.',
  voiceConnectionError: 'Live voice session could not connect. Please try again in a moment.',
  voiceUnsupportedError: 'Microphone audio capture is not supported in this browser.',
  tabProfileDetails: 'Profile Details',
  tabSignOut: 'Sign out',
  openProfileCardHint: 'Open profile, email & saved activity',
  emailSignInTitle: 'Email Sign-In & Cloud Sync',
  emailSignInSubtitle: 'Save your email address to your profile and sign in with Google to sync reports, bookmarks, and preferences.',
  emailSignInBtn: 'Sign in with Email / Google',
  saveEmailBtn: 'Save Email',
  emailSavedToast: 'Email address saved to your profile.',
  emailInvalidError: 'Please enter a valid email address (e.g. name@domain.com).',
  signOutTabTitle: 'Account Session & Sign Out',
  signOutTabDesc: 'Sign out of your synced City Pulse account. You can continue exploring as a guest anytime.',
  signedInAsLabel: 'Signed in as',
  guestSessionTitle: 'Browsing in Guest Mode',
  guestSessionDesc: 'Your profile details and email are saved locally in this browser. Sign in to sync across devices.',
};

const AR_SHELL: WorkspaceShellStrings = {
  openSidebarAria: 'فتح قائمة التنقل',
  closeSidebarAria: 'إغلاق قائمة التنقل',
  collapseSidebarAria: 'طي القائمة الجانبية',
  expandSidebarAria: 'توسيع القائمة الجانبية',
  sidebarNavigationLabel: 'التنقل في مساحة العمل',
  settingsBtnLabel: 'الإعدادات',
  openSettingsAria: 'فتح الإعدادات والحساب',
  closeSettingsAria: 'إغلاق لوحة الإعدادات',
  settingsDrawerTitle: 'الإعدادات والحساب',
  settingsDrawerSubtitle: 'الملف الشخصي، المحفوظات، اللغة، المظهر، ومبدّل أدوار العرض.',
  sectionProfileAccount: 'الملف الشخصي والحساب',
  sectionAppearanceLanguage: 'المظهر واللغة',
  sectionDemoRoleSwitcher: 'مبدّل أدوار العرض',
  demoRoleSwitcherHint: 'بدّل بين واجهة المواطن، المسؤول الحكومي، وباحث البيانات أثناء العرض.',
  sectionNavigation: 'التنقل',
  sectionWorkspace: 'مساحة العمل والدور',
  sectionPinnedSaved: 'المحفوظات والمثبّتة',
  roleCitizenTitle: 'مواطن / مقيم في نيويورك',
  roleOfficialTitle: 'مسؤول حكومي / صانع قرار',
  roleResearcherTitle: 'باحث ومحلل بيانات',
  dispatchInboxLabel: 'صندوق توجيه الوكالات',
  alertsRadarLabel: 'التنبيهات ورادار السلامة',
  savedReportsShort: 'بلاغاتي المحفوظة',
  bookmarkedTicketsShort: 'البلاغات المرجعية',
  savedPresetsShort: 'فلاتر محفوظة',
  noPinnedItemsYet: 'لا توجد عناصر محفوظة في هذه المساحة بعد.',
  pinnedGuestPrompt: 'سجّل الدخول بحساب Google لمزامنة بلاغاتك ومفضلتك وفلاترك.',
  viewAllActivityBtn: 'عرض كل النشاط المحفوظ',
  guestExplorerName: 'زائر مستكشف',
  guestExplorerSubtitle: 'تصفح بدون تسجيل دخول',
  myProfileAndActivity: 'الملف والنشاط المحفوظ',
  openProfileAria: 'فتح الملف الشخصي والنشاط المحفوظ',
  profileModalTitle: 'الحساب والملف الشخصي',
  profileModalSubtitle: 'هوية موحّدة وتفضيلات متزامنة ونشاط محفوظ عبر جميع الأدوار.',
  tabOverviewPrefs: 'الملف والتفضيلات',
  tabSavedActivity: 'النشاط المحفوظ',
  activeWorkspaceLabel: 'مساحة العمل النشطة',
  accountStatusLabel: 'حالة الحساب',
  cloudSyncedStatus: 'متزامن عبر Google و Firestore',
  guestLocalStatus: 'زائر مستكشف (جلسة محلية)',
  preferencesSectionTitle: 'تفضيلات مساحة العمل والعرض',
  languageSettingLabel: 'لغة الواجهة',
  appearanceSettingLabel: 'نمط الألوان',
  openFullSettingsBtn: 'فتح الإعدادات الكاملة للدور',
  profileDetailsSectionTitle: 'بيانات الهوية في مساحة العمل',
  displayNameLabel: 'الاسم الظاهر',
  agencyOrNeighborhoodLabel: 'الجهة / المؤسسة',
  emailLabel: 'البريد الإلكتروني',
  saveLocalProfileBtn: 'حفظ التغييرات',
  profileSavedConfirm: 'تم تحديث الملف',
  activityReportsTitle: 'بلاغاتي المدنية المحفوظة',
  activityBookmarksTitle: 'البلاغات عالية الأولوية المحفوظة',
  activityPresetsTitle: 'قوالب الفلاتر المحفوظة',
  activityReportsEmpty: 'لا توجد بلاغات 311 محفوظة بعد.',
  activityBookmarksEmpty: 'لا توجد بلاغات مرجعية محفوظة بعد.',
  activityPresetsEmpty: 'لا توجد قوالب فلاتر محفوظة بعد.',
  activityGuestBannerTitle: 'زامن نشاطك عبر جميع الجلسات',
  activityGuestBannerBody:
    'سجّل الدخول بحساب Google لحفظ بلاغاتك المدنية ومراقبة البلاغات عالية الأولوية وحفظ قوالب الفلاتر للمسؤولين والباحثين.',
  goToSectionBtn: 'فتح',
  presetScopeOfficial: 'التوجيه المباشر',
  presetScopeResearcher: 'تحليلات الباحث',
  voiceStartBtn: 'محادثة صوتية',
  voiceStopBtn: 'إيقاف الصوت',
  voiceConnecting: 'جارٍ الاتصال بالصوت المباشر…',
  voiceListening: 'جارٍ الاستماع — تحدّث الآن',
  voiceThinking: 'جارٍ التفكير…',
  voiceSpeaking: 'يتحدث المساعد…',
  voiceMuted: 'الميكروفون مكتوم',
  voiceMuteMicAria: 'كتم الميكروفون',
  voiceUnmuteMicAria: 'تشغيل الميكروفون',
  voiceMuteSpeakerAria: 'كتم صوت المساعد',
  voiceUnmuteSpeakerAria: 'تشغيل صوت المساعد',
  voiceTranscriptTag: 'صوت Gemini المباشر · NYC 311',
  voiceBannerHint: 'مرتبط ببيانات 2026 الموثقة (3,598,826 سجلاً) ودورك النشط.',
  voiceMicDeniedError: 'تم رفض إذن الميكروفون. يرجى السماح بالوصول للميكروفون في المتصفح ثم المحاولة مجدداً.',
  voiceConnectionError: 'تعذّر الاتصال بجلسة الصوت المباشر. يرجى المحاولة مرة أخرى.',
  voiceUnsupportedError: 'التقاط الصوت عبر الميكروفون غير مدعوم في هذا المتصفح.',
  tabProfileDetails: 'تفاصيل الملف الشخصي',
  tabSignOut: 'تسجيل الخروج',
  openProfileCardHint: 'افتح الملف الشخصي والبريد والنشاط المحفوظ',
  emailSignInTitle: 'تسجيل الدخول بالبريد والمزامنة السحابية',
  emailSignInSubtitle: 'احفظ بريدك الإلكتروني في ملفك وسجّل الدخول بحساب Google لمزامنة البلاغات والمفضلة والتفضيلات.',
  emailSignInBtn: 'تسجيل الدخول بالبريد / Google',
  saveEmailBtn: 'حفظ البريد الإلكتروني',
  emailSavedToast: 'تم حفظ البريد الإلكتروني في ملفك الشخصي.',
  emailInvalidError: 'يرجى إدخال بريد إلكتروني صحيح (مثال: name@domain.com).',
  signOutTabTitle: 'جلسة الحساب وتسجيل الخروج',
  signOutTabDesc: 'يمكنك تسجيل الخروج من حسابك المتزامن في أي وقت ومتابعة التصفح كزائر.',
  signedInAsLabel: 'مسجّل الدخول باسم',
  guestSessionTitle: 'التصفح بوضع الزائر',
  guestSessionDesc: 'بيانات ملفك وبريدك محفوظة محلياً في هذا المتصفح. سجّل الدخول للمزامنة عبر الأجهزة.',
};

const ES_SHELL: WorkspaceShellStrings = {
  ...EN_SHELL,
  openSidebarAria: 'Abrir menú de navegación',
  closeSidebarAria: 'Cerrar menú de navegación',
  settingsBtnLabel: 'Ajustes',
  openSettingsAria: 'Abrir panel de ajustes y cuenta',
  closeSettingsAria: 'Cerrar ajustes',
  settingsDrawerTitle: 'Ajustes y Cuenta',
  settingsDrawerSubtitle: 'Perfil, actividad guardada, idioma, apariencia y selector de rol.',
  sectionProfileAccount: 'Perfil y Cuenta',
  sectionAppearanceLanguage: 'Apariencia e Idioma',
  sectionDemoRoleSwitcher: 'Selector de Rol (Demo)',
  demoRoleSwitcherHint: 'Cambia entre Ciudadano, Oficial de Gobierno e Investigador durante presentaciones.',
  sectionNavigation: 'Navegación',
  sectionWorkspace: 'Rol de espacio',
  sectionPinnedSaved: 'Guardados y fijados',
  roleCitizenTitle: 'Ciudadano / Residente NYC',
  roleOfficialTitle: 'Oficial de Gobierno / Alcaldía',
  roleResearcherTitle: 'Investigador / Analista de Datos',
  dispatchInboxLabel: 'Bandeja de Despacho',
  savedReportsShort: 'Reportes guardados',
  bookmarkedTicketsShort: 'Tickets marcados',
  savedPresetsShort: 'Filtros guardados',
  noPinnedItemsYet: 'Aún no hay elementos guardados.',
  pinnedGuestPrompt: 'Inicia sesión con Google para sincronizar reportes, marcadores y filtros.',
  viewAllActivityBtn: 'Ver toda la actividad guardada',
  guestExplorerName: 'Explorador invitado',
  guestExplorerSubtitle: 'Navegando sin iniciar sesión',
  myProfileAndActivity: 'Perfil y actividad guardada',
  profileModalTitle: 'Cuenta y Perfil',
  tabOverviewPrefs: 'Perfil y preferencias',
  tabSavedActivity: 'Actividad guardada',
  activeWorkspaceLabel: 'Espacio activo',
  cloudSyncedStatus: 'Sincronizado con Google y Firestore',
  guestLocalStatus: 'Invitado (sesión local)',
  languageSettingLabel: 'Idioma de la interfaz',
  appearanceSettingLabel: 'Modo de color',
  openFullSettingsBtn: 'Abrir configuración completa',
  saveLocalProfileBtn: 'Guardar cambios',
  profileSavedConfirm: 'Perfil actualizado',
  activityReportsTitle: 'Mis reportes ciudadanos guardados',
  activityBookmarksTitle: 'Tickets prioritarios guardados',
  activityPresetsTitle: 'Filtros guardados',
  goToSectionBtn: 'Abrir',
  voiceStartBtn: 'Voz en vivo',
  voiceStopBtn: 'Detener voz',
  voiceConnecting: 'Conectando voz en vivo…',
  voiceListening: 'Escuchando — habla ahora',
  voiceThinking: 'Pensando…',
  voiceSpeaking: 'Hablando…',
  voiceMuted: 'Micrófono silenciado',
  voiceMuteMicAria: 'Silenciar micrófono',
  voiceUnmuteMicAria: 'Activar micrófono',
  voiceMuteSpeakerAria: 'Silenciar asistente',
  voiceUnmuteSpeakerAria: 'Activar audio del asistente',
  voiceTranscriptTag: 'Voz en vivo Gemini · NYC 311',
  voiceBannerHint: 'Basado en 3,598,826 registros 2026 de NYC 311 y tu rol activo.',
  voiceMicDeniedError: 'Permiso de micrófono denegado. Permite el acceso en tu navegador e inténtalo de nuevo.',
  voiceConnectionError: 'No se pudo conectar la sesión de voz en vivo. Inténtalo de nuevo.',
  tabProfileDetails: 'Detalles del perfil',
  tabSignOut: 'Cerrar sesión',
  openProfileCardHint: 'Abrir perfil, correo y actividad guardada',
  emailSignInTitle: 'Inicio de sesión por correo y sincronización',
  emailSignInBtn: 'Iniciar sesión con Correo / Google',
  saveEmailBtn: 'Guardar correo',
  emailSavedToast: 'Correo electrónico guardado en tu perfil.',
  signOutTabTitle: 'Sesión de cuenta y cierre',
  signedInAsLabel: 'Conectado como',
  guestSessionTitle: 'Navegando en modo invitado',
};

const RU_SHELL: WorkspaceShellStrings = {
  ...EN_SHELL,
  openSidebarAria: 'Открыть навигацию',
  closeSidebarAria: 'Закрыть навигацию',
  settingsBtnLabel: 'Настройки',
  openSettingsAria: 'Открыть настройки и аккаунт',
  closeSettingsAria: 'Закрыть настройки',
  settingsDrawerTitle: 'Настройки и аккаунт',
  settingsDrawerSubtitle: 'Профиль, сохранённая активность, язык, тема и переключение ролей.',
  sectionProfileAccount: 'Профиль и аккаунт',
  sectionAppearanceLanguage: 'Внешний вид и язык',
  sectionDemoRoleSwitcher: 'Переключатель ролей (демо)',
  demoRoleSwitcherHint: 'Переключайтесь между Гражданином, Госслужащим и Исследователем во время демонстраций.',
  sectionNavigation: 'Навигация',
  sectionWorkspace: 'Роль рабочего пространства',
  sectionPinnedSaved: 'Сохранённые',
  roleCitizenTitle: 'Гражданин / Житель NYC',
  roleOfficialTitle: 'Госслужащий / Мэрия',
  roleResearcherTitle: 'Исследователь / Аналитик',
  dispatchInboxLabel: 'Входящие диспетчера',
  savedReportsShort: 'Мои обращения',
  bookmarkedTicketsShort: 'Закладки тикетов',
  savedPresetsShort: 'Пресеты фильтров',
  noPinnedItemsYet: 'Пока нет сохранённых элементов.',
  pinnedGuestPrompt: 'Войдите через Google для синхронизации обращений, закладок и фильтров.',
  viewAllActivityBtn: 'Вся сохранённая активность',
  guestExplorerName: 'Гостевой доступ',
  guestExplorerSubtitle: 'Просмотр без входа',
  myProfileAndActivity: 'Профиль и активность',
  profileModalTitle: 'Аккаунт и профиль',
  tabOverviewPrefs: 'Профиль и настройки',
  tabSavedActivity: 'Сохранённая активность',
  activeWorkspaceLabel: 'Активная роль',
  cloudSyncedStatus: 'Синхронизировано с Google и Firestore',
  guestLocalStatus: 'Гость (локальная сессия)',
  languageSettingLabel: 'Язык интерфейса',
  appearanceSettingLabel: 'Цветовой режим',
  openFullSettingsBtn: 'Открыть полные настройки роли',
  saveLocalProfileBtn: 'Сохранить изменения',
  profileSavedConfirm: 'Профиль обновлён',
  goToSectionBtn: 'Открыть',
  voiceStartBtn: 'Голосовой чат',
  voiceStopBtn: 'Остановить голос',
  voiceConnecting: 'Подключение голоса…',
  voiceListening: 'Слушаю — говорите',
  voiceThinking: 'Думаю…',
  voiceSpeaking: 'Говорю…',
  voiceMuted: 'Микрофон выкл.',
  voiceMuteMicAria: 'Выключить микрофон',
  voiceUnmuteMicAria: 'Включить микрофон',
  voiceMuteSpeakerAria: 'Отключить звук ассистента',
  voiceUnmuteSpeakerAria: 'Включить звук ассистента',
  voiceTranscriptTag: 'Gemini Live Голос · NYC 311',
  voiceBannerHint: 'На основе 3,598,826 записей NYC 311 за 2026 год и вашей активной роли.',
  voiceMicDeniedError: 'Доступ к микрофону запрещён. Разрешите микрофон в браузере и повторите попытку.',
  voiceConnectionError: 'Не удалось подключить голосовой чат. Попробуйте ещё раз.',
  tabProfileDetails: 'Профиль',
  tabSignOut: 'Выйти',
  openProfileCardHint: 'Открыть профиль, email и сохранённую активность',
  emailSignInTitle: 'Вход по email и синхронизация',
  emailSignInBtn: 'Войти через Email / Google',
  saveEmailBtn: 'Сохранить email',
  emailSavedToast: 'Email сохранён в вашем профиле.',
  signOutTabTitle: 'Сессия аккаунта и выход',
  signedInAsLabel: 'Вы вошли как',
  guestSessionTitle: 'Гостевой режим',
};

const ZH_SHELL: WorkspaceShellStrings = {
  ...EN_SHELL,
  openSidebarAria: '打开导航抽屉',
  closeSidebarAria: '关闭导航抽屉',
  settingsBtnLabel: '设置',
  openSettingsAria: '打开设置与账户',
  closeSettingsAria: '关闭设置',
  settingsDrawerTitle: '设置与账户',
  settingsDrawerSubtitle: '个人资料、已保存活动、语言、外观和演示角色切换。',
  sectionProfileAccount: '个人资料与账户',
  sectionAppearanceLanguage: '外观与语言',
  sectionDemoRoleSwitcher: '演示角色切换',
  demoRoleSwitcherHint: '在演示期间切换市民、政府官员和数据研究员视图。',
  sectionNavigation: '导航',
  sectionWorkspace: '工作区角色',
  sectionPinnedSaved: '已保存与置顶',
  roleCitizenTitle: '市民 / 纽约居民',
  roleOfficialTitle: '政府官员 / 市政管理',
  roleResearcherTitle: '数据研究员 / 分析师',
  dispatchInboxLabel: '调度收件箱',
  savedReportsShort: '已保存报告',
  bookmarkedTicketsShort: '收藏工单',
  savedPresetsShort: '筛选预设',
  noPinnedItemsYet: '此工作区暂无已保存项目。',
  pinnedGuestPrompt: '使用 Google 登录以同步报告、收藏工单和筛选预设。',
  viewAllActivityBtn: '查看全部已保存活动',
  guestExplorerName: '访客模式',
  guestExplorerSubtitle: '未登录浏览',
  myProfileAndActivity: '资料与已保存活动',
  profileModalTitle: '账户与个人资料',
  tabOverviewPrefs: '资料与偏好',
  tabSavedActivity: '已保存活动',
  activeWorkspaceLabel: '当前工作区',
  cloudSyncedStatus: '已通过 Google 与 Firestore 同步',
  guestLocalStatus: '访客模式（本地会话）',
  languageSettingLabel: '界面语言',
  appearanceSettingLabel: '颜色模式',
  openFullSettingsBtn: '打开完整角色设置',
  saveLocalProfileBtn: '保存更改',
  profileSavedConfirm: '资料已更新',
  goToSectionBtn: '打开',
  voiceStartBtn: '语音对话',
  voiceStopBtn: '停止语音',
  voiceConnecting: '正在连接实时语音…',
  voiceListening: '正在聆听 — 请说话',
  voiceThinking: '思考中…',
  voiceSpeaking: '正在回答…',
  voiceMuted: '麦克风已静音',
  voiceMuteMicAria: '静音麦克风',
  voiceUnmuteMicAria: '取消麦克风静音',
  voiceMuteSpeakerAria: '静音助手语音',
  voiceUnmuteSpeakerAria: '开启助手语音',
  voiceTranscriptTag: 'Gemini 实时语音 · NYC 311',
  voiceBannerHint: '基于 3,598,826 条 2026 NYC 311 记录与当前角色。',
  tabProfileDetails: '个人资料',
  tabSignOut: '退出登录',
  openProfileCardHint: '打开个人资料、邮箱与已保存活动',
  emailSignInTitle: '邮箱登录与云端同步',
  emailSignInBtn: '使用邮箱 / Google 登录',
  saveEmailBtn: '保存邮箱',
  emailSavedToast: '邮箱地址已保存到个人资料。',
  signOutTabTitle: '账户会话与退出',
  signedInAsLabel: '当前登录账户',
  guestSessionTitle: '访客模式浏览中',
};

const FR_SHELL: WorkspaceShellStrings = {
  ...EN_SHELL,
  settingsBtnLabel: 'Paramètres',
  settingsDrawerTitle: 'Paramètres et compte',
  sectionProfileAccount: 'Profil et compte',
  sectionAppearanceLanguage: 'Apparence et langue',
  sectionDemoRoleSwitcher: 'Sélecteur de rôle (Démo)',
  sectionNavigation: 'Navigation',
  sectionWorkspace: 'Espace / Rôle',
  sectionPinnedSaved: 'Enregistrés',
  roleCitizenTitle: 'Citoyen / Résident NYC',
  roleOfficialTitle: 'Officiel / Mairie',
  roleResearcherTitle: 'Chercheur / Analyste',
  guestExplorerName: 'Explorateur invité',
  guestExplorerSubtitle: 'Navigation sans connexion',
  myProfileAndActivity: 'Profil et activité',
  profileModalTitle: 'Compte et profil',
  tabOverviewPrefs: 'Profil et préférences',
  tabSavedActivity: 'Activité enregistrée',
  languageSettingLabel: 'Langue de l’interface',
  appearanceSettingLabel: 'Mode couleur',
  saveLocalProfileBtn: 'Enregistrer',
  goToSectionBtn: 'Ouvrir',
  voiceStartBtn: 'Chat vocal',
  voiceStopBtn: 'Arrêter la voix',
  voiceConnecting: 'Connexion vocale…',
  voiceListening: 'À l’écoute — parlez',
  voiceThinking: 'Réflexion…',
  voiceSpeaking: 'En train de parler…',
  voiceMuted: 'Micro coupé',
  tabProfileDetails: 'Détails du profil',
  tabSignOut: 'Déconnexion',
  openProfileCardHint: 'Ouvrir le profil, e-mail et activité',
  emailSignInBtn: 'Connexion E-mail / Google',
  saveEmailBtn: 'Enregistrer l’e-mail',
  signedInAsLabel: 'Connecté en tant que',
};

const IT_SHELL: WorkspaceShellStrings = {
  ...EN_SHELL,
  settingsBtnLabel: 'Impostazioni',
  settingsDrawerTitle: 'Impostazioni e account',
  sectionProfileAccount: 'Profilo e account',
  sectionAppearanceLanguage: 'Aspetto e lingua',
  sectionDemoRoleSwitcher: 'Cambio ruolo (Demo)',
  sectionNavigation: 'Navigazione',
  sectionWorkspace: 'Ruolo spazio',
  sectionPinnedSaved: 'Salvati',
  roleCitizenTitle: 'Cittadino / Residente NYC',
  roleOfficialTitle: 'Funzionario / Sindaco',
  roleResearcherTitle: 'Ricercatore / Analista',
  guestExplorerName: 'Ospite esploratore',
  guestExplorerSubtitle: 'Navigazione senza accesso',
  myProfileAndActivity: 'Profilo e attività salvata',
  profileModalTitle: 'Account e profilo',
  tabOverviewPrefs: 'Profilo e preferenze',
  tabSavedActivity: 'Attività salvata',
  languageSettingLabel: 'Lingua interfaccia',
  appearanceSettingLabel: 'Modalità colore',
  saveLocalProfileBtn: 'Salva modifiche',
  goToSectionBtn: 'Apri',
  voiceStartBtn: 'Chat vocale',
  voiceStopBtn: 'Ferma voce',
  voiceListening: 'In ascolto — parla ora',
  voiceThinking: 'Elaborazione…',
  voiceSpeaking: 'Parlando…',
  voiceMuted: 'Microfono disattivato',
  tabProfileDetails: 'Dettagli profilo',
  tabSignOut: 'Esci',
  openProfileCardHint: 'Apri profilo, email e attività',
  emailSignInBtn: 'Accedi con Email / Google',
  saveEmailBtn: 'Salva email',
  signedInAsLabel: 'Accesso effettuato come',
};

const KO_SHELL: WorkspaceShellStrings = {
  ...EN_SHELL,
  settingsBtnLabel: '설정',
  settingsDrawerTitle: '설정 및 계정',
  sectionProfileAccount: '프로필 및 계정',
  sectionAppearanceLanguage: '화면 및 언어',
  sectionDemoRoleSwitcher: '데모 역할 전환',
  sectionNavigation: '탐색',
  sectionWorkspace: '워크스페이스 역할',
  sectionPinnedSaved: '저장 및 고정',
  roleCitizenTitle: '시민 / NYC 주민',
  roleOfficialTitle: '정부 관계자 / 시장실',
  roleResearcherTitle: '데이터 연구원 / 분석가',
  guestExplorerName: '게스트 탐색기',
  guestExplorerSubtitle: '로그인 없이 탐색 중',
  myProfileAndActivity: '프로필 및 저장된 활동',
  profileModalTitle: '계정 및 프로필',
  tabOverviewPrefs: '프로필 및 환경설정',
  tabSavedActivity: '저장된 활동',
  languageSettingLabel: '인터페이스 언어',
  appearanceSettingLabel: '색상 모드',
  saveLocalProfileBtn: '변경 사항 저장',
  goToSectionBtn: '열기',
  voiceStartBtn: '음성 대화',
  voiceStopBtn: '음성 중지',
  voiceListening: '듣는 중 — 말씀하세요',
  voiceThinking: '생각 중…',
  voiceSpeaking: '말하는 중…',
  voiceMuted: '마이크 음소거',
  tabProfileDetails: '프로필 세부정보',
  tabSignOut: '로그아웃',
  openProfileCardHint: '프로필, 이메일 및 저장된 활동 열기',
  emailSignInBtn: '이메일 / Google로 로그인',
  saveEmailBtn: '이메일 저장',
  signedInAsLabel: '로그인 계정',
};

const BN_SHELL: WorkspaceShellStrings = {
  ...EN_SHELL,
  settingsBtnLabel: 'সেটিংস',
  settingsDrawerTitle: 'সেটিংস ও অ্যাকাউন্ট',
  sectionProfileAccount: 'প্রোফাইল ও অ্যাকাউন্ট',
  sectionAppearanceLanguage: 'চেহারা ও ভাষা',
  sectionDemoRoleSwitcher: 'ডেমো ভূমিকা পরিবর্তন',
  sectionNavigation: 'নেভিগেশন',
  sectionWorkspace: 'ওয়ার্কস্পেস ভূমিকা',
  sectionPinnedSaved: 'সংরক্ষিত আইটেম',
  roleCitizenTitle: 'নাগরিক / NYC বাসিন্দা',
  roleOfficialTitle: 'সরকারি কর্মকর্তা',
  roleResearcherTitle: 'ডেটা গবেষক / বিশ্লেষক',
  guestExplorerName: 'অতিথি ব্যবহারকারী',
  guestExplorerSubtitle: 'সাইন ইন ছাড়াই ব্রাউজিং',
  myProfileAndActivity: 'প্রোফাইল ও কার্যক্রম',
  profileModalTitle: 'অ্যাকাউন্ট ও প্রোফাইল',
  tabOverviewPrefs: 'প্রোফাইল ও পছন্দ',
  tabSavedActivity: 'সংরক্ষিত কার্যক্রম',
  saveLocalProfileBtn: 'পরিবর্তন সংরক্ষণ',
  goToSectionBtn: 'খুলুন',
  voiceStartBtn: 'ভয়েস চ্যাট',
  voiceStopBtn: 'ভয়েস বন্ধ করুন',
  voiceListening: 'শুনছি — এখন বলুন',
  voiceThinking: 'চিন্তা করছি…',
  voiceSpeaking: 'বলছি…',
  voiceMuted: 'মাইক মিউট',
  tabProfileDetails: 'প্রোফাইল বিবরণ',
  tabSignOut: 'সাইন আউট',
  openProfileCardHint: 'প্রোফাইল, ইমেইল ও সংরক্ষিত কার্যক্রম খুলুন',
  emailSignInBtn: 'ইমেইল / Google দিয়ে সাইন ইন',
  saveEmailBtn: 'ইমেইল সংরক্ষণ',
  signedInAsLabel: 'সাইন ইন করা অ্যাকাউন্ট',
};

const HT_SHELL: WorkspaceShellStrings = {
  ...EN_SHELL,
  settingsBtnLabel: 'Paramèt',
  settingsDrawerTitle: 'Paramèt ak Kont',
  sectionProfileAccount: 'Pwofil ak Kont',
  sectionAppearanceLanguage: 'Aparans ak Lang',
  sectionDemoRoleSwitcher: 'Chanje Wòl (Demo)',
  sectionNavigation: 'Navigasyon',
  sectionWorkspace: 'Wòl Espas Travay',
  sectionPinnedSaved: 'Eleman Anrejistre',
  roleCitizenTitle: 'Sitwayen / Rezidan NYC',
  roleOfficialTitle: 'Ofisyèl Gouvènman',
  roleResearcherTitle: 'Chèchè / Analis Done',
  guestExplorerName: 'Envite Eksploratè',
  guestExplorerSubtitle: 'Navige san konekte',
  myProfileAndActivity: 'Pwofil ak aktivite',
  profileModalTitle: 'Kont ak Pwofil',
  tabOverviewPrefs: 'Pwofil ak preferans',
  tabSavedActivity: 'Aktivite anrejistre',
  saveLocalProfileBtn: 'Anrejistre',
  goToSectionBtn: 'Louvri',
  voiceStartBtn: 'Chat vokal',
  voiceStopBtn: 'Kanpe vwa',
  voiceListening: 'Ap koute — pale kounye a',
  voiceThinking: 'Ap reflechi…',
  voiceSpeaking: 'Ap pale…',
  voiceMuted: 'Mikwo koupe',
  tabProfileDetails: 'Detay Pwofil',
  tabSignOut: 'Dekonekte',
  openProfileCardHint: 'Louvri pwofil, imèl ak aktivite',
  emailSignInBtn: 'Konekte ak Imèl / Google',
  saveEmailBtn: 'Anrejistre imèl',
  signedInAsLabel: 'Konekte kòm',
};

const SHELL_STRINGS: Record<Language, WorkspaceShellStrings> = {
  en: EN_SHELL,
  ar: AR_SHELL,
  es: ES_SHELL,
  ru: RU_SHELL,
  zh: ZH_SHELL,
  fr: FR_SHELL,
  it: IT_SHELL,
  ko: KO_SHELL,
  bn: BN_SHELL,
  ht: HT_SHELL,
};

export function getWorkspaceShellStrings(language: Language): WorkspaceShellStrings {
  return SHELL_STRINGS[language] ?? EN_SHELL;
}
