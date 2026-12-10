import {
  BoroughId,
  BoroughMetrics,
  CivicTicket,
  IncidentCategory,
  PersonaRole,
  SafetyBadge,
} from '../types';

export const NYC_311_DATASET_STATS = {
  filteredRecords: 3598826,
  totalRawRequests: '22.8M',
  yearSpan: '2020–2026',
  agencies: ['NYPD', 'DSNY', 'DOT', 'HPD', 'DPR', 'TLC', 'FDNY', 'DEP'] as const,
};

export const NYC_2026_KPIS = [
  {
    id: 'requests',
    label: 'Verified 311 Intelligence Corpus',
    labelAr: '3,598,826 سجل موثق (3.60M)',
    value: '3,598,826',
    delta: 'Verified from 22.8M NYC requests (3.60M)',
    context: 'NYPD · HPD · DSNY · DOT · DEP · DPR · TLC · FDNY',
  },
  {
    id: 'triage',
    label: 'Median Emergency Triage',
    labelAr: 'متوسط وقت الفرز الطارئ',
    value: '4.1 hrs',
    delta: '-38% with 200m clustering',
    context: 'FDNY / ConEd / DEP joint SLA',
  },
  {
    id: 'dedup',
    label: '200m Duplicate Reduction',
    labelAr: 'توحيد البلاغات ضمن 200 متر',
    value: '88.4%',
    delta: '412,600 redundant dispatches avoided',
    context: 'Geospatial Haversine engine',
  },
  {
    id: 'equity',
    label: 'Borough Equity Index',
    labelAr: 'مؤشر العدالة بين الأحياء',
    value: '94.2 / 100',
    delta: '+11.8 pts in underserved tracts',
    context: 'Weighted per-capita coverage',
  },
];

export const BOROUGH_DATA: BoroughMetrics[] = [
  {
    id: 'manhattan',
    name: 'Manhattan',
    nameAr: 'مانهاتن',
    code: 'MN',
    population: 1694251,
    openTickets: 35286,
    avgResolutionHours: 118.6,
    equityIndex: 94.8,
    crewAllocation: 66,
    vulnerableCorridors: 14,
    centerLat: 40.7831,
    centerLng: -73.9712,
    topIssue: 'Residential Noise & TLC Curbside Compliance',
    topIssueAr: 'ضوضاء المجمعات السكنية وتنظيم سيارات الأجرة',
    slaCompliancePct: 64.2,
    perCapitaCoverage: 3.42,
  },
  {
    id: 'brooklyn',
    name: 'Brooklyn',
    nameAr: 'بروكلين',
    code: 'BK',
    population: 2736074,
    openTickets: 66247,
    avgResolutionHours: 137.8,
    equityIndex: 91.4,
    crewAllocation: 96,
    vulnerableCorridors: 27,
    centerLat: 40.6782,
    centerLng: -73.9442,
    topIssue: 'Illegal Parking, Sanitation & Flooded Manholes',
    topIssueAr: 'الوقوف المخالف والنظافة وغرف التفتيش المغمورة',
    slaCompliancePct: 61.4,
    perCapitaCoverage: 2.94,
  },
  {
    id: 'queens',
    name: 'Queens',
    nameAr: 'كوينز',
    code: 'QN',
    population: 2405464,
    openTickets: 58045,
    avgResolutionHours: 145.9,
    equityIndex: 90.2,
    crewAllocation: 76,
    vulnerableCorridors: 24,
    centerLat: 40.7282,
    centerLng: -73.7949,
    topIssue: 'Street Conditions, Downed Wires & Sanitation',
    topIssueAr: 'حالة الشوارع والأسلاك الكهربائية والنظافة',
    slaCompliancePct: 59.8,
    perCapitaCoverage: 2.76,
  },
  {
    id: 'bronx',
    name: 'The Bronx',
    nameAr: 'برونكس',
    code: 'BX',
    population: 1472654,
    openTickets: 54328,
    avgResolutionHours: 162.4,
    equityIndex: 87.6,
    crewAllocation: 58,
    vulnerableCorridors: 31,
    centerLat: 40.8448,
    centerLng: -73.8648,
    topIssue: 'Housing/Heat, Gas Odor & Multi-Unit Fire Safety',
    topIssueAr: 'التدفئة والإسكان وتسرب الغاز وسلامة المباني',
    slaCompliancePct: 55.4,
    perCapitaCoverage: 3.18,
  },
  {
    id: 'staten_island',
    name: 'Staten Island',
    nameAr: 'جزيرة ستاتن',
    code: 'SI',
    population: 495747,
    openTickets: 7061,
    avgResolutionHours: 114.4,
    equityIndex: 95.2,
    crewAllocation: 24,
    vulnerableCorridors: 8,
    centerLat: 40.5795,
    centerLng: -74.1502,
    topIssue: 'Park Hazards, Drainage & Street Lighting',
    topIssueAr: 'مخاطر الحدائق وتصريف السيول وإنارة الشوارع',
    slaCompliancePct: 66.1,
    perCapitaCoverage: 3.89,
  },
];

