import { AiServiceSector, AiTriagePriority, Language } from './types';

export interface DispatchTriageStrings {
  panelTitle: string;
  panelSubtitle: string;
  engineTag: string;
  runQueueBtn: string;
  runningQueueBtn: string;
  rescoreBtn: string;
  testSampleToggle: string;
  hideSandboxBtn: string;
  scoredCountLabel: string; // "{scored}/{total} triaged"
  sandboxTitle: string;
  sandboxSubtitle: string;
  samplePresetsLabel: string;
  customTitleLabel: string;
  customTitlePlaceholder: string;
  customDescLabel: string;
  customDescPlaceholder: string;
  customBoroughLabel: string;
  customAddressLabel: string;
  customAddressPlaceholder: string;
  analyzeReportBtn: string;
  analyzingReportBtn: string;
  addToQueueBtn: string;
  addedToQueueToast: string;
  // Result fields
  priorityLabel: string;
  priorityScoreLabel: string;
  sectorLabel: string;
  confidenceLabel: string;
  recommendedActionLabel: string;
  rationaleLabel: string;
  applyAgencyBtn: string;
  agencyAppliedBadge: string;
  scoreRowBtn: string;
  scoringRowBtn: string;
  notScoredYet: string;
  // Signals
  signalSafety: string;
  signalOutage: string;
  signalCommunity: string;
  // Sort & Filter controls
  sortByLabel: string;
  sortPriorityDesc: string;
  sortConfidenceDesc: string;
  sortReportTime: string;
  filterPriorityAll: string;
  // Priority badges
  priorities: Record<AiTriagePriority, string>;
  // Sector labels
  sectors: Record<AiServiceSector, string>;
  // Table column
  colAiTriage: string;
  // Sample incident presets
  samples: Array<{
    id: string;
    label: string;
    title: string;
    description: string;
    borough: 'manhattan' | 'brooklyn' | 'queens' | 'bronx' | 'staten_island';
    address: string;
  }>;
  // Toasts & errors
  errorPrefix: string;
  batchDoneToast: string; // "{count} reports triaged & scored."
  appliedActionToast: string; // "Applied {agency} dispatch to {ticketId}."
}