export const PERSONA_PROFILES: Record<
  PersonaRole,
  {
    title: string;
    titleAr: string;
    department: string;
    priorityBrief: string;
    priorityBriefAr: string;
    recommendedFocus: string;
    kpiHighlight: string;
  }
> = {
  mayor: {
    title: 'Mayor & Policy Director',
    titleAr: 'العمدة ومدير السياسات العامة',
    department: 'Office of Citywide Operations',
    priorityBrief:
      'Focus on narrowing the 6.7-point Geographic Equity Index spread between Bronx HPD heating corridors and Lower Manhattan ahead of winter storm readiness.',
    priorityBriefAr:
      'التركيز على تقليص فجوة العدالة الجغرافية البالغة 6.7 نقاط بين ممرات برونكس السكنية وجنوب مانهاتن قبل موسم الشتاء.',
    recommendedFocus: 'Cross-Borough Equity & Budget ROI',
    kpiHighlight: '94.2 Equity Index (+11.8 pts YoY)',
  },
  dispatch: {
    title: 'Agency Dispatch Lead',
    titleAr: 'قائد عمليات التوجيه البلدي',
    department: 'NYPD · DSNY · DOT · FDNY · DEP Joint Desk',
    priorityBrief:
      '18 active 311 hotspots mapped across all 5 boroughs covering Noise, Sanitation, Street Condition, Illegal Parking, Housing/Heat, Park Hazards, Taxi, and Fire Safety.',
    priorityBriefAr:
      'تم رصد بؤر 311 النشطة عبر الأحياء الخمسة في مجالات الضوضاء والنظافة والشوارع والوقوف المخالف والإسكان والحدائق والتاكسي والسلامة من الحريق.',
    recommendedFocus: 'Crew Utilization & 200m Ticket Merge',
    kpiHighlight: '4.1 hrs Median Emergency Triage',
  },
  analyst: {
    title: 'Community Board Analyst',
    titleAr: 'محلل مجلس الحي المحلي',
    department: 'District Service Cabinet',
    priorityBrief:
      'Audit 3,598,826 Verified Records (3.60M) across NYPD, HPD, DSNY, DOT, DEP, DPR, TLC, and FDNY at 93.86% closure, 60.5% SLA vs 85.0% target, and 140.27h avg / 7.32h median resolution.',
    priorityBriefAr:
      'تدقيق 3,598,826 سجل موثق (3.60M) عبر 8 هيئات بلدية بمعدل إغلاق 93.86% والتزام SLA 60.5% مقابل هدف 85.0% ومتوسط 140.27 ساعة ووسيط 7.32 ساعة.',
    recommendedFocus: 'District SLA Audits & Vulnerable Tracts',
    kpiHighlight: '88.4% Duplicate Reduction',
  },
  citizen: {
    title: 'NYC Resident / Citizen',
    titleAr: 'مواطن ومقيم في نيويورك',
    department: 'Public Portal & Safety Academy',
    priorityBrief:
      'Drop an exact intersection pin on Google Maps with live 200-meter duplicate detection, query the bilingual Gemini Copilot, and earn 3D safety certifications.',
    priorityBriefAr:
      'حدد موقع التقاطع بدقة على خرائط Google مع كشف البلاغات المكررة ضمن 200 متر، واستشر مساعد الذكاء الاصطناعي ثنائي اللغة.',
    recommendedFocus: 'Live Block Status & 3D Safety Readiness',
    kpiHighlight: '4 Playable 3D Safety Missions',
  },
};

export const CATEGORY_META: Record<
  IncidentCategory,
  {
    label: string;
    labelAr: string;
    shortLabel: string;
    agency: string;
    color: string;
    borderColor: string;
    glyph: string;
    defaultSeverity: 'Critical' | 'High' | 'Moderate';
  }