const EN_TRIAGE: DispatchTriageStrings = {
  panelTitle: 'AI Triage — Sort, Score & Decide',
  panelSubtitle:
    'Calibrated priority scoring, 4-sector classification, confidence rating, and automated NYC agency routing for incoming 311 reports.',
  engineTag: 'Decisions Engine · Calibrated Scoring',
  runQueueBtn: 'Run AI Triage on Queue',
  runningQueueBtn: 'Scoring Queue...',
  rescoreBtn: 'Re-score Queue',
  testSampleToggle: 'Test New / Sample Report',
  hideSandboxBtn: 'Hide Test Sandbox',
  scoredCountLabel: '{scored} / {total} scored',
  sandboxTitle: 'Test AI Triage on a New or Sample 311 Report',
  sandboxSubtitle:
    'Pick a realistic NYC 311 sample or enter a custom incident to preview calibrated priority, sector, confidence, rationale, and dispatch routing.',
  samplePresetsLabel: 'Quick Sample Reports',
  customTitleLabel: 'Incident Headline',
  customTitlePlaceholder: 'e.g., Strong gas odor coming from apartment hallway on 3rd floor',
  customDescLabel: 'Incident Details',
  customDescPlaceholder: 'Describe hazard severity, utilities affected, street location, or number of residents impacted...',
  customBoroughLabel: 'Borough',
  customAddressLabel: 'Street Address',
  customAddressPlaceholder: 'e.g., 1420 Grand Concourse, Bronx, NY',
  analyzeReportBtn: 'Score & Decide',
  analyzingReportBtn: 'Scoring...',
  addToQueueBtn: 'Add to Live Queue',
  addedToQueueToast: 'Added triaged report to the Live Citizen Ledger.',
  priorityLabel: 'Priority',
  priorityScoreLabel: 'Priority Score',
  sectorLabel: 'Service Sector',
  confidenceLabel: 'Confidence',
  recommendedActionLabel: 'Recommended Dispatch',
  rationaleLabel: 'Rationale',
  applyAgencyBtn: 'Apply Agency',
  agencyAppliedBadge: 'Matched',
  scoreRowBtn: 'AI Triage',
  scoringRowBtn: 'Scoring...',
  notScoredYet: 'Run AI Triage to score',
  signalSafety: 'Life Safety',
  signalOutage: 'Outage Risk',
  signalCommunity: 'Community Scope',
  sortByLabel: 'Sort Queue',
  sortPriorityDesc: 'Sort: Priority Score (High → Low)',
  sortConfidenceDesc: 'Sort: Confidence Score (High → Low)',
  sortReportTime: 'Sort: Report Time (Newest)',
  filterPriorityAll: 'All Priority Levels',
  priorities: {
    Critical: 'Critical',
    High: 'High',
    Medium: 'Medium',
    Low: 'Low',
  },
  sectors: {
    'Roads & Traffic': 'Roads & Traffic',
    'Housing & Buildings': 'Housing & Buildings',
    'Public Health & Environment': 'Public Health & Environment',
    'Water & Sewer': 'Water & Sewer',
  },
  colAiTriage: 'AI Triage Score & Routing',
  samples: [
    {
      id: 'sample_gas',
      label: 'Gas Leak Odor (Bronx)',
      title: 'Strong natural gas smell in 6-story residential lobby',
      description:
        'Multiple tenants on floors 1-3 smell sulfur/gas near the boiler stairwell. Residents are evacuating onto the sidewalk.',
      borough: 'bronx',
      address: '1420 Grand Concourse, Bronx, NY',
    },
    {
      id: 'sample_water',
      label: 'Flooded Manhole (Brooklyn)',
      title: 'Water main surging & flooding intersection near subway stairs',
      description:
        'Fast-rising brown water covering both lanes of Flatbush Ave and pooling near ConEd utility grates; traffic stalled.',
      borough: 'brooklyn',
      address: '890 Flatbush Ave, Brooklyn, NY',
    },
    {
      id: 'sample_heat',
      label: 'No Heat 24h (Queens)',
      title: 'Building-wide heat and hot water outage for 28 hours',
      description:
        '42-unit apartment building without heat while outdoor temperatures drop below 30°F; elderly residents affected.',
      borough: 'queens',
      address: '37-14 82nd St, Jackson Heights, NY',
    },
    {
      id: 'sample_pothole',
      label: 'Park Bench Paint (Staten Island)',
      title: 'Peeling paint on two park benches near walkway',
      description:
        'Minor cosmetic wear on wooden park bench slats along the south walking path; benches remain sturdy and usable.',
      borough: 'staten_island',
      address: '450 Victory Blvd, Staten Island, NY',
    },
  ],
  errorPrefix: 'AI Triage Error:',
  batchDoneToast: 'AI Triage completed for {count} incident reports.',
  appliedActionToast: 'Applied recommended dispatch ({agency}) to {ticketId}.',
};