> = {
  noise_complaint: {
    label: 'Noise',
    labelAr: 'الضوضاء',
    shortLabel: 'Noise',
    agency: 'NYPD / DEP',
    color: '#7C3AED',
    borderColor: '#5B21B6',
    glyph: 'N',
    defaultSeverity: 'Moderate',
  },
  sanitation: {
    label: 'Sanitation',
    labelAr: 'النظافة والنفايات',
    shortLabel: 'Sanitation',
    agency: 'DSNY',
    color: '#0D9488',
    borderColor: '#115E59',
    glyph: 'S',
    defaultSeverity: 'Moderate',
  },
  street_infrastructure: {
    label: 'Street Condition',
    labelAr: 'حالة الشوارع',
    shortLabel: 'Street',
    agency: 'NYC DOT',
    color: '#D97706',
    borderColor: '#92400E',
    glyph: 'R',
    defaultSeverity: 'High',
  },
  illegal_parking: {
    label: 'Illegal Parking',
    labelAr: 'الوقوف المخالف',
    shortLabel: 'Parking',
    agency: 'NYPD Traffic',
    color: '#2563EB',
    borderColor: '#1E40AF',
    glyph: 'P',
    defaultSeverity: 'Moderate',
  },
  housing_heat: {
    label: 'Housing / Heat',
    labelAr: 'الإسكان والتدفئة',
    shortLabel: 'Housing',
    agency: 'NYC HPD',
    color: '#EA580C',
    borderColor: '#9A3412',
    glyph: 'H',
    defaultSeverity: 'High',
  },
  park_hazards: {
    label: 'Park Hazards',
    labelAr: 'مخاطر الحدائق',
    shortLabel: 'Parks',
    agency: 'NYC DPR',
    color: '#16A34A',
    borderColor: '#166534',
    glyph: 'K',
    defaultSeverity: 'High',
  },
  taxi_tlc: {
    label: 'Taxi / TLC',
    labelAr: 'سيارات الأجرة TLC',
    shortLabel: 'Taxi',
    agency: 'NYC TLC',
    color: '#CA8A04',
    borderColor: '#854D0E',
    glyph: 'T',
    defaultSeverity: 'Moderate',
  },
  fire_smoke: {
    label: 'Fire Safety',
    labelAr: 'السلامة من الحريق',
    shortLabel: 'Fire',
    agency: 'FDNY',
    color: '#DC2626',
    borderColor: '#991B1B',
    glyph: 'F',
    defaultSeverity: 'Critical',
  },
  electrical_wire: {
    label: 'Downed Wire',
    labelAr: 'سلك كهربائي ساقط',
    shortLabel: 'Wire',
    agency: 'ConEd / FDNY',
    color: '#E11D48',
    borderColor: '#9F1239',
    glyph: 'E',
    defaultSeverity: 'Critical',
  },
  gas_leak: {
    label: 'Gas Leak',
    labelAr: 'تسرب غاز',
    shortLabel: 'Gas',
    agency: 'FDNY / ConEd Gas',
    color: '#65A30D',
    borderColor: '#3F6212',
    glyph: 'G',
    defaultSeverity: 'Critical',
  },
  flooded_manhole: {
    label: 'Flooded Manhole',
    labelAr: 'غرفة تفتيش مغمورة',
    shortLabel: 'Manhole',
    agency: 'NYC DEP',
    color: '#0284C7',
    borderColor: '#075985',
    glyph: 'M',
    defaultSeverity: 'Critical',
  },
};

export const INITIAL_TICKETS: CivicTicket[] = [
  {
    id: 'NYC-311-2026-88412',
    title: 'Downed Electrical Wire Near Wet Curb Puddle',
    category: 'electrical_wire',
    borough: 'queens',
    address: '37-18 Junction Blvd & Roosevelt Ave, Queens, NY',
    lat: 40.7495,
    lng: -73.8695,
    severity: 'Critical',
    status: 'Dispatched',
    confirmations: 7,
    createdAt: '2026-11-18 09:14 EST',
    agency: 'ConEd / FDNY',
    description:
      'Low-hanging energized primary line arcing intermittently above pooling storm runoff at crosswalk.',
  },
  {
    id: 'NYC-311-2026-88409',
    title: 'Flooded Open Manhole Cover Dislodged',
    category: 'flooded_manhole',
    borough: 'brooklyn',
    address: '412 Flatbush Ave & 7th Ave, Brooklyn, NY',
    lat: 40.6778,
    lng: -73.9723,
    severity: 'Critical',
    status: 'Dispatched',
    confirmations: 5,
    createdAt: '2026-11-18 08:42 EST',
    agency: 'NYC DEP',
    description:
      'Heavy runoff lifted cast-iron manhole cover; standing water obscuring open shaft along bike lane.',
  },
  {
    id: 'NYC-311-2026-88395',
    title: 'Multi-Unit Heating & Boiler Outage (42°F Indoor)',
    category: 'housing_heat',
    borough: 'bronx',
    address: '890 Grand Concourse & E 161st St, Bronx, NY',
    lat: 40.8266,
    lng: -73.9225,
    severity: 'High',
    status: 'Dispatched',
    confirmations: 11,
    createdAt: '2026-11-18 08:05 EST',
    agency: 'NYC HPD',
    description:
      'Entire 6-story residential building reporting no heat or hot water since 4:00 AM; HPD emergency inspector en route.',
  },
  {
    id: 'NYC-311-2026-88371',
    title: 'Late-Night Amplified Bass & Commercial Noise',
    category: 'noise_complaint',
    borough: 'manhattan',
    address: '245 E 14th St & 2nd Ave, Manhattan, NY',
    lat: 40.7324,
    lng: -73.9854,
    severity: 'Moderate',
    status: 'Pending Review',
    confirmations: 6,
    createdAt: '2026-11-18 01:28 EST',
    agency: 'NYPD / DEP',
    description:
      'Sustained 78 dB low-frequency audio from fourth-floor venue after 11:00 PM quiet hours.',
  },
  {
    id: 'NYC-311-2026-88354',
    title: 'Smoke Accumulation & Blocked Fire Escape',
    category: 'fire_smoke',
    borough: 'manhattan',
    address: '518 W 125th St & Amsterdam Ave, Manhattan, NY',
    lat: 40.8135,
    lng: -73.9562,
    severity: 'Critical',
    status: 'Dispatched',
    confirmations: 8,
    createdAt: '2026-11-18 07:50 EST',
    agency: 'FDNY',
    description:
      'Kitchen grease smoke triggering hallway detector; stairwell visibility reduced near 4th floor landing.',
  },
  {
    id: 'NYC-311-2026-88340',
    title: 'Overflowing Commercial Refuse & Illegal Dumping',
    category: 'sanitation',
    borough: 'queens',
    address: '41-20 Main St & 41st Rd, Flushing, NY',
    lat: 40.7582,
    lng: -73.8296,
    severity: 'Moderate',
    status: 'Triaged',
    confirmations: 9,
    createdAt: '2026-11-18 07:10 EST',
    agency: 'DSNY',
    description:
      'Unbagged refuse piles obstructing pedestrian curb cut and storm grate near subway entrance.',
  },
  {
    id: 'NYC-311-2026-88332',
    title: 'Double-Parked Freight Blocking Hydrant & Bus Lane',
    category: 'illegal_parking',
    borough: 'brooklyn',
    address: '1320 Fulton St & Nostrand Ave, Brooklyn, NY',
    lat: 40.6805,
    lng: -73.9498,
    severity: 'Moderate',
    status: 'Triaged',
    confirmations: 4,
    createdAt: '2026-11-18 08:20 EST',
    agency: 'NYPD Traffic',
    description:
      'Commercial box trucks blocking B44 Select Bus lane and fire hydrant during morning peak.',
  },
  {
    id: 'NYC-311-2026-88325',
    title: 'Split Oak Limb Over Playground Walkway',
    category: 'park_hazards',
    borough: 'staten_island',
    address: '1000 Clove Rd, Clove Lakes Park, Staten Island, NY',
    lat: 40.6184,
    lng: -74.1132,
    severity: 'High',
    status: 'Dispatched',
    confirmations: 5,
    createdAt: '2026-11-18 06:55 EST',
    agency: 'NYC DPR',
    description:
      'Wind-damaged mature oak branch hanging low above paved footpath near Clove Lakes playground.',
  },
  {
    id: 'NYC-311-2026-88320',
    title: 'Deep Arterial Pothole & Signal Outage',
    category: 'street_infrastructure',
    borough: 'staten_island',
    address: '142 Victory Blvd & Bay St, Staten Island, NY',
    lat: 40.6382,
    lng: -74.0764,
    severity: 'High',
    status: 'Triaged',
    confirmations: 4,
    createdAt: '2026-11-18 06:15 EST',
    agency: 'NYC DOT',
    description:
      'Two-foot roadway depression and dark pedestrian crossing beacons near St. George Ferry approach.',
  },
  {
    id: 'NYC-311-2026-88311',
    title: 'Accessible Taxi Refusal & Curb Stand Congestion',
    category: 'taxi_tlc',
    borough: 'manhattan',
    address: '350 W 33rd St & 8th Ave (Penn Station), Manhattan, NY',
    lat: 40.7512,
    lng: -73.9936,
    severity: 'Moderate',
    status: 'Pending Review',
    confirmations: 3,
    createdAt: '2026-11-18 08:50 EST',
    agency: 'NYC TLC',
    description:
      'Wheelchair-accessible FHV pickup bay obstructed by unlicensed solicitation vehicles.',
  },
  {
    id: 'NYC-311-2026-88304',
    title: 'Persistent Natural Gas Odor Near Basement Meter',
    category: 'gas_leak',
    borough: 'bronx',
    address: '2485 Arthur Ave & E 189th St, Bronx, NY',
    lat: 40.8568,
    lng: -73.8878,
    severity: 'Critical',
    status: 'Dispatched',
    confirmations: 4,
    createdAt: '2026-11-18 09:02 EST',
    agency: 'FDNY / ConEd Gas',
    description:
      'Mercaptan odor reported by multiple tenants; ConEd Gas emergency unit ventilating cellar.',
  },
];