const AR_TRIAGE: DispatchTriageStrings = {
  panelTitle: 'الفرز الذكي بالذكاء الاصطناعي — الفرز والتقييم واتخاذ القرار',
  panelSubtitle:
    'تقييم معاير لمستوى الأولوية، وتصنيف القطاعات الأربعة، ودرجة الثقة، والتوجيه التلقائي لوكالات نيويورك للبلاغات الواردة.',
  engineTag: 'محرك القرارات · تقييم معاير',
  runQueueBtn: 'تشغيل الفرز الذكي للقائمة',
  runningQueueBtn: 'جارٍ تقييم القائمة...',
  rescoreBtn: 'إعادة تقييم القائمة',
  testSampleToggle: 'اختبار بلاغ جديد / تجريبي',
  hideSandboxBtn: 'إخفاء نافذة الاختبار',
  scoredCountLabel: 'تم تقييم {scored} / {total}',
  sandboxTitle: 'اختبار الفرز الذكي على بلاغ 311 جديد أو تجريبي',
  sandboxSubtitle:
    'اختر نموذجاً واقعياً من بلاغات نيويورك 311 أو أدخل بلاغاً مخصصاً لمعاينة الأولوية والقطاع ونسبة الثقة والتبرير والجهة الموصى بها.',
  samplePresetsLabel: 'بلاغات تجريبية سريعة',
  customTitleLabel: 'عنوان البلاغ',
  customTitlePlaceholder: 'مثال: رائحة غاز طبيعي قوية في ممر الطابق الثالث',
  customDescLabel: 'تفاصيل البلاغ',
  customDescPlaceholder: 'صف مستوى الخطورة والمرافق المتأثرة والموقع وعدد السكان المتضررين...',
  customBoroughLabel: 'الحي (Borough)',
  customAddressLabel: 'العنوان',
  customAddressPlaceholder: 'مثال: 1420 Grand Concourse, Bronx, NY',
  analyzeReportBtn: 'تقييم واتخاذ القرار',
  analyzingReportBtn: 'جارٍ التحليل...',
  addToQueueBtn: 'إضافة إلى السجل الحي',
  addedToQueueToast: 'تمت إضافة البلاغ المُقيَّم إلى سجل البلاغات الحية.',
  priorityLabel: 'الأولوية',
  priorityScoreLabel: 'درجة الأولوية',
  sectorLabel: 'قطاع الخدمة',
  confidenceLabel: 'نسبة الثقة',
  recommendedActionLabel: 'التوجيه الموصى به',
  rationaleLabel: 'سبب التصنيف',
  applyAgencyBtn: 'تطبيق الجهة',
  agencyAppliedBadge: 'مطابق',
  scoreRowBtn: 'فرز ذكي',
  scoringRowBtn: 'جارٍ التقييم...',
  notScoredYet: 'شغّل الفرز الذكي للتقييم',
  signalSafety: 'سلامة الأرواح',
  signalOutage: 'انقطاع الخدمة',
  signalCommunity: 'النطاق المجتمعي',
  sortByLabel: 'ترتيب القائمة',
  sortPriorityDesc: 'الترتيب: درجة الأولوية (الأعلى أولاً)',
  sortConfidenceDesc: 'الترتيب: درجة الثقة (الأعلى أولاً)',
  sortReportTime: 'الترتيب: وقت البلاغ (الأحدث)',
  filterPriorityAll: 'جميع مستويات الأولوية',
  priorities: {
    Critical: 'حرج',
    High: 'مرتفع',
    Medium: 'متوسط',
    Low: 'منخفض',
  },
  sectors: {
    'Roads & Traffic': 'الطرق والمرور',
    'Housing & Buildings': 'الإسكان والمباني',
    'Public Health & Environment': 'الصحة العامة والبيئة',
    'Water & Sewer': 'المياه والصرف الصحي',
  },
  colAiTriage: 'تقييم وتوجيه الفرز الذكي',
  samples: [
    {
      id: 'sample_gas',
      label: 'تسرب غاز (برونكس)',
      title: 'Strong natural gas smell in 6-story residential lobby',
      description:
        'Multiple tenants on floors 1-3 smell sulfur/gas near the boiler stairwell. Residents are evacuating onto the sidewalk.',
      borough: 'bronx',
      address: '1420 Grand Concourse, Bronx, NY',
    },
    {
      id: 'sample_water',
      label: 'غرق فتحة تصريف (بروكلين)',
      title: 'Water main surging & flooding intersection near subway stairs',
      description:
        'Fast-rising brown water covering both lanes of Flatbush Ave and pooling near ConEd utility grates; traffic stalled.',
      borough: 'brooklyn',
      address: '890 Flatbush Ave, Brooklyn, NY',
    },
    {
      id: 'sample_heat',
      label: 'انقطاع التدفئة 28 ساعة (كوينز)',
      title: 'Building-wide heat and hot water outage for 28 hours',
      description:
        '42-unit apartment building without heat while outdoor temperatures drop below 30°F; elderly residents affected.',
      borough: 'queens',
      address: '37-14 82nd St, Jackson Heights, NY',
    },
    {
      id: 'sample_pothole',
      label: 'صيانة مقعد حديقة (ستاتن آيلاند)',
      title: 'Peeling paint on two park benches near walkway',
      description:
        'Minor cosmetic wear on wooden park bench slats along the south walking path; benches remain sturdy and usable.',
      borough: 'staten_island',
      address: '450 Victory Blvd, Staten Island, NY',
    },
  ],
  errorPrefix: 'خطأ في الفرز الذكي:',
  batchDoneToast: 'اكتمل الفرز والتقييم الذكي لعدد {count} بلاغات.',
  appliedActionToast: 'تم تطبيق توجيه جهة ({agency}) على البلاغ {ticketId}.',
};

const ES_TRIAGE: DispatchTriageStrings = {
  ...EN_TRIAGE,
  panelTitle: 'Triaje IA — Ordenar, Puntuar y Decidir',
  panelSubtitle:
    'Puntuación calibrada de prioridad, clasificación en 4 sectores, nivel de confianza y enrutamiento de agencias de NYC.',
  engineTag: 'Motor de Decisiones · Puntuación Calibrada',
  runQueueBtn: 'Ejecutar Triaje IA en Cola',
  runningQueueBtn: 'Evaluando cola...',
  rescoreBtn: 'Reevaluar cola',
  testSampleToggle: 'Probar Reporte Nuevo / Muestra',
  hideSandboxBtn: 'Ocultar prueba',
  scoredCountLabel: '{scored} / {total} evaluados',
  sandboxTitle: 'Probar Triaje IA en un Reporte 311 Nuevo o de Muestra',
  sandboxSubtitle:
    'Elige un ejemplo realista de NYC 311 o escribe un incidente personalizado para ver prioridad, sector, confianza y agencia recomendada.',
  samplePresetsLabel: 'Reportes de muestra rápidos',
  customTitleLabel: 'Título del incidente',
  customDescLabel: 'Detalles del incidente',
  customBoroughLabel: 'Condado',
  customAddressLabel: 'Dirección',
  analyzeReportBtn: 'Puntuar y Decidir',
  analyzingReportBtn: 'Evaluando...',
  addToQueueBtn: 'Añadir a la cola en vivo',
  addedToQueueToast: 'Reporte evaluado añadido al registro en vivo.',
  priorityLabel: 'Prioridad',
  priorityScoreLabel: 'Puntaje de prioridad',
  sectorLabel: 'Sector de servicio',
  confidenceLabel: 'Confianza',
  recommendedActionLabel: 'Despacho recomendado',
  rationaleLabel: 'Justificación',
  applyAgencyBtn: 'Aplicar agencia',
  agencyAppliedBadge: 'Asignada',
  scoreRowBtn: 'Triaje IA',
  scoringRowBtn: 'Evaluando...',
  notScoredYet: 'Ejecutar Triaje IA',
  signalSafety: 'Seguridad vital',
  signalOutage: 'Riesgo de corte',
  signalCommunity: 'Impacto vecinal',
  sortByLabel: 'Ordenar cola',
  sortPriorityDesc: 'Orden: Puntaje de prioridad (Mayor → Menor)',
  sortConfidenceDesc: 'Orden: Confianza (Mayor → Menor)',
  sortReportTime: 'Orden: Hora del reporte (Más reciente)',
  filterPriorityAll: 'Todos los niveles de prioridad',
  priorities: {
    Critical: 'Crítica',
    High: 'Alta',
    Medium: 'Media',
    Low: 'Baja',
  },
  sectors: {
    'Roads & Traffic': 'Vías y Tráfico',
    'Housing & Buildings': 'Vivienda y Edificios',
    'Public Health & Environment': 'Salud Pública y Ambiente',
    'Water & Sewer': 'Agua y Alcantarillado',
  },
  colAiTriage: 'Triaje IA y Despacho',
  errorPrefix: 'Error de Triaje IA:',
  batchDoneToast: 'Triaje IA completado para {count} reportes.',
  appliedActionToast: 'Agencia recomendada ({agency}) aplicada a {ticketId}.',
};