export const NYC_ADDRESS_PRESETS: Array<{
  label: string;
  borough: BoroughId;
  address: string;
  lat: number;
  lng: number;
  categoryHint: IncidentCategory;
}> = [
  {
    label: 'Queens · 37-24 Junction Blvd (95m from active downed wire)',
    borough: 'queens',
    address: '37-24 Junction Blvd & 37th Rd, Queens, NY',
    lat: 40.7502,
    lng: -73.8699,
    categoryHint: 'electrical_wire',
  },
  {
    label: 'Brooklyn · 404 Flatbush Ave (118m from flooded manhole)',
    borough: 'brooklyn',
    address: '404 Flatbush Ave & Sterling Pl, Brooklyn, NY',
    lat: 40.6787,
    lng: -73.9731,
    categoryHint: 'flooded_manhole',
  },
  {
    label: 'Bronx · 880 Grand Concourse (110m from HPD heat outage)',
    borough: 'bronx',
    address: '880 Grand Concourse & E 161st St, Bronx, NY',
    lat: 40.8257,
    lng: -73.9228,
    categoryHint: 'housing_heat',
  },
  {
    label: 'Manhattan · 239 E 14th St (82m from NYPD/DEP noise report)',
    borough: 'manhattan',
    address: '239 E 14th St & 2nd Ave, Manhattan, NY',
    lat: 40.7329,
    lng: -73.9861,
    categoryHint: 'noise_complaint',
  },
  {
    label: 'Queens · 41-15 Main St, Flushing (75m from DSNY sanitation)',
    borough: 'queens',
    address: '41-15 Main St & Sanford Ave, Flushing, NY',
    lat: 40.7576,
    lng: -73.8298,
    categoryHint: 'sanitation',
  },
  {
    label: 'Queens · 31-10 Thomson Ave, LIC (Fresh unique block)',
    borough: 'queens',
    address: '31-10 Thomson Ave, Long Island City, NY',
    lat: 40.7451,
    lng: -73.9355,
    categoryHint: 'street_infrastructure',
  },
];