const RU_TRIAGE: DispatchTriageStrings = {
  ...EN_TRIAGE,
  panelTitle: 'ИИ-сортировка — Оценка и Решение',
  panelSubtitle:
    'Калиброванная оценка приоритета, классификация по 4 секторам, уверенность и маршрутизация по службам Нью-Йорка.',
  engineTag: 'Модуль решений · Калиброванная оценка',
  runQueueBtn: 'Запустить ИИ-сортировку очереди',
  runningQueueBtn: 'Оценка очереди...',
  rescoreBtn: 'Переоценить очередь',
  testSampleToggle: 'Тест нового / примера заявки',
  hideSandboxBtn: 'Скрыть тест',
  scoredCountLabel: 'Оценено {scored} / {total}',
  sandboxTitle: 'Тест ИИ-сортировки на новой или тестовой заявке 311',
  samplePresetsLabel: 'Быстрые примеры',
  customTitleLabel: 'Заголовок инцидента',
  customDescLabel: 'Описание инцидента',
  customBoroughLabel: 'Боро',
  customAddressLabel: 'Адрес',
  analyzeReportBtn: 'Оценить и решить',
  analyzingReportBtn: 'Оценка...',
  addToQueueBtn: 'Добавить в очередь',
  addedToQueueToast: 'Оценённая заявка добавлена в живой реестр.',
  priorityLabel: 'Приоритет',
  priorityScoreLabel: 'Балл приоритета',
  sectorLabel: 'Сектор услуг',
  confidenceLabel: 'Уверенность',
  recommendedActionLabel: 'Рекомендуемая служба',
  rationaleLabel: 'Обоснование',
  applyAgencyBtn: 'Назначить службу',
  agencyAppliedBadge: 'Назначено',
  scoreRowBtn: 'ИИ-оценка',
  scoringRowBtn: 'Оценка...',
  notScoredYet: 'Запустите ИИ-оценку',
  signalSafety: 'Угроза жизни',
  signalOutage: 'Авария сети',
  signalCommunity: 'Масштаб',
  sortByLabel: 'Сортировка',
  sortPriorityDesc: 'Сортировка: Приоритет (высокий → низкий)',
  sortConfidenceDesc: 'Сортировка: Уверенность (высокая → низкая)',
  sortReportTime: 'Сортировка: Время подачи (новые)',
  filterPriorityAll: 'Все уровни приоритета',
  priorities: {
    Critical: 'Критический',
    High: 'Высокий',
    Medium: 'Средний',
    Low: 'Низкий',
  },
  sectors: {
    'Roads & Traffic': 'Дороги и трафик',
    'Housing & Buildings': 'Жильё и здания',
    'Public Health & Environment': 'Экология и здоровье',
    'Water & Sewer': 'Вода и канализация',
  },
  colAiTriage: 'ИИ-приоритет и маршрут',
  errorPrefix: 'Ошибка ИИ-сортировки:',
  batchDoneToast: 'ИИ-оценка завершена для {count} заявок.',
  appliedActionToast: 'Служба ({agency}) назначена для {ticketId}.',
};

const ZH_TRIAGE: DispatchTriageStrings = {
  ...EN_TRIAGE,
  panelTitle: 'AI 智能分诊 — 排序、评分与决策',
  panelSubtitle: '针对 NYC 311 实时工单的校准优先级评分、四大服务领域分类、置信度及建议派遣机构。',
  engineTag: '决策引擎 · 校准评分',
  runQueueBtn: '对队列运行 AI 分诊',
  runningQueueBtn: '正在评分...',
  rescoreBtn: '重新评分队列',
  testSampleToggle: '测试新报告 / 示例',
  hideSandboxBtn: '隐藏测试面板',
  scoredCountLabel: '已评分 {scored} / {total}',
  sandboxTitle: '测试新报告或示例 311 工单的 AI 分诊',
  samplePresetsLabel: '快速示例工单',
  customTitleLabel: '事件标题',
  customDescLabel: '事件详情',
  customBoroughLabel: '行政区',
  customAddressLabel: '街道地址',
  analyzeReportBtn: '评分并决策',
  analyzingReportBtn: '正在评估...',
  addToQueueBtn: '添加到实时队列',
  addedToQueueToast: '已将分诊后的工单加入实时台账。',
  priorityLabel: '优先级',
  priorityScoreLabel: '优先级得分',
  sectorLabel: '服务领域',
  confidenceLabel: '置信度',
  recommendedActionLabel: '建议派遣机构',
  rationaleLabel: '判定依据',
  applyAgencyBtn: '应用机构',
  agencyAppliedBadge: '已匹配',
  scoreRowBtn: 'AI 分诊',
  scoringRowBtn: '评分中...',
  notScoredYet: '运行 AI 分诊以评分',
  signalSafety: '生命安全风险',
  signalOutage: '设施中断',
  signalCommunity: '社区影响',
  sortByLabel: '队列排序',
  sortPriorityDesc: '排序：优先级得分（高 → 低）',
  sortConfidenceDesc: '排序：置信度（高 → 低）',
  sortReportTime: '排序：上报时间（最新）',
  filterPriorityAll: '全部优先级',
  priorities: {
    Critical: '紧急',
    High: '高',
    Medium: '中',
    Low: '低',
  },
  sectors: {
    'Roads & Traffic': '道路与交通',
    'Housing & Buildings': '住房与建筑',
    'Public Health & Environment': '公共卫生与环境',
    'Water & Sewer': '供水与排水',
  },
  colAiTriage: 'AI 分诊评分与派遣',
  errorPrefix: 'AI 分诊错误：',
  batchDoneToast: '已完成 {count} 条工单的 AI 分诊与评分。',
  appliedActionToast: '已将建议派遣机构（{agency}）应用于 {ticketId}。',
};