export const INITIAL_BADGES: SafetyBadge[] = [
  {
    id: 'badge-voltage',
    missionId: 1,
    title: 'High-Voltage Responder',
    titleAr: 'مستجيب مخاطر الجهد العالي',
    agency: 'ConEd & FDNY Electrical Safety',
    description:
      'Completed Mission 1: Isolated a downed electrical wire near wet asphalt using a dry wooden rescue stick without entering the energized puddle.',
    descriptionAr:
      'أتم المهمة 1: عزل سلك كهربائي ساقط قرب بركة ماء باستخدام عصا خشبية جافة دون ملامسة المياه المكهربة.',
    earned: false,
  },
  {
    id: 'badge-fire',
    missionId: 2,
    title: 'FDNY Fire Marshall Jr.',
    titleAr: 'مراقب الإطفاء والإخلاء الميداني',
    agency: 'FDNY Bureau of Fire Prevention',
    description:
      'Completed Mission 2: Operated a Class ABC extinguisher using PASS protocol and evacuated via the emergency stairwell instead of the elevator.',
    descriptionAr:
      'أتم المهمة 2: استخدم مطفأة الحريق ABC وفق بروتوكول PASS وأخلى المبنى عبر الدرج وليس المصعد.',
    earned: false,
  },
  {
    id: 'badge-noise',
    missionId: 3,
    title: 'Civic Peacemaker',
    titleAr: 'وسيط التهدئة المدنية',
    agency: 'NYC Office of Administrative Trials & 311',
    description:
      'Completed Mission 3: Conducted respectful multi-step neighbor dialogue before escalating an acoustic 311 compliance log.',
    descriptionAr:
      'أتم المهمة 3: أجرى حواراً هادئاً متعدد المراحل مع الجار قبل توثيق بلاغ الضوضاء عبر 311.',
    earned: false,
  },
  {
    id: 'badge-hazmat',
    missionId: 4,
    title: 'HazMat Street Guardian',
    titleAr: 'حارس السلامة من التسربات والمخاطر',
    agency: 'NYC DEP & Emergency Management',
    description:
      'Completed Mission 4: Deployed reflective traffic cones around an open flooded manhole and safely ventilated a gas leak zone spark-free.',
    descriptionAr:
      'أتم المهمة 4: وضع أقماع المرور حول غرفة التفتيش المغمورة وهوى منطقة تسرب الغاز دون أي مصدر شرر.',
    earned: false,
  },
];

export const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Citizen Intake & 200m Clustering',
    titleAr: 'استقبال البلاغ والدمج ضمن 200 متر',
    detail:
      'Incoming street reports with Google Maps intersection pins and photo evidence are checked via Haversine distance against active NYC 311 tickets within 200 meters.',
  },
  {
    step: '02',
    title: 'Geographic Equity Scoring',
    titleAr: 'احتساب مؤشر العدالة الجغرافية',
    detail:
      'Each ticket inherits neighborhood vulnerability weights, language-access needs, and historical SLA lag across 3,598,826 Verified Records (3.60M) from 22.8M requests (2020–2026).',
  },
  {
    step: '03',
    title: 'What-If Dispatch Optimization',
    titleAr: 'محاكاة وتوجيه الفرق الميدانية',
    detail:
      'Agency leads test crew counts, preventive inspection ratios, and overtime budgets across NYPD, DSNY, DOT, HPD, DPR, TLC, FDNY, and DEP before committing rosters.',
  },
  {
    step: '04',
    title: '3D Readiness, Gemini AI & Power BI',
    titleAr: 'التدريب ثلاثي الأبعاد والذكاء الاصطناعي وPower BI',
    detail:
      'Residents train in interactive 3D street scenarios, query the Maps-grounded bilingual Gemini AI copilot, and review executive Power BI dashboards.',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'How does the 200-meter geospatial duplicate ticket merger work?',
    a: 'Every submitted ticket computes exact great-circle Haversine distance against active NYC 311 records in the same hazard category, visualized live as a 200m radius circle on Google Maps. If an open ticket exists within 200 meters, City Pulse lets the citizen endorse and boost that ticket instead of creating redundant crew dispatches.',
  },
  {
    q: 'What NYC 311 data grounds the Gemini AI Civic Copilot?',
    a: 'The bilingual (English/Arabic) Gemini 4 Hydrogen copilot is grounded on 3,598,826 Verified Records (3.60M) from 22.8 million total NYC 311 requests spanning 2020–2026 across NYPD, HPD, DSNY, DOT, DEP, DPR, TLC, and FDNY—augmented with live Google Maps Grounding for real NYC places and landmarks.',
  },
  {
    q: 'What is the Geographic Equity Index?',
    a: 'The Geographic Equity Index measures how evenly field crew coverage, SLA response times, and preventive inspections are distributed relative to population density and vulnerable infrastructure corridors across all five boroughs.',
  },
  {
    q: 'How do the 4 missions in the 3D Civic Safety Academy track progress?',
    a: 'Each 3D Three.js scenario awards an official safety badge upon successful completion of physical navigation (WASD/Arrow keys) and hazard protocol decisions. Earned badges persist locally and appear in your Account & Copilot profile.',
  },
  {
    q: 'Can I connect my own Power BI dashboard and optional n8n automation workflow?',
    a: 'Yes. The Analytics Hub accepts any Power BI Publish-to-Web link for live iframe rendering, and the User Account page supports both the built-in Gemini 4 Maps-Grounded Copilot and an optional custom n8n Webhook URL.',
  },
  {
    q: 'Does the interface support Arabic Right-to-Left (RTL) layout and dark mode?',
    a: 'Yes. Use the Language switcher and Theme & Font customizer in the workspace toolbar to toggle Arabic RTL layout, dark mode (including dark-styled Google Maps), accent palettes, and institutional typography presets at any time.',
  },
];

export const PRICING_TIERS = {
  citizens: [
    {
      id: 'civic-free',
      name: 'Civic Free',
      audience: 'For NYC Residents & Block Watchers',
      monthlyPrice: 0,
      annualPrice: 0,
      description:
        'Essential 311 reporting with Google Maps pin-drop, 200m duplicate merging, bilingual Gemini Copilot, and full access to the 3D Civic Safety Academy.',
      limits: [
        { label: '311 Incident Reporting', value: 'Unlimited with photo & pin-drop' },
        { label: '200m Duplicate Merger', value: 'Live Google Maps 200m radius' },
        { label: '3D Safety Academy', value: 'All 4 missions & badges included' },
        { label: 'City Explorer Map', value: '5-borough 8-category hotspots' },
        { label: 'Gemini Civic Copilot', value: 'Bilingual EN/AR + Maps Grounding' },
      ],
      cta: 'Active Citizen Plan',
    },
    {
      id: 'neighborhood-pro',
      name: 'Neighborhood Pro',
      audience: 'For Community Leaders & Property Managers',
      monthlyPrice: 9,
      annualPrice: 7,
      description:
        'Extended district history, multi-building acoustic/heat logs, and custom block alert thresholds.',
      limits: [
        { label: '311 Incident Reporting', value: 'Priority multi-unit tracking' },
        { label: '200m Duplicate Merger', value: '500m radius + cluster CSV export' },
        { label: '3D Safety Academy', value: 'Team readiness certificates' },
        { label: 'City Explorer Simulator', value: 'Custom block What-If presets' },
        { label: 'Copilot + n8n Webhook', value: 'Structured JSON dispatch templates' },
      ],
      cta: 'Select Neighborhood Pro',
    },
  ],
  municipal: [
    {
      id: 'borough-command',
      name: 'Borough Command',
      audience: 'For Community Boards & District Cabinets',
      monthlyPrice: 490,
      annualPrice: 390,
      description:
        'Dedicated district modeling, Power BI stakeholder embeds, and cross-agency SLA tracking across 8 municipal departments.',
      limits: [
        { label: 'Seat Allocation', value: 'Up to 25 agency analysts' },
        { label: 'Power BI Hub Embeds', value: '4 stakeholder view templates' },
        { label: 'What-If Crew Simulator', value: 'Full budget & overtime curves' },
        { label: 'Geographic Equity Index', value: 'Tract-level drilldowns' },
        { label: 'Gemini + n8n Automation', value: 'Maps-grounded dispatch briefs' },
      ],
      cta: 'Deploy Borough Command',
    },
    {
      id: 'citywide-enterprise',
      name: 'Citywide Enterprise',
      audience: 'For NYC Municipal Agencies (NYPD, DSNY, DOT, HPD, FDNY, DEP)',
      monthlyPrice: 2400,
      annualPrice: 1950,
      description:
        'Five-borough operational suite with custom 3D hazard training modules and executive SLA governance.',
      limits: [
        { label: 'Seat Allocation', value: 'Unlimited municipal personnel' },
        { label: 'Power BI Hub Embeds', value: 'Custom agency workspace links' },
        { label: 'What-If Crew Simulator', value: 'Multi-agency joint dispatch' },
        { label: 'Geographic Equity Index', value: 'Live Mayoral scorecard export' },
        { label: 'Gemini + n8n Automation', value: 'Signed header + audit logging' },
      ],
      cta: 'Request Agency Provisioning',
    },
  ],
};

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}