const FR_TRIAGE: DispatchTriageStrings = {
  ...EN_TRIAGE,
  panelTitle: 'Triage IA — Trier, Noter et Décider',
  panelSubtitle:
    'Score de priorité calibré, classification en 4 secteurs, indice de confiance et orientation vers les agences NYC.',
  engineTag: 'Moteur de Décision · Score Calibré',
  runQueueBtn: 'Lancer le Triage IA',
  runningQueueBtn: 'Évaluation...',
  rescoreBtn: 'Réévaluer la file',
  testSampleToggle: 'Tester un rapport / exemple',
  hideSandboxBtn: 'Masquer le test',
  scoredCountLabel: '{scored} / {total} évalués',
  analyzeReportBtn: 'Noter et Décider',
  analyzingReportBtn: 'Évaluation...',
  addToQueueBtn: 'Ajouter à la file',
  priorityLabel: 'Priorité',
  priorityScoreLabel: 'Score de priorité',
  sectorLabel: 'Secteur',
  confidenceLabel: 'Confiance',
  recommendedActionLabel: 'Dispatch recommandé',
  rationaleLabel: 'Justification',
  applyAgencyBtn: 'Appliquer',
  agencyAppliedBadge: 'Assigné',
  scoreRowBtn: 'Triage IA',
  sortByLabel: 'Trier la file',
  sortPriorityDesc: 'Tri : Score de priorité (Décroissant)',
  sortConfidenceDesc: 'Tri : Confiance (Décroissant)',
  sortReportTime: 'Tri : Heure du signalement',
  filterPriorityAll: 'Toutes les priorités',
  priorities: { Critical: 'Critique', High: 'Élevée', Medium: 'Moyenne', Low: 'Faible' },
  sectors: {
    'Roads & Traffic': 'Routes & Trafic',
    'Housing & Buildings': 'Logement & Bâtiments',
    'Public Health & Environment': 'Santé Publique & Env.',
    'Water & Sewer': 'Eau & Assainissement',
  },
  colAiTriage: 'Score Triage IA & Agence',
};

const IT_TRIAGE: DispatchTriageStrings = {
  ...EN_TRIAGE,
  panelTitle: 'Triage IA — Ordina, Valuta e Decidi',
  runQueueBtn: 'Avvia Triage IA sulla coda',
  runningQueueBtn: 'Valutazione...',
  testSampleToggle: 'Testa Nuovo / Esempio',
  analyzeReportBtn: 'Valuta e Decidi',
  priorityLabel: 'Priorità',
  sectorLabel: 'Settore',
  confidenceLabel: 'Affidabilità',
  recommendedActionLabel: 'Invio consigliato',
  applyAgencyBtn: 'Applica agenzia',
  sortPriorityDesc: 'Ordine: Punteggio priorità (Alto → Basso)',
  sortConfidenceDesc: 'Ordine: Affidabilità (Alto → Basso)',
  sortReportTime: 'Ordine: Ora segnalazione',
  filterPriorityAll: 'Tutte le priorità',
  priorities: { Critical: 'Critica', High: 'Alta', Medium: 'Media', Low: 'Bassa' },
  colAiTriage: 'Punteggio Triage IA',
};

const KO_TRIAGE: DispatchTriageStrings = {
  ...EN_TRIAGE,
  panelTitle: 'AI 분류 — 정렬, 점수화 및 결정',
  runQueueBtn: '대기열 AI 분류 실행',
  runningQueueBtn: '점수 계산 중...',
  testSampleToggle: '새 신고 / 샘플 테스트',
  analyzeReportBtn: '점수화 및 결정',
  priorityLabel: '우선순위',
  sectorLabel: '서비스 분야',
  confidenceLabel: '신뢰도',
  recommendedActionLabel: '권장 출동 기관',
  applyAgencyBtn: '기관 적용',
  sortPriorityDesc: '정렬: 우선순위 점수 (높은 순)',
  sortConfidenceDesc: '정렬: 신뢰도 (높은 순)',
  sortReportTime: '정렬: 신고 시간 (최신 순)',
  filterPriorityAll: '모든 우선순위',
  priorities: { Critical: '긴급', High: '높음', Medium: '보통', Low: '낮음' },
  colAiTriage: 'AI 분류 점수 및 배정',
};

const BN_TRIAGE: DispatchTriageStrings = {
  ...EN_TRIAGE,
  panelTitle: 'এআই ট্রায়াজ — বাছাই, স্কোর ও সিদ্ধান্ত',
  runQueueBtn: 'তালিকায় এআই ট্রায়াজ চালান',
  runningQueueBtn: 'মূল্যায়ন চলছে...',
  testSampleToggle: 'নতুন / নমুনা রিপোর্ট পরীক্ষা',
  analyzeReportBtn: 'স্কোর ও সিদ্ধান্ত নিন',
  priorityLabel: 'অগ্রাধিকার',
  sectorLabel: 'সেবা খাত',
  confidenceLabel: 'আস্থা',
  recommendedActionLabel: 'প্রস্তাবিত সংস্থা',
  applyAgencyBtn: 'সংস্থা প্রয়োগ করুন',
  sortPriorityDesc: 'সাজান: অগ্রাধিকার স্কোর (বেশি → কম)',
  sortConfidenceDesc: 'সাজান: আস্থার স্কোর (বেশি → কম)',
  sortReportTime: 'সাজান: রিপোর্টের সময়',
  filterPriorityAll: 'সব অগ্রাধিকার স্তর',
  priorities: { Critical: 'জরুরি', High: 'উচ্চ', Medium: 'মাঝারি', Low: 'নিম্ন' },
  colAiTriage: 'এআই ট্রায়াজ ও রাউটিং',
};

const HT_TRIAGE: DispatchTriageStrings = {
  ...EN_TRIAGE,
  panelTitle: 'Triyaj IA — Klase, Note epi Deside',
  runQueueBtn: 'Lanse Triyaj IA sou lis la',
  runningQueueBtn: 'Ap evalye...',
  testSampleToggle: 'Teste Nouvo / Egzanp Rapò',
  analyzeReportBtn: 'Note epi Deside',
  priorityLabel: 'Priyorite',
  sectorLabel: 'Sektè Sèvis',
  confidenceLabel: 'Konfyans',
  recommendedActionLabel: 'Ajans Rekòmande',
  applyAgencyBtn: 'Aplike Ajans',
  sortPriorityDesc: 'Klase: Nòt Priyorite (Pi wo anvan)',
  sortConfidenceDesc: 'Klase: Konfyans (Pi wo anvan)',
  sortReportTime: 'Klase: Lè Rapò a',
  filterPriorityAll: 'Tout Nivo Priyorite',
  priorities: { Critical: 'Kritik', High: 'Wo', Medium: 'Mwayen', Low: 'Ba' },
  colAiTriage: 'Triyaj IA ak Ajans',
};

const DISPATCH_TRIAGE_STRINGS: Record<Language, DispatchTriageStrings> = {
  en: EN_TRIAGE,
  ar: AR_TRIAGE,
  es: ES_TRIAGE,
  ru: RU_TRIAGE,
  zh: ZH_TRIAGE,
  fr: FR_TRIAGE,
  it: IT_TRIAGE,
  ko: KO_TRIAGE,
  bn: BN_TRIAGE,
  ht: HT_TRIAGE,
};

export function getDispatchTriageStrings(language: Language): DispatchTriageStrings {
  return DISPATCH_TRIAGE_STRINGS[language] ?? EN_TRIAGE;
}
