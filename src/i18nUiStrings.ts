import { AppRole, Language } from './types';

export function isRtlLanguage(language: Language): boolean {
  return language === 'ar';
}

export interface RoleCopy {
  label: string;
  shortLabel: string;
  summary: string;
}

export interface RoleCardCopy {
  tag: string;
  title: string;
  description: string;
  cta: string;
  highlights: [string, string, string];
}

export interface CopilotChipCopy {
  id: string;
  label: string;
  query: string;
}

export interface UiStrings {
  // Common
  live: string;
  active: string;
  close: string;
  done: string;
  cancel: string;
  reset: string;
  hoursUnit: string;
  all5Boroughs: string;
  allCategories: string;
  confirmations: string;
  crewsUnit: string;
  viewAttachedPhoto: string;
  closePhotoPreview: string;
  errorBoundaryTitle: string;
  errorBoundaryBody: string;
  errorBoundaryReload: string;
  mapsKeyBannerTitle: string;
  mapsKeyBannerBody: string;
  mapsKeyDismiss: string;

  // TopNav & Role Switcher
  utilityPrefix: string;
  activeRolePrefix: string;
  liveSync2026: string;
  roleLabel: string;
  switchRoleHeader: string;
  roles: Record<AppRole, RoleCopy>;
  officialNav: {
    home: string;
    explorer: string;
    analytics: string;
    dispatch: string;
    account: string;
  };
  researcherNav: {
    home: string;
    trends: string;
    schema: string;
    analytics: string;
  };
  languageMenuTitle: string;
  languageMenuHint: string;
  themeMenuTitle: string;
  accentPalette: string;
  typographyPairing: string;
  readingScale: string;
  darkModeLabel: string;
  lightModeLabel: string;
  openInboxTooltip: string;
  toggleMenuAria: string;
  scaleSmall: string;
  scaleDefault: string;
  scaleLarge: string;

  // FloatingCopilotDrawer (Ask City Pulse AI)
  copilotFabLabel: string;
  copilotTitle: string;
  copilotSubtitle: string;
  copilotWelcomeTemplate: string; // {resRate}, {avgHrs}
  copilotSettingsOfficial: string;
  copilotSettingsCitizen: string;
  copilotReset: string;
  copilotClose: string;
  copilotMapsGrounding: string;
  copilotOn: string;
  copilotOff: string;
  copilotServiceNotice: string;
  copilotMapsSources: string;
  copilotThinking: string;
  copilotInputPlaceholder: string;
  copilotSendAria: string;
  copilotErrorTag: string;
  copilotMapsGroundedTag: string;
  copilotQuickChips: CopilotChipCopy[];

  // HomePage
  homeHeroRecordsTag: string;
  homeHeroTitle: string;
  homeHeroSubtitle: string;
  homeKpiTotalLabel: string;
  homeKpiTotalCaption: string;
  homeKpiResolutionLabel: string;
  homeKpiResolutionCaption: string;
  homeKpiAvgTimeLabel: string;
  homeKpiAvgTimeCaption: string;
  homeKpiAcademyLabel: string;
  homeKpiAcademyLevels: string;
  homeKpiAcademyCaption: string;
  homeCitizenMedianLabel: string;
  homeCitizenOpenScopeLabel: string;
  homeRoleEyebrow: string;
  homeRoleTitle: string;
  homeRoleHint: string;
  homeRoleCards: Record<AppRole, RoleCardCopy>;
  homeAcademyEyebrow: string;
  homeAcademyTitle: string;
  homeAcademyDesc: string;
  homeAcademySideTitle: string;
  homeAcademySideDesc: string;
  homeAcademyCta: string;
  homeAcademyLevelsPrefix: string;
  homeFooterCitizen: string;
  homeFooterAcademy: string;

  // CityExplorerPage
  explorerCitizenBadge: string;
  explorerCitizenTitle: string;
  explorerCitizenSubtitle: string;
  explorerOfficialBadge: string;
  explorerOfficialTitle: string;
  explorerOfficialSubtitle: string;
  explorerExportPdfBtn: string;
  explorerFilterBorough: string;
  explorerFilterCategory: string;
  explorerMapTitle: string;
  explorerMapSubtitle: string;
  explorerTelemetryTitle: string;
  explorerOpenTickets: string;
  explorerAvgWait: string;
  explorerActiveCrews: string;
  explorerEquityIndex: string;
  explorerSlaCompliance: string;
  explorerResolutionRate: string;
  explorerSimulatorTitle: string;
  explorerSimulatorSubtitle: string;
  explorerSimCrews: string;
  explorerSimOvertime: string;
  explorerSimPreventive: string;
  explorerSimEquity: string;
  explorerSimReset: string;
  explorerSimProjectedRes: string;
  explorerSimProjectedEquity: string;
  explorerSimBacklogDays: string;
  explorerSimAnnualSavings: string;
  explorerEquityTableTitle: string;
  explorerEquityTableSubtitle: string;
  explorerColBorough: string;
  explorerColTotal: string;
  explorerColOpen: string;
  explorerColResolution: string;
  explorerColAvgWait: string;
  explorerColEquity: string;
  explorerColCrews: string;
  explorerCitizenCardTitle: string;
  explorerCitizenCardBody: string;
  explorerSwitchToOfficial: string;
  explorerPlayAcademy: string;
  explorerSubmitTicket: string;

  // AnalyticsHubPage & LivePowerBiEmbed
  analyticsCitizenTitle: string;
  analyticsCitizenSubtitle: string;
  analyticsOfficialTitle: string;
  analyticsOfficialSubtitle: string;
  analyticsResearcherTitle: string;
  analyticsResearcherSubtitle: string;
  analyticsPocLabel: string;
  analyticsPocNoteBtn: string;
  analyticsPocFullBrief: string;
  analyticsPocCollapse: string;
  analyticsPocResearcherTag: string;
  analyticsPocStandardTag: string;
  analyticsPocResearcherHeadline: string;
  analyticsPocStandardHeadline: string;
  analyticsPocCard1ResearcherTitle: string;
  analyticsPocCard1StandardTitle: string;
  analyticsPocCard2Title: string;
  analyticsPocCard2Body: string;
  analyticsPocCard3Title: string;
  analyticsPocCard3Body: string;
  analyticsPbiWorkspaceBtn: string;
  analyticsBuiltInBtn: string;
  analyticsShowPbiBtn: string;
  analyticsConfigureEmbedBtn: string;
  analyticsConnectPbiLabel: string;
  analyticsSaveEmbedBtn: string;
  analyticsCitizenLineTitle: string;
  analyticsCitizenLineDesc: string;
  analyticsKpiTotal: string;
  analyticsKpiResolution: string;
  analyticsKpiAvgRes: string;
  analyticsKpiEquity: string;
  analyticsKpiPeakWindow: string;
  analyticsKpiTopSector: string;
  analyticsKpiTopCategory: string;
  analyticsKpiQuietestPrefix: string;
  analyticsTabs: {
    executive: string;
    agency: string;
    temporal: string;
    citizen: string;
  };
  pbiCitizenHeader: string;
  pbiOfficialHeader: string;
  pbiOfficialBanner: string;
  pbiFullScreen: string;
  pbiExitFullScreen: string;
  pbiOverviewLabel: string;
  pbiAgencyLabel: string;
  pbiTemporalLabel: string;
  pbiAgencyDesc: string;
  pbiTemporalDesc: string;
  pbiLoadingPrefix: string;
  pbiConnecting: string;
  pbiSourcePrefix: string;
  pbiFallbackHelp: string;
  pbiSyncedSummaryBtn: string;

  // OfficialDispatchPage
  dispatchTitle: string;
  dispatchSubtitle: string;
  dispatchSearchPlaceholder: string;
  dispatchAllStatuses: string;
  dispatchAllSeverities: string;
  dispatchAllSla: string;
  dispatchExportSummary: string;
  dispatchDuplicateEngine: string;
  dispatchMergeBtn: string;
  dispatchMarkDispatched: string;
  dispatchMarkInProgress: string;
  dispatchMarkResolved: string;
  dispatchViewOnMap: string;
  dispatchDownloadPdf: string;
  dispatchUnmaskContact: string;
  dispatchAuditLog: string;

  // ResearcherTrendsPage
  trendsBadge: string;
  trendsTitle: string;
  trendsSubtitle: string;
  trendsMonthlyTitle: string;
  trendsMonthlySubtitle: string;
  trendsSeriesAll: string;
  trendsSeriesRoads: string;
  trendsSeriesHousing: string;
  trendsSeriesHealth: string;
  trendsSeriesWater: string;
  trendsSeasonAll: string;
  trendsSeasonWinter: string;
  trendsSeasonSummer: string;
  trendsSeasonStorm: string;
  trendsSeasonalityTitle: string;
  trendsHeatmapTitle: string;
  trendsEquityTitle: string;
  trendsBoroughTableTitle: string;
  trendsBoroughTableSubtitle: string;
  trendsColBorough: string;
  trendsColTotal: string;
  trendsColShare: string;
  trendsColClosure: string;
  trendsColAvgRes: string;
  trendsColMedian: string;
  trendsColEquity: string;
  trendsColTopIssue: string;
  trendsCitywideRow: string;

  // ResearcherSchemaLabPage
  schemaBadge: string;
  schemaTitle: string;
  schemaSubtitle: string;
  schemaExportBoroughCsv: string;
  schemaExportIncidentCsv: string;
  schemaExportSchemaJson: string;
  schemaTopologyTitle: string;
  schemaTopologySubtitle: string;
  schemaDictionaryTitle: string;
  schemaSampleRowTitle: string;
  schemaPipelineTitle: string;
  schemaPipelineSubtitle: string;
  schemaColName: string;
  schemaColKey: string;
  schemaColType: string;
  schemaColNull: string;
  schemaColRule: string;

  // AccountCopilotPage
  accountOfficialTitle: string;
  accountOfficialSubtitle: string;
  accountCitizenTitle: string;
  accountCitizenSubtitle: string;
  accountPowerBiSyncTitle: string;
  accountApplyJsonBtn: string;
  accountResetJsonBtn: string;
  accountUploadJsonBtn: string;
  accountDownloadTemplateBtn: string;
  accountWebhookTitle: string;
  accountWebhookTestBtn: string;
  accountBadgesTitle: string;
}

const EN: UiStrings = {
  live: 'live',
  active: 'Active',
  close: 'Close',
  done: 'Done',
  cancel: 'Cancel',
  reset: 'Reset',
  hoursUnit: 'hrs',
  all5Boroughs: 'All 5 Boroughs',
  allCategories: 'All Categories',
  confirmations: 'confirmations',
  crewsUnit: 'crews',
  viewAttachedPhoto: 'View attached photo evidence',
  closePhotoPreview: 'Close photo preview',
  errorBoundaryTitle: 'Section Temporarily Unavailable',
  errorBoundaryBody:
    'An unexpected rendering error was isolated so the rest of City Pulse remains unaffected. Reload this section without losing your session.',
  errorBoundaryReload: 'Reload Section',
  mapsKeyBannerTitle: 'Interactive Google Maps Offline Fallback Active',
  mapsKeyBannerBody:
    'Google Maps API quota or key restrictions were detected. Interactive five-borough fallback vectors remain fully operational.',
  mapsKeyDismiss: 'Dismiss',

  utilityPrefix: 'NYC 311 Urban Intelligence',
  activeRolePrefix: 'Active Role',
  liveSync2026: '2026 Live Sync',
  roleLabel: 'Role',
  switchRoleHeader: 'Switch Active Workspace Role',
  roles: {
    citizen: {
      label: 'Citizen / NYC Resident',
      shortLabel: 'Citizen',
      summary: 'Report 311 hazards, play 3D Safety Academy & track local transparency.',
    },
    official: {
      label: 'Government Official / Mayor',
      shortLabel: 'Gov. Official',
      summary: 'What-If SLA Simulator, Executive PDF Briefs & Live Dispatch.',
    },
    researcher: {
      label: 'Data Researcher / Analyst',
      shortLabel: 'Researcher',
      summary: '2026 3.60M dataset schema, monthly trends, CSV exports & Power BI.',
    },
  },
  officialNav: {
    home: 'Home',
    explorer: 'Executive Overview',
    analytics: 'Analytics Summary Hub',
    dispatch: 'Live Dispatch & Triage',
    account: 'Agency & Copilot Settings',
  },
  researcherNav: {
    home: 'Home',
    trends: 'Data Explorer & Trends',
    schema: 'Dataset & Star Schema Lab',
    analytics: 'Power BI Analytics Hub',
  },
  languageMenuTitle: 'NYC Top 10 Languages',
  languageMenuHint: 'Auto RTL / LTR layout',
  themeMenuTitle: 'Theme & Typography',
  accentPalette: 'Civic Accent Palette',
  typographyPairing: 'Typography Pairing',
  readingScale: 'Reading Scale',
  darkModeLabel: 'Dark Mode',
  lightModeLabel: 'Light Mode',
  openInboxTooltip: 'Open Live Agency Dispatch Inbox',
  toggleMenuAria: 'Toggle navigation menu',
  scaleSmall: 'Compact',
  scaleDefault: 'Standard',
  scaleLarge: 'Large',

  copilotFabLabel: 'Ask City Pulse AI',
  copilotTitle: 'Ask City Pulse AI',
  copilotSubtitle: 'NYC 311 · 2026 Live Telemetry',
  copilotWelcomeTemplate:
    'Hello! I am City Pulse AI Copilot, connected to the verified 2026 NYC 311 dataset (3,598,826 records · {resRate}% closure · {avgHrs} hrs avg resolution). Ask about borough hot spots, agency SLAs, or neighborhood safety.',
  copilotSettingsOfficial: 'Agency & Copilot Settings',
  copilotSettingsCitizen: 'Citizen Profile & Preferences',
  copilotReset: 'Reset conversation',
  copilotClose: 'Close copilot drawer',
  copilotMapsGrounding: 'Google Maps Live Grounding',
  copilotOn: 'ON',
  copilotOff: 'OFF',
  copilotServiceNotice: 'Service Notice',
  copilotMapsSources: 'Google Maps Sources',
  copilotThinking: 'Consulting City Pulse AI...',
  copilotInputPlaceholder: 'Ask about 311 trends, agency SLAs, or NYC safety...',
  copilotSendAria: 'Send message',
  copilotErrorTag: 'Error',
  copilotMapsGroundedTag: 'Gemini · Maps Grounded',
  copilotQuickChips: [
    {
      id: 'peak-sla',
      label: '2026 SLA Gap & Top Agencies',
      query: 'Summarize the 2026 NYC 311 SLA compliance gap (60.5% vs 85.0% target) and top responding agencies.',
    },
    {
      id: 'borough-equity',
      label: '5-Borough Volume & Equity',
      query: 'Compare 2026 311 volume and equity index across Brooklyn, Queens, Bronx, Manhattan, and Staten Island.',
    },
    {
      id: 'safety-tip',
      label: 'How to report a hazard fast',
      query: 'What is the fastest way to report an urgent street or housing hazard through City Pulse?',
    },
  ],

  homeHeroRecordsTag: '3,598,826 VERIFIED RECORDS (3.60M) · NYC 311 (2026)',
  homeHeroTitle: 'Real-Time NYC 311 Urban Intelligence & Citizen Safety.',
  homeHeroSubtitle:
    'One institutional portal uniting geolocated 311 reporting, five-borough SLA simulation, embedded Power BI intelligence, and our interactive 12-level 3D Safety Academy.',
  homeKpiTotalLabel: 'Total 311 Tickets',
  homeKpiTotalCaption: 'Verified 2026 NYC 311 service records in scope',
  homeKpiResolutionLabel: 'Resolution Rate %',
  homeKpiResolutionCaption: 'Share of closed tickets out of total 311 tickets',
  homeKpiAvgTimeLabel: 'Avg. Resolution Time (Hrs)',
  homeKpiAvgTimeCaption: 'Average time from creation to closure (Median 7.32 hrs)',
  homeKpiAcademyLabel: '3D Safety Training',
  homeKpiAcademyLevels: '12 Levels',
  homeKpiAcademyCaption: 'Interactive 3D civic hazard drills',
  homeCitizenMedianLabel: 'Avg. time to close · Median',
  homeCitizenOpenScopeLabel: 'open backlog tickets in 2026 scope',
  homeRoleEyebrow: 'Role-Based Portal Entry',
  homeRoleTitle: 'Select Your Role to Begin',
  homeRoleHint: 'Switch roles anytime from the top navigation bar',
  homeRoleCards: {
    citizen: {
      tag: '01 · Citizen',
      title: 'Citizen / NYC Resident',
      description:
        'File geolocated 311 hazard tickets with instant PDF receipts, inspect public neighborhood safety, and play the 12-Level Safety Academy.',
      cta: 'Enter as Citizen',
      highlights: [
        '311 Reporting & PDF Summary Receipts',
        '12-Level Native 3D Safety Academy',
        'Public Neighborhood Transparency Map',
      ],
    },
    official: {
      tag: '02 · Official',
      title: 'Government Official / Mayor',
      description:
        'Run What-If crew & SLA budget simulations, generate Executive Borough PDF Briefs, and oversee all 4 Power BI command views.',
      cta: 'Enter as Official',
      highlights: [
        'What-If Resource & SLA Simulator',
        'Executive Borough PDF Brief Generator',
        'Field Dispatch & 4-Page Power BI Hub',
      ],
    },
    researcher: {
      tag: '03 · Researcher',
      title: 'Data Researcher / Analyst',
      description:
        'Inspect the 3,598,826 (3.60M) Verified 2026 NYC 311 schema, export clean CSV datasets, explore monthly trends, and query AI Copilot insights.',
      cta: 'Enter as Researcher',
      highlights: [
        '3,598,826 (3.60M) Verified 2026 Schema Lab',
        'One-Click Borough & Incident CSV Exports',
        '2026 Monthly Trends & Power BI Insights',
      ],
    },
  },
  homeAcademyEyebrow: 'NATIVE 3D SIMULATION · CITIZEN SAFETY ACADEMY',
  homeAcademyTitle: '12-Level Safety Academy Across 4 NYC Boroughs',
  homeAcademyDesc:
    'Step into sunlit and storm-swept NYC neighborhoods across Manhattan, The Bronx, Brooklyn, and Queens. Complete 12 hands-on 311 field missions with dynamic rain weather, tactical radar, and 12 civic safety badges.',
  homeAcademySideTitle: 'Playable Natively in Citizen Academy',
  homeAcademySideDesc:
    'Includes fullscreen mode, keyboard & touch controls, dynamic weather, and multilingual guidance directly inside City Pulse.',
  homeAcademyCta: 'Launch 12-Level Safety Academy',
  homeAcademyLevelsPrefix: 'Levels',
  homeFooterCitizen:
    'City Pulse Municipal Intelligence · 3,598,826 Verified Records (3.60M) · Five-Borough Edition',
  homeFooterAcademy: '12-Level Academy',

  explorerCitizenBadge: 'CITIZEN TRANSPARENCY · 2026 BASELINE',
  explorerCitizenTitle: 'NYC Five-Borough Hotspot & Neighborhood Explorer',
  explorerCitizenSubtitle:
    'Inspect live 2026 neighborhood service performance (3,598,826 records · 60.5% SLA · 93.86% closure) and view active 311 hazards across all 5 boroughs.',
  explorerOfficialBadge: 'EXECUTIVE COMMAND · 2026 BASELINE',
  explorerOfficialTitle: 'Executive Five-Borough Operations & What-If Simulator',
  explorerOfficialSubtitle:
    'Model crew allocation, overtime budget, and preventive inspection mix against the 2026 baseline (3,598,826 records · 60.5% SLA vs 85.0% target).',
  explorerExportPdfBtn: 'Executive Borough PDF Brief',
  explorerFilterBorough: 'Borough',
  explorerFilterCategory: 'Category',
  explorerMapTitle: 'Five-Borough Interactive Hotspot Map',
  explorerMapSubtitle: 'Click a borough or hazard marker to inspect live telemetry',
  explorerTelemetryTitle: 'Borough Telemetry',
  explorerOpenTickets: 'Open Tickets',
  explorerAvgWait: 'Avg. Resolution',
  explorerActiveCrews: 'Active Crews',
  explorerEquityIndex: 'Equity Index',
  explorerSlaCompliance: 'SLA Compliance',
  explorerResolutionRate: 'Resolution Rate',
  explorerSimulatorTitle: 'What-If Crew & SLA Resource Simulator',
  explorerSimulatorSubtitle: 'Adjust citywide levers to forecast resolution time, equity gain, and backlog reduction.',
  explorerSimCrews: 'Field Crews Allocated',
  explorerSimOvertime: 'Overtime Budget ($M)',
  explorerSimPreventive: 'Preventive Mix (%)',
  explorerSimEquity: 'Equity Priority Weight (%)',
  explorerSimReset: 'Reset Baseline',
  explorerSimProjectedRes: 'Projected Avg. Resolution',
  explorerSimProjectedEquity: 'Projected Equity Index',
  explorerSimBacklogDays: 'Est. Backlog Clearance',
  explorerSimAnnualSavings: 'Est. Annual Efficiency',
  explorerEquityTableTitle: 'Five-Borough Equity & Performance Matrix',
  explorerEquityTableSubtitle: 'Synchronized 2026 baseline across all NYC boroughs',
  explorerColBorough: 'Borough',
  explorerColTotal: 'Total 311 Tickets',
  explorerColOpen: 'Open Backlog',
  explorerColResolution: 'Closure Rate',
  explorerColAvgWait: 'Avg. Resolution',
  explorerColEquity: 'Equity Index',
  explorerColCrews: 'Active Crews',
  explorerCitizenCardTitle: 'Public Transparency & Civic Action',
  explorerCitizenCardBody:
    'Every citizen report feeds directly into the live neighborhood dashboard and dispatch queue. Switch to Government Official mode to run What-If crew simulations.',
  explorerSwitchToOfficial: 'Switch to Official View',
  explorerPlayAcademy: '3D Safety Academy',
  explorerSubmitTicket: 'Report a Hazard',

  analyticsCitizenTitle: 'Citizen Analytics Hub',
  analyticsCitizenSubtitle:
    'Live neighborhood transparency powered by Microsoft Power BI and the verified 2026 NYC 311 dataset (3,598,826 records).',
  analyticsOfficialTitle: 'Executive Analytics Summary Hub',
  analyticsOfficialSubtitle:
    'Four-page Power BI executive command workspace covering 3,598,826 records (3.60M), 60.5% SLA compliance vs. 85.0% target, and 140.27 hrs avg resolution.',
  analyticsResearcherTitle: 'Power BI Analytics Hub (2026 Corpus)',
  analyticsResearcherSubtitle:
    '3.60M (3,598,826) Verified 2026 Records benchmark — 140.27 hrs Average vs. 7.32 hrs Median Resolution, 60.5% SLA Compliance (85.0% target), and 93.86% Closure Rate.',
  analyticsPocLabel: 'Scalable GovTech Proof of Concept',
  analyticsPocNoteBtn: 'Architecture Note',
  analyticsPocFullBrief: 'Full Executive Brief',
  analyticsPocCollapse: 'Collapse PoC Architecture Note',
  analyticsPocResearcherTag: '3.60M (3,598,826) NYC 311 (2026) → Unified Municipal Complaints Portal',
  analyticsPocStandardTag: '3.60M (3,598,826) NYC 311 (2026) → Unified Municipal Complaints Portal',
  analyticsPocResearcherHeadline:
    '3.60M (3,598,826) Verified 2026 Records Pipeline Engineered for Scalable Municipal Deployment',
  analyticsPocStandardHeadline:
    '3.60M (3,598,826) NYC 311 Pipeline Engineered for Scalable Municipal Deployment',
  analyticsPocCard1ResearcherTitle: '3.60M (3,598,826) Verified 2026 Records',
  analyticsPocCard1StandardTitle: '3.60M (3,598,826) Verified 2026 Benchmark',
  analyticsPocCard2Title: 'Unified Municipal Portal Ready',
  analyticsPocCard2Body:
    'Schema-decoupled and natively multilingual (RTL + LTR) for direct integration with national and municipal citizen complaint portals.',
  analyticsPocCard3Title: 'Budget Optimization & 85% SLA Target',
  analyticsPocCard3Body:
    '200m Haversine deduplication eliminates redundant truck rolls—optimizing municipal budgets by 18%–24% while closing the gap to 85.0% SLA.',
  analyticsPbiWorkspaceBtn: 'Power BI Workspace',
  analyticsBuiltInBtn: 'Built-in View',
  analyticsShowPbiBtn: 'Show Power BI Dashboards',
  analyticsConfigureEmbedBtn: 'Configure Embed',
  analyticsConnectPbiLabel: 'Connect Power BI Publish-to-Web URL',
  analyticsSaveEmbedBtn: 'Save & Embed',
  analyticsCitizenLineTitle: 'Citizen Neighborhood Line Summary',
  analyticsCitizenLineDesc:
    'Live neighborhood transparency · 60.5% SLA compliance · 93.86% closure · 6.1% open backlog · 140.27 hrs avg / 7.32 hrs median.',
  analyticsKpiTotal: 'Total 311 Tickets',
  analyticsKpiResolution: 'Resolution Rate %',
  analyticsKpiAvgRes: 'Avg. Resolution Time (Hrs)',
  analyticsKpiEquity: 'Neighborhood Equity Index',
  analyticsKpiPeakWindow: 'Daily Peak Reporting Window',
  analyticsKpiTopSector: 'Leading Service Sector (2026)',
  analyticsKpiTopCategory: 'Top Complaint Category',
  analyticsKpiQuietestPrefix: 'Quietest',
  analyticsTabs: {
    executive: 'Executive Overview',
    agency: 'Agency & SLA Performance',
    temporal: 'Temporal & Trend Analytics',
    citizen: 'Citizen Transparency & Equity',
  },
  pbiCitizenHeader: 'Citizen Transparency Dashboards',
  pbiOfficialHeader: 'Executive City Pulse Analytics (4 Dashboards)',
  pbiOfficialBanner: 'Official Workspace: All 4 Power BI dashboards unlocked.',
  pbiFullScreen: 'Full Screen',
  pbiExitFullScreen: 'Exit Full Screen',
  pbiOverviewLabel: 'Overview (3.60M Records)',
  pbiAgencyLabel: 'Agency & SLA Performance',
  pbiTemporalLabel: 'Temporal & Trend Analytics',
  pbiAgencyDesc:
    'Executive Official View: Agency resolution leaderboard, 85.0% SLA compliance target vs. 60.5% actual, and overdue tickets.',
  pbiTemporalDesc:
    'Executive Official View: 2026 monthly volume trajectory, day-of-week distribution, and five-borough breakdown.',
  pbiLoadingPrefix: 'Loading',
  pbiConnecting: 'Connecting to Microsoft Power BI interactive report',
  pbiSourcePrefix: 'Source: Microsoft Power BI',
  pbiFallbackHelp:
    'If Microsoft sign-in or browser privacy settings restrict the embedded frame, open this report directly in Power BI or switch to the synced built-in summary.',
  pbiSyncedSummaryBtn: 'Synced Built-in Summary',

  dispatchTitle: 'Live Dispatch & Field Triage',
  dispatchSubtitle:
    'Prioritize incoming 311 incidents, merge 200m spatial duplicates, route agencies, and track SLA countdowns against the 2026 baseline (3,598,826 records · 93.86% closure · 140.27 hrs avg).',
  dispatchSearchPlaceholder: 'Search ticket ID, street address, agency, or keyword...',
  dispatchAllStatuses: 'All Statuses',
  dispatchAllSeverities: 'All Severities',
  dispatchAllSla: 'All SLA States',
  dispatchExportSummary: 'Dispatch Summary PDF',
  dispatchDuplicateEngine: '200m Spatial Deduplication Engine',
  dispatchMergeBtn: 'Merge Duplicate',
  dispatchMarkDispatched: 'Dispatch Crew',
  dispatchMarkInProgress: 'In Progress',
  dispatchMarkResolved: 'Mark Resolved',
  dispatchViewOnMap: 'Locate on Map',
  dispatchDownloadPdf: 'Ticket PDF',
  dispatchUnmaskContact: 'Reveal Reporter Contact',
  dispatchAuditLog: 'PII Access Audit Log',

  trendsBadge: '2026 NYC 311 STATISTICAL CORPUS · 3,598,826 RECORDS',
  trendsTitle: 'Data Explorer & 2026 Monthly Trends',
  trendsSubtitle:
    'Calendar-year 2026 empirical distribution across 4 Service_Sector groups, seasonal complaint surges, peak-hour load heatmaps, and five-borough equity statistics.',
  trendsMonthlyTitle: '2026 Monthly Complaint Trends (Jan – Dec 2026)',
  trendsMonthlySubtitle:
    'Cleaned 2026-only model totaling 3,598,826 verified NYC 311 requests across Roads & Traffic (45.2%), Housing & Buildings (32.8%), Public Health & Environment (13.7%), and Water & Sewer (8.4%).',
  trendsSeriesAll: 'All Sectors (3.60M)',
  trendsSeriesRoads: 'Roads & Traffic (45.2%)',
  trendsSeriesHousing: 'Housing & Buildings (32.8%)',
  trendsSeriesHealth: 'Public Health & Env (13.7%)',
  trendsSeriesWater: 'Water & Sewer (8.4%)',
  trendsSeasonAll: 'Full Year 2026',
  trendsSeasonWinter: 'Winter Heating',
  trendsSeasonSummer: 'Summer Peak',
  trendsSeasonStorm: 'Storm Surge',
  trendsSeasonalityTitle: '2026 Monthly Seasonality Index (100 = Annual Mean)',
  trendsHeatmapTitle: 'Weekday × 2-Hour Reporting Intensity Heatmap',
  trendsEquityTitle: 'District Equity Index vs. Avg. Wait Time Correlation',
  trendsBoroughTableTitle: 'Five-Borough 2026 Statistical Summary Table',
  trendsBoroughTableSubtitle:
    'Exact 2026 verified totals (3,598,826 records · 93.86% closure · 140.27 hrs avg · 7.32 hrs median)',
  trendsColBorough: 'Borough',
  trendsColTotal: '2026 Total',
  trendsColShare: 'City Share',
  trendsColClosure: 'Closure Rate',
  trendsColAvgRes: 'Avg. Resolution',
  trendsColMedian: 'Median',
  trendsColEquity: 'Equity Index',
  trendsColTopIssue: 'Primary Driver',
  trendsCitywideRow: 'NYC Citywide Total (2026)',

  schemaBadge: 'POWER BI STAR SCHEMA · 2026 MODEL SPECIFICATION',
  schemaTitle: 'Dataset & Star Schema Lab',
  schemaSubtitle:
    'Interactive data dictionary for Fact-NYC311-Rwquests (3,598,826 verified 2026 rows), conformed dimension tables, Live_Web_Reports feed, and Power Query M + GitHub Actions ETL.',
  schemaExportBoroughCsv: 'Export Borough CSV',
  schemaExportIncidentCsv: 'Export Live Tickets CSV',
  schemaExportSchemaJson: 'Export Schema JSON',
  schemaTopologyTitle: 'Star Schema Topology (Click any table to inspect)',
  schemaTopologySubtitle: '1:* relationships joining Fact-NYC311-Rwquests to 4 dimensions + Live_Web_Reports',
  schemaDictionaryTitle: 'Column Dictionary & Validation Rules',
  schemaSampleRowTitle: 'Verified Sample Record (JSON)',
  schemaPipelineTitle: '2026 Automated ETL & Cleaning Pipeline',
  schemaPipelineSubtitle: 'GitHub Actions ingestion + Power Query M normalization rules',
  schemaColName: 'Column',
  schemaColKey: 'Key',
  schemaColType: 'Type',
  schemaColNull: 'Nullable',
  schemaColRule: 'Business / Validation Rule',

  accountOfficialTitle: 'Agency & Copilot Settings',
  accountOfficialSubtitle:
    'Configure official profile, sync Power BI 2026 baseline JSON (3,598,826 records · 140.27 hrs avg · 93.86% closure), and manage n8n Copilot webhooks.',
  accountCitizenTitle: 'Citizen Profile & Preferences',
  accountCitizenSubtitle:
    'Manage your neighborhood address, 200m proximity radar, avatar, and earned 3D Safety Academy badges.',
  accountPowerBiSyncTitle: 'Power BI Baseline JSON Sync',
  accountApplyJsonBtn: 'Apply Sync JSON',
  accountResetJsonBtn: 'Reset 2026 Baseline',
  accountUploadJsonBtn: 'Upload JSON',
  accountDownloadTemplateBtn: 'Download Template',
  accountWebhookTitle: 'AI Copilot n8n Webhook Integration',
  accountWebhookTestBtn: 'Test Webhook',
  accountBadgesTitle: '3D Safety Academy Badges',
};

const AR: UiStrings = {
  live: 'مباشر',
  active: 'نشط',
  close: 'إغلاق',
  done: 'تم',
  cancel: 'إلغاء',
  reset: 'إعادة ضبط',
  hoursUnit: 'ساعة',
  all5Boroughs: 'جميع الأحياء (5)',
  allCategories: 'جميع الفئات',
  confirmations: 'تأكيد',
  crewsUnit: 'فرقة',
  viewAttachedPhoto: 'عرض صورة الدليل المرفقة',
  closePhotoPreview: 'إغلاق معاينة الصورة',
  errorBoundaryTitle: 'تعذر عرض هذا القسم مؤقتاً',
  errorBoundaryBody:
    'تم عزل خطأ غير متوقع في واجهة العرض للحفاظ على استقرار المنصة. يمكنك إعادة تحميل القسم دون فقدان بياناتك.',
  errorBoundaryReload: 'إعادة المحاولة',
  mapsKeyBannerTitle: 'تم تفعيل الوضع الاحتياطي لخريطة نيويورك',
  mapsKeyBannerBody:
    'تم رصد تقييد في مفتاح Google Maps API؛ تعمل الخريطة التفاعلية للأحياء الخمسة بكامل خصائصها.',
  mapsKeyDismiss: 'إخفاء',

  utilityPrefix: 'الذكاء الحضري لنيويورك 311',
  activeRolePrefix: 'الدور النشط',
  liveSync2026: 'مزامنة 2026 الحية',
  roleLabel: 'الدور',
  switchRoleHeader: 'تبديل الدور النشط للمنصة',
  roles: {
    citizen: {
      label: 'مواطن / مقيم في نيويورك',
      shortLabel: 'مواطن',
      summary: 'إرسال بلاغات 311، أكاديمية السلامة 3D وشفافية الحي.',
    },
    official: {
      label: 'مسؤول حكومي / صانع قرار',
      shortLabel: 'مسؤول حكومي',
      summary: 'محاكي الموارد SLA، تقارير PDF التنفيذية والعمليات الميدانية.',
    },
    researcher: {
      label: 'باحث ومحلل بيانات',
      shortLabel: 'باحث بيانات',
      summary: 'مخطط بيانات 2026 (3.60M)، الاتجاهات الشهرية وتصدير CSV.',
    },
  },
  officialNav: {
    home: 'الرئيسية',
    explorer: 'النظرة التنفيذية',
    analytics: 'مركز ملخص التحليلات',
    dispatch: 'العمليات والفرز المباشر',
    account: 'إعدادات الجهة والمساعد',
  },
  researcherNav: {
    home: 'الرئيسية',
    trends: 'مستكشف البيانات والاتجاهات',
    schema: 'مختبر المخطط النجمي والبيانات',
    analytics: 'مركز تحليلات Power BI',
  },
  languageMenuTitle: 'أكثر 10 لغات في نيويورك',
  languageMenuHint: 'تبديل تلقائي RTL / LTR',
  themeMenuTitle: 'المظهر والخطوط',
  accentPalette: 'لوحة الألوان المدنية',
  typographyPairing: 'نوع الخط',
  readingScale: 'حجم القراءة',
  darkModeLabel: 'الوضع الداكن',
  lightModeLabel: 'الوضع الفاتح',
  openInboxTooltip: 'فتح صندوق التوجيه الميداني للجهات',
  toggleMenuAria: 'فتح أو إغلاق القائمة',
  scaleSmall: 'مدمج',
  scaleDefault: 'قياسي',
  scaleLarge: 'كبير',

  copilotFabLabel: 'اسأل مساعد سيتي بالس',
  copilotTitle: 'مساعد سيتي بالس الذكي',
  copilotSubtitle: 'نيويورك 311 · قياسات 2026 الحية',
  copilotWelcomeTemplate:
    'مرحباً! أنا مساعد سيتي بالس الذكي المتصل ببيانات نيويورك 311 الموثقة لعام 2026 (3,598,826 سجل · معدل إغلاق {resRate}% · متوسط {avgHrs} ساعة). اسأل عن بؤر الأحياء أو التزام SLA أو السلامة.',
  copilotSettingsOfficial: 'إعدادات الجهة والمساعد الذكي',
  copilotSettingsCitizen: 'ملف المواطن والتفضيلات',
  copilotReset: 'إعادة ضبط المحادثة',
  copilotClose: 'إغلاق المساعد الذكي',
  copilotMapsGrounding: 'تضمين بيانات خرائط Google الحية',
  copilotOn: 'مفعّل',
  copilotOff: 'متوقف',
  copilotServiceNotice: 'تنبيه الخدمة',
  copilotMapsSources: 'مصادر خرائط Google',
  copilotThinking: 'جاري استشارة مساعد سيتي بالس الذكي...',
  copilotInputPlaceholder: 'اسأل عن بلاغات 311، التزام SLA، أو السلامة في نيويورك...',
  copilotSendAria: 'إرسال الرسالة',
  copilotErrorTag: 'خطأ',
  copilotMapsGroundedTag: 'Gemini · مرتبط بالخرائط',
  copilotQuickChips: [
    {
      id: 'peak-sla',
      label: 'فجوة SLA 2026 وأبرز الجهات',
      query: 'لخّص فجوة التزام SLA لعام 2026 (60.5% مقابل هدف 85.0%) وأبرز الجهات المستجيبة.',
    },
    {
      id: 'borough-equity',
      label: 'حجم الأحياء الخمسة والعدالة',
      query: 'قارن حجم بلاغات 2026 ومؤشر العدالة بين بروكلين وكوينز وبرونكس ومانهاتن وستاتن آيلاند.',
    },
    {
      id: 'safety-tip',
      label: 'أسرع طريقة للإبلاغ عن خطر',
      query: 'ما هي أسرع طريقة للإبلاغ عن خطر عاجل في الشارع أو المبنى عبر City Pulse؟',
    },
  ],

  homeHeroRecordsTag: '3,598,826 سجل موثق (3.60M) · نيويورك 311 (2026)',
  homeHeroTitle: 'الذكاء الحضري الفوري لنيويورك 311 وبوابة سلامة المواطنين.',
  homeHeroSubtitle:
    'منصة موحدة تربط بلاغات المواطنين الميدانية، ومحاكاة الموارد البلدية، وتحليلات Power BI، وأكاديمية السلامة ثلاثية الأبعاد عبر الأحياء الخمسة.',
  homeKpiTotalLabel: 'إجمالي بلاغات 311',
  homeKpiTotalCaption: 'إجمالي سجلات 2026 الموثقة ضمن النطاق',
  homeKpiResolutionLabel: 'معدل الإغلاق والحل (%)',
  homeKpiResolutionCaption: 'نسبة البلاغات المغلقة من إجمالي بلاغات 311',
  homeKpiAvgTimeLabel: 'متوسط زمن الإغلاق (ساعات)',
  homeKpiAvgTimeCaption: 'متوسط الوقت من فتح البلاغ حتى إغلاقه (الوسيط 7.32 ساعة)',
  homeKpiAcademyLabel: 'أكاديمية السلامة 3D',
  homeKpiAcademyLevels: '12 مستوى',
  homeKpiAcademyCaption: 'تدريبات تفاعلية ثلاثية الأبعاد للسلامة المدنية',
  homeCitizenMedianLabel: 'متوسط الإغلاق · الوسيط',
  homeCitizenOpenScopeLabel: 'بلاغ مفتوح ضمن نطاق 2026',
  homeRoleEyebrow: 'اختر بوابتك التشغيلية',
  homeRoleTitle: 'اختر دورك للدخول المباشر',
  homeRoleHint: 'يمكنك تبديل الدور في أي وقت من الشريط العلوي',
  homeRoleCards: {
    citizen: {
      tag: '01 · مواطن',
      title: 'مواطن / مقيم في نيويورك',
      description:
        'أبلغ عن مخاطر 311 مع إيصال PDF فوري، واستعرض شفافية الحي، وتدرّب داخل أكاديمية السلامة ذات الـ 12 مستوى.',
      cta: 'الدخول كمواطن',
      highlights: [
        'بلاغات 311 وتنزيل ملخص PDF فوري',
        'أكاديمية السلامة ثلاثية الأبعاد (12 مستوى)',
        'خريطة الشفافية العامة للحي',
      ],
    },
    official: {
      tag: '02 · مسؤول حكومي',
      title: 'مسؤول حكومي / صانع قرار',
      description:
        'شغّل محاكي الموارد ووقت الاستجابة، وأصدر التقارير التنفيذية للأحياء بصيغة PDF، وتابع لوحات Power BI الكاملة.',
      cta: 'الدخول كمسؤول حكومي',
      highlights: [
        'محاكي الموارد ووقت الاستجابة (What-If)',
        'تصدير التقرير التنفيذي للحي (PDF)',
        'العمليات الميدانية ومركز Power BI الكامل',
      ],
    },
    researcher: {
      tag: '03 · باحث بيانات',
      title: 'باحث ومحلل بيانات',
      description:
        'استكشف مخطط 3,598,826 سجل موثق (3.60M) لعام 2026، وصدّر بيانات CSV النظيفة، وحلّل الاتجاهات الشهرية.',
      cta: 'الدخول كباحث بيانات',
      highlights: [
        'مختبر مخطط بيانات 2026 (3,598,826 سجل)',
        'تصدير فوري لملفات CSV للأحياء والبلاغات',
        'الاتجاهات الشهرية لعام 2026 ومركز Power BI',
      ],
    },
  },
  homeAcademyEyebrow: 'أكاديمية السلامة الميدانية · محاكاة ثلاثية الأبعاد مدمجة',
  homeAcademyTitle: 'أكاديمية السلامة ثلاثية الأبعاد — 12 مستوى عبر 4 أحياء',
  homeAcademyDesc:
    'خض 12 مهمة تفاعلية واقعية في شوارع مانهاتن وبرونكس وبروكلين وكوينز لتعلم البروتوكول الصحيح للتعامل مع شكاوى 311 والطوارئ الحضرية مع طقس ديناميكي ورادار حي.',
  homeAcademySideTitle: 'العب مباشرة داخل بوابة المواطن والأكاديمية',
  homeAcademySideDesc:
    'يدعم وضع ملء الشاشة، والتحكم بلوحة المفاتيح أو اللمس، والطقس الديناميكي، وإرشادات متعددة اللغات داخل المنصة.',
  homeAcademyCta: 'ابدأ أكاديمية السلامة (12 مستوى)',
  homeAcademyLevelsPrefix: 'المستويات',
  homeFooterCitizen:
    'نبض المدينة للاستخبارات البلدية · 3,598,826 سجل موثق (3.60M) · نسخة أحياء نيويورك الخمسة',
  homeFooterAcademy: 'أكاديمية السلامة',

  explorerCitizenBadge: 'شفافية المواطنين · معيار 2026',
  explorerCitizenTitle: 'مستكشف البؤر والأحياء الخمسة في نيويورك',
  explorerCitizenSubtitle:
    'استعرض أداء الخدمات الحضري لعام 2026 (3,598,826 سجل · 60.5% SLA · 93.86% إغلاق) وتابع البلاغات النشطة عبر الأحياء الخمسة.',
  explorerOfficialBadge: 'غرفة العمليات التنفيذية · معيار 2026',
  explorerOfficialTitle: 'العمليات التنفيذية للأحياء الخمسة ومحاكي What-If',
  explorerOfficialSubtitle:
    'حاكِ توزيع الفرق الميدانية والميزانية والصيانة الوقائية مقابل معيار 2026 (3,598,826 سجل · 60.5% SLA مقابل هدف 85.0%).',
  explorerExportPdfBtn: 'تصدير التقرير التنفيذي للحي (PDF)',
  explorerFilterBorough: 'الحي',
  explorerFilterCategory: 'الفئة',
  explorerMapTitle: 'خريطة البؤر التفاعلية للأحياء الخمسة',
  explorerMapSubtitle: 'اضغط على أي حي أو علامة خطر لعرض القياسات المباشرة',
  explorerTelemetryTitle: 'قياسات الحي المحدد',
  explorerOpenTickets: 'البلاغات المفتوحة',
  explorerAvgWait: 'متوسط الإغلاق',
  explorerActiveCrews: 'الفرق الميدانية النشطة',
  explorerEquityIndex: 'مؤشر العدالة الجغرافية',
  explorerSlaCompliance: 'الالتزام بـ SLA',
  explorerResolutionRate: 'معدل الإغلاق',
  explorerSimulatorTitle: 'محاكي الموارد ومستوى الخدمة (What-If)',
  explorerSimulatorSubtitle: 'اضبط الموارد الميدانية لتوقع زمن الإغلاق وتحسن العدالة وتقليص المتراكم.',
  explorerSimCrews: 'إجمالي الفرق الميدانية',
  explorerSimOvertime: 'ميزانية العمل الإضافي ($M)',
  explorerSimPreventive: 'نسبة الصيانة الوقائية (%)',
  explorerSimEquity: 'وزن أولوية العدالة (%)',
  explorerSimReset: 'إعادة ضبط المعيار',
  explorerSimProjectedRes: 'متوسط الإغلاق المتوقع',
  explorerSimProjectedEquity: 'مؤشر العدالة المتوقع',
  explorerSimBacklogDays: 'مدة تصريف المتراكم',
  explorerSimAnnualSavings: 'الوفر السنوي التقديري',
  explorerEquityTableTitle: 'جدول العدالة والأداء عبر الأحياء الخمسة',
  explorerEquityTableSubtitle: 'بيانات معيار 2026 المتزامنة لجميع أحياء نيويورك',
  explorerColBorough: 'الحي',
  explorerColTotal: 'إجمالي البلاغات',
  explorerColOpen: 'المتراكم المفتوح',
  explorerColResolution: 'معدل الإغلاق',
  explorerColAvgWait: 'متوسط الإغلاق',
  explorerColEquity: 'مؤشر العدالة',
  explorerColCrews: 'الفرق النشطة',
  explorerCitizenCardTitle: 'الشفافية العامة والمشاركة المدنية',
  explorerCitizenCardBody:
    'يُحدّث كل بلاغ من المواطنين لوحة الحي وطابور التوجيه مباشرة. يمكنك التبديل إلى دور المسؤول الحكومي لتشغيل محاكي الموارد.',
  explorerSwitchToOfficial: 'التبديل إلى وضع المسؤول',
  explorerPlayAcademy: 'أكاديمية السلامة 3D',
  explorerSubmitTicket: 'إرسال بلاغ جديد',

  analyticsCitizenTitle: 'مركز تحليلات المواطن',
  analyticsCitizenSubtitle:
    'شفافية فورية للأحياء مدعومة بـ Microsoft Power BI وبيانات نيويورك 311 الموثقة لعام 2026 (3,598,826 سجل).',
  analyticsOfficialTitle: 'مركز ملخص التحليلات التنفيذية',
  analyticsOfficialSubtitle:
    'مساحة عمل Power BI التنفيذية من 4 صفحات لـ 3,598,826 سجل (3.60M) مع 60.5% التزام SLA مقابل هدف 85.0% ومتوسط 140.27 ساعة.',
  analyticsResearcherTitle: 'مركز تحليلات Power BI (بيانات 2026)',
  analyticsResearcherSubtitle:
    'معيار 3.60M (3,598,826) سجل موثق لعام 2026 — متوسط إغلاق 140.27 ساعة مقابل الوسيط 7.32 ساعة، التزام SLA 60.5% (الهدف 85.0%) وإغلاق 93.86%.',
  analyticsPocLabel: 'إثبات مفهوم قابل للتوسع (Scalable PoC)',
  analyticsPocNoteBtn: 'الملاحظة المعمارية',
  analyticsPocFullBrief: 'عرض المذكرة الكاملة',
  analyticsPocCollapse: 'إغلاق الملاحظة المعمارية',
  analyticsPocResearcherTag: '3.60M (3,598,826) سجل NYC 311 (2026) ← منظومة الشكاوى الحكومية الموحدة',
  analyticsPocStandardTag: '3.60M (3,598,826) سجل NYC 311 (2026) ← منظومة الشكاوى الحكومية الموحدة',
  analyticsPocResearcherHeadline:
    'معيار 3.60M (3,598,826) سجل موثق لعام 2026 جاهز للنشر الفوري على منظومة الشكاوى الحكومية الموحدة',
  analyticsPocStandardHeadline:
    'بنية معالجة 3.60M (3,598,826) سجل بلدي جاهزة للنشر الفوري على منظومة الشكاوى الحكومية الموحدة',
  analyticsPocCard1ResearcherTitle: 'معيار 3.60M (3,598,826) سجل موثق لعام 2026',
  analyticsPocCard1StandardTitle: 'معيار 3.60M (3,598,826) سجل موثق لعام 2026',
  analyticsPocCard2Title: 'جاهز لمنظومة الشكاوى الحكومية الموحدة',
  analyticsPocCard2Body:
    'مصمم ببنية معيارية متعددة اللغات (عربي RTL ولغات متعددة LTR) للربط المباشر مع منظومة الشكاوى الحكومية الموحدة.',
  analyticsPocCard3Title: 'ترشيد الميزانية وتحقيق هدف 85% SLA',
  analyticsPocCard3Body:
    'يخفض محرك الدمج المكاني (200م) البلاغات المكررة مما يوفر 18%–24% من تكلفة الحملات ويقرب الالتزام من هدف 85.0% SLA.',
  analyticsPbiWorkspaceBtn: 'مساحة عمل Power BI',
  analyticsBuiltInBtn: 'العرض المدمج',
  analyticsShowPbiBtn: 'عرض لوحات Power BI',
  analyticsConfigureEmbedBtn: 'إعداد رابط التضمين',
  analyticsConnectPbiLabel: 'ربط رابط نشر Power BI (Publish-to-Web)',
  analyticsSaveEmbedBtn: 'حفظ ودمج التقرير',
  analyticsCitizenLineTitle: 'ملخص الأحياء المباشر للمواطنين',
  analyticsCitizenLineDesc:
    'ملخص شفافية مباشر · التزام SLA 60.5% · إغلاق 93.86% · متراكم مفتوح 6.1% · متوسط 140.27 ساعة / وسيط 7.32 ساعة.',
  analyticsKpiTotal: 'إجمالي بلاغات 311',
  analyticsKpiResolution: 'معدل الإغلاق والحل (%)',
  analyticsKpiAvgRes: 'متوسط زمن الإغلاق (ساعات)',
  analyticsKpiEquity: 'متوسط مؤشر العدالة الجغرافية',
  analyticsKpiPeakWindow: 'ساعات الذروة اليومية',
  analyticsKpiTopSector: 'أكبر قطاع خدمات (2026)',
  analyticsKpiTopCategory: 'أكثر البلاغات تسجيلاً',
  analyticsKpiQuietestPrefix: 'الأهدأ',
  analyticsTabs: {
    executive: 'النظرة التنفيذية',
    agency: 'أداء الجهات وSLA',
    temporal: 'الاتجاهات الزمنية',
    citizen: 'شفافية المواطن والعدالة',
  },
  pbiCitizenHeader: 'لوحات شفافية المواطن (City Pulse)',
  pbiOfficialHeader: 'لوحة تحليلات City Pulse التنفيذية (4 صفحات)',
  pbiOfficialBanner: 'متاح للمسؤولين: جميع لوحات Power BI الأربعة مفعّلة.',
  pbiFullScreen: 'ملء الشاشة',
  pbiExitFullScreen: 'إنهاء ملء الشاشة',
  pbiOverviewLabel: 'النظرة العامة (3.60M سجل)',
  pbiAgencyLabel: 'أداء الجهات ومستوى الخدمة SLA',
  pbiTemporalLabel: 'الاتجاهات الزمنية والتنبؤ',
  pbiAgencyDesc:
    'لوحة تنفيذية للمسؤولين: مقارنة أداء الجهات الحكومية، هدف 85.0% SLA مقابل 60.5% الفعلي، والبلاغات المتأخرة.',
  pbiTemporalDesc:
    'لوحة تنفيذية للمسؤولين: تحليل الذروة الشهرية لعام 2026 وأيام الأسبوع وتوزيع الأحياء الخمسة.',
  pbiLoadingPrefix: 'جارٍ تحميل',
  pbiConnecting: 'الاتصال بخدمة Microsoft Power BI',
  pbiSourcePrefix: 'المصدر: Microsoft Power BI',
  pbiFallbackHelp:
    'إذا طلب المتصفح تسجيل الدخول إلى Microsoft أو قيّد الإطار المضمّن، افتح التقرير مباشرة في Power BI أو بدّل إلى الملخص المدمج.',
  pbiSyncedSummaryBtn: 'الملخص المدمج المتزامن',

  dispatchTitle: 'العمليات الميدانية والفرز المباشر',
  dispatchSubtitle:
    'تحديد أولويات بلاغات 311، دمج المكررات ضمن 200م، توجيه الجهات ومتابعة مهلة SLA مقابل معيار 2026 (3,598,826 سجل · 93.86% إغلاق · متوسط 140.27 ساعة).',
  dispatchSearchPlaceholder: 'ابحث برقم البلاغ أو العنوان أو الجهة...',
  dispatchAllStatuses: 'جميع الحالات',
  dispatchAllSeverities: 'جميع مستويات الخطورة',
  dispatchAllSla: 'جميع حالات SLA',
  dispatchExportSummary: 'ملخص التوجيه PDF',
  dispatchDuplicateEngine: 'محرك الدمج المكاني (200م)',
  dispatchMergeBtn: 'دمج المكرر',
  dispatchMarkDispatched: 'توجيه فرقة',
  dispatchMarkInProgress: 'قيد المعالجة',
  dispatchMarkResolved: 'تم الحل',
  dispatchViewOnMap: 'تحديد على الخريطة',
  dispatchDownloadPdf: 'تقرير PDF',
  dispatchUnmaskContact: 'إظهار بيانات المُبلّغ',
  dispatchAuditLog: 'سجل تدقيق الوصول للبيانات',

  trendsBadge: 'قاعدة بيانات NYC 311 لعام 2026 · 3,598,826 سجل',
  trendsTitle: 'مستكشف البيانات واتجاهات 2026 الشهرية',
  trendsSubtitle:
    'توزيع عام 2026 فقط عبر 4 قطاعات خدمة (Service_Sector)، والموسمية الشهرية، وخريطة الذروة الساعية، وإحصائيات العدالة للأحياء الخمسة.',
  trendsMonthlyTitle: 'الاتجاهات الشهرية للبلاغات لعام 2026 (يناير – ديسمبر 2026)',
  trendsMonthlySubtitle:
    'نموذج عام 2026 فقط بإجمالي 3,598,826 سجل موثق عبر الطرق والمرور (45.2%) والإسكان (32.8%) والصحة والبيئة (13.7%) والمياه والصرف (8.4%).',
  trendsSeriesAll: 'جميع القطاعات (3.60M)',
  trendsSeriesRoads: 'الطرق والمرور (45.2%)',
  trendsSeriesHousing: 'الإسكان والمباني (32.8%)',
  trendsSeriesHealth: 'الصحة والبيئة (13.7%)',
  trendsSeriesWater: 'المياه والصرف (8.4%)',
  trendsSeasonAll: 'كامل عام 2026',
  trendsSeasonWinter: 'ذروة التدفئة الشتوية',
  trendsSeasonSummer: 'ذروة الصيف',
  trendsSeasonStorm: 'العواصف والأمطار',
  trendsSeasonalityTitle: 'مؤشر الموسمية الشهرية 2026 (100 = المتوسط السنوي)',
  trendsHeatmapTitle: 'خريطة كثافة البلاغات حسب اليوم والساعة',
  trendsEquityTitle: 'العلاقة بين مؤشر العدالة ومتوسط الانتظار',
  trendsBoroughTableTitle: 'الملخص الإحصائي للأحياء الخمسة (2026)',
  trendsBoroughTableSubtitle:
    'إجمالي 2026 الموثق (3,598,826 سجل · 93.86% إغلاق · متوسط 140.27 ساعة · وسيط 7.32 ساعة)',
  trendsColBorough: 'الحي',
  trendsColTotal: 'إجمالي 2026',
  trendsColShare: 'الحصة',
  trendsColClosure: 'معدل الإغلاق',
  trendsColAvgRes: 'متوسط الإغلاق',
  trendsColMedian: 'الوسيط',
  trendsColEquity: 'مؤشر العدالة',
  trendsColTopIssue: 'المحرك الرئيسي',
  trendsCitywideRow: 'إجمالي مدينة نيويورك (2026)',

  schemaBadge: 'مخطط Power BI النجمي · مواصفات نموذج 2026',
  schemaTitle: 'مختبر البيانات والمخطط النجمي',
  schemaSubtitle:
    'قاموس البيانات التفاعلي لجدول Fact-NYC311-Rwquests (3,598,826 صفاً موثقاً لعام 2026) وجداول الأبعاد وLive_Web_Reports وخطوط ETL.',
  schemaExportBoroughCsv: 'تصدير CSV للأحياء',
  schemaExportIncidentCsv: 'تصدير CSV للبلاغات',
  schemaExportSchemaJson: 'تصدير JSON للمخطط',
  schemaTopologyTitle: 'بنية المخطط النجمي (اضغط على أي جدول للفحص)',
  schemaTopologySubtitle: 'علاقات 1:* تربط Fact-NYC311-Rwquests بأربعة أبعاد + Live_Web_Reports',
  schemaDictionaryTitle: 'قاموس الأعمدة وقواعد التحقق',
  schemaSampleRowTitle: 'عينة سجل موثّق (JSON)',
  schemaPipelineTitle: 'خط معالجة وتنظيف بيانات 2026 الآلي',
  schemaPipelineSubtitle: 'استيعاب GitHub Actions + قواعد تنظيف Power Query M',
  schemaColName: 'العمود',
  schemaColKey: 'المفتاح',
  schemaColType: 'النوع',
  schemaColNull: 'يقبل فراغ',
  schemaColRule: 'قاعدة العمل / التحقق',

  accountOfficialTitle: 'إعدادات الجهة والمساعد الذكي',
  accountOfficialSubtitle:
    'إعداد ملف المسؤول، مزامنة JSON لمعيار Power BI 2026 (3,598,826 سجل · متوسط 140.27 ساعة · إغلاق 93.86%) وإدارة Webhook.',
  accountCitizenTitle: 'ملف المواطن والتفضيلات',
  accountCitizenSubtitle:
    'إدارة عنوان الحي، رادار السلامة 200م، الصورة الرمزية، وشارات أكاديمية السلامة 3D.',
  accountPowerBiSyncTitle: 'مزامنة JSON لمعيار Power BI',
  accountApplyJsonBtn: 'تطبيق JSON',
  accountResetJsonBtn: 'استعادة معيار 2026',
  accountUploadJsonBtn: 'رفع ملف JSON',
  accountDownloadTemplateBtn: 'تحميل القالب',
  accountWebhookTitle: 'ربط n8n Webhook للمساعد الذكي',
  accountWebhookTestBtn: 'اختبار الاتصال',
  accountBadgesTitle: 'شارات أكاديمية السلامة 3D',
};

const ES: UiStrings = {
  ...EN,
  live: 'en vivo',
  active: 'Activo',
  close: 'Cerrar',
  done: 'Listo',
  cancel: 'Cancelar',
  reset: 'Restablecer',
  hoursUnit: 'hrs',
  all5Boroughs: 'Los 5 Distritos',
  allCategories: 'Todas las Categorías',
  confirmations: 'confirmaciones',
  crewsUnit: 'equipos',
  viewAttachedPhoto: 'Ver evidencia fotográfica adjunta',
  closePhotoPreview: 'Cerrar vista previa',
  errorBoundaryTitle: 'Sección Temporalmente No Disponible',
  errorBoundaryBody:
    'Se aisló un error inesperado para proteger el resto de City Pulse. Puedes recargar esta sección sin perder tu sesión.',
  errorBoundaryReload: 'Recargar Sección',
  mapsKeyBannerTitle: 'Mapa Vectorial de Respaldo Activo',
  mapsKeyBannerBody:
    'Se detectó un límite en la clave de Google Maps API. El mapa interactivo de los 5 distritos sigue totalmente operativo.',
  mapsKeyDismiss: 'Ocultar',

  utilityPrefix: 'Inteligencia Urbana NYC 311',
  activeRolePrefix: 'Rol Activo',
  liveSync2026: 'Sincronización 2026',
  roleLabel: 'Rol',
  switchRoleHeader: 'Cambiar Rol de Espacio de Trabajo',
  roles: {
    citizen: {
      label: 'Ciudadano / Residente de NYC',
      shortLabel: 'Ciudadano',
      summary: 'Reporta incidentes 311, juega la Academia 3D y revisa transparencia local.',
    },
    official: {
      label: 'Funcionario Público / Alcaldía',
      shortLabel: 'Funcionario',
      summary: 'Simulador SLA What-If, Informes PDF Ejecutivos y Despacho en Vivo.',
    },
    researcher: {
      label: 'Investigador / Analista de Datos',
      shortLabel: 'Investigador',
      summary: 'Esquema 2026 (3.60M), tendencias mensuales, CSV y Power BI.',
    },
  },
  officialNav: {
    home: 'Inicio',
    explorer: 'Vista Ejecutiva',
    analytics: 'Centro de Analítica',
    dispatch: 'Despacho y Triaje en Vivo',
    account: 'Agencia y Copiloto IA',
  },
  researcherNav: {
    home: 'Inicio',
    trends: 'Explorador y Tendencias',
    schema: 'Laboratorio de Esquema',
    analytics: 'Centro Power BI',
  },
  languageMenuTitle: 'Top 10 Idiomas de NYC',
  languageMenuHint: 'Diseño automático RTL / LTR',
  themeMenuTitle: 'Tema y Tipografía',
  accentPalette: 'Paleta de Acento Cívico',
  typographyPairing: 'Tipografía',
  readingScale: 'Tamaño de Lectura',
  darkModeLabel: 'Modo Oscuro',
  lightModeLabel: 'Modo Claro',
  openInboxTooltip: 'Abrir Bandeja de Despacho en Vivo',
  toggleMenuAria: 'Abrir menú de navegación',
  scaleSmall: 'Compacto',
  scaleDefault: 'Estándar',
  scaleLarge: 'Grande',

  copilotFabLabel: 'Preguntar a City Pulse IA',
  copilotTitle: 'Copiloto City Pulse IA',
  copilotSubtitle: 'NYC 311 · Telemetría 2026 en Vivo',
  copilotWelcomeTemplate:
    '¡Hola! Soy el Copiloto de City Pulse IA conectado al conjunto verificado NYC 311 2026 (3,598,826 registros · {resRate}% cierre · {avgHrs} hrs promedio). Pregunta sobre distritos, SLA o seguridad.',
  copilotSettingsOfficial: 'Configuración de Agencia e IA',
  copilotSettingsCitizen: 'Perfil Ciudadano y Preferencias',
  copilotReset: 'Reiniciar conversación',
  copilotClose: 'Cerrar copiloto',
  copilotMapsGrounding: 'Conexión en Vivo con Google Maps',
  copilotOn: 'ACTIVO',
  copilotOff: 'INACTIVO',
  copilotServiceNotice: 'Aviso de Servicio',
  copilotMapsSources: 'Fuentes de Google Maps',
  copilotThinking: 'Consultando a City Pulse IA...',
  copilotInputPlaceholder: 'Pregunta sobre tendencias 311, SLA o seguridad en NYC...',
  copilotSendAria: 'Enviar mensaje',
  copilotErrorTag: 'Error',
  copilotMapsGroundedTag: 'Gemini · Google Maps',
  copilotQuickChips: [
    {
      id: 'peak-sla',
      label: 'Brecha SLA 2026 y Agencias',
      query: 'Resume la brecha de cumplimiento SLA 2026 (60.5% vs meta 85.0%) y las principales agencias.',
    },
    {
      id: 'borough-equity',
      label: 'Volumen y Equidad por Distrito',
      query: 'Compara el volumen 2026 y el índice de equidad entre Brooklyn, Queens, Bronx, Manhattan y Staten Island.',
    },
    {
      id: 'safety-tip',
      label: 'Cómo reportar un peligro rápido',
      query: '¿Cuál es la forma más rápida de reportar un peligro urbano urgente en City Pulse?',
    },
  ],

  homeHeroRecordsTag: '3,598,826 REGISTROS VERIFICADOS (3.60M) · NYC 311 (2026)',
  homeHeroTitle: 'Inteligencia Urbana NYC 311 en Tiempo Real y Seguridad Ciudadana.',
  homeHeroSubtitle:
    'Portal unificado que combina reportes 311 geolocalizados, simulación SLA por distrito, analítica Power BI y nuestra Academia de Seguridad 3D de 12 niveles.',
  homeKpiTotalLabel: 'Total de Tickets 311',
  homeKpiTotalCaption: 'Registros verificados de NYC 311 (2026)',
  homeKpiResolutionLabel: 'Tasa de Resolución %',
  homeKpiResolutionCaption: 'Porcentaje de tickets cerrados del total 311',
  homeKpiAvgTimeLabel: 'Tiempo Promedio de Cierre (Hrs)',
  homeKpiAvgTimeCaption: 'Tiempo promedio de cierre (Mediana 7.32 hrs)',
  homeKpiAcademyLabel: 'Academia de Seguridad 3D',
  homeKpiAcademyLevels: '12 Niveles',
  homeKpiAcademyCaption: 'Simulacros interactivos en 3D',
  homeCitizenMedianLabel: 'Tiempo promedio · Mediana',
  homeCitizenOpenScopeLabel: 'tickets abiertos en el alcance 2026',
  homeRoleEyebrow: 'Acceso por Rol',
  homeRoleTitle: 'Selecciona Tu Rol para Comenzar',
  homeRoleHint: 'Cambia de rol en cualquier momento desde la barra superior',
  homeRoleCards: {
    citizen: {
      tag: '01 · Ciudadano',
      title: 'Ciudadano / Residente de NYC',
      description:
        'Envía reportes 311 geolocalizados con recibo PDF inmediato, consulta la seguridad del vecindario y juega la Academia 3D.',
      cta: 'Entrar como Ciudadano',
      highlights: [
        'Reportes 311 y Recibos PDF Inmediatos',
        'Academia de Seguridad 3D (12 Niveles)',
        'Mapa Público de Transparencia Vecinal',
      ],
    },
    official: {
      tag: '02 · Funcionario',
      title: 'Funcionario Público / Alcaldía',
      description:
        'Ejecuta simulaciones What-If de equipos y presupuesto SLA, genera informes PDF por distrito y supervisa las 4 vistas de Power BI.',
      cta: 'Entrar como Funcionario',
      highlights: [
        'Simulador What-If de Recursos y SLA',
        'Generador de Informes Ejecutivos PDF',
        'Despacho en Vivo y Centro Power BI',
      ],
    },
    researcher: {
      tag: '03 · Investigador',
      title: 'Investigador / Analista de Datos',
      description:
        'Inspecciona el esquema 2026 de 3,598,826 registros (3.60M), exporta archivos CSV limpios y explora tendencias mensuales.',
      cta: 'Entrar como Investigador',
      highlights: [
        'Laboratorio de Esquema 2026 (3,598,826)',
        'Exportaciones CSV de Distritos e Incidentes',
        'Tendencias Mensuales 2026 y Power BI',
      ],
    },
  },
  homeAcademyEyebrow: 'SIMULACIÓN 3D NATIVA · ACADEMIA DE SEGURIDAD CIUDADANA',
  homeAcademyTitle: 'Academia de Seguridad de 12 Niveles en 4 Distritos',
  homeAcademyDesc:
    'Recorre Manhattan, The Bronx, Brooklyn y Queens completando 12 misiones prácticas de 311 con clima dinámico, radar táctico e insignias de seguridad.',
  homeAcademySideTitle: 'Jugable Directamente en el Portal',
  homeAcademySideDesc:
    'Incluye pantalla completa, controles táctiles y de teclado, clima dinámico y guía multilingüe dentro de City Pulse.',
  homeAcademyCta: 'Iniciar Academia de Seguridad (12 Niveles)',
  homeAcademyLevelsPrefix: 'Niveles',
  homeFooterCitizen:
    'City Pulse Inteligencia Municipal · 3,598,826 Registros Verificados (3.60M) · Edición 5 Distritos',
  homeFooterAcademy: 'Academia 12 Niveles',

  explorerCitizenBadge: 'TRANSPARENCIA CIUDADANA · BASE 2026',
  explorerCitizenTitle: 'Explorador de Puntos Críticos y Vecindarios de NYC',
  explorerCitizenSubtitle:
    'Consulta el desempeño urbano 2026 (3,598,826 registros · 60.5% SLA · 93.86% cierre) y peligros activos en los 5 distritos.',
  explorerOfficialBadge: 'COMANDO EJECUTIVO · BASE 2026',
  explorerOfficialTitle: 'Operaciones Ejecutivas y Simulador What-If',
  explorerOfficialSubtitle:
    'Modela asignación de equipos, horas extra e inspecciones preventivas frente a la base 2026 (3,598,826 registros · 60.5% SLA vs meta 85.0%).',
  explorerExportPdfBtn: 'Informe Ejecutivo PDF',
  explorerFilterBorough: 'Distrito',
  explorerFilterCategory: 'Categoría',
  explorerMapTitle: 'Mapa Interactivo de los 5 Distritos',
  explorerMapSubtitle: 'Haz clic en un distrito o incidente para ver telemetría en vivo',
  explorerTelemetryTitle: 'Telemetría del Distrito',
  explorerOpenTickets: 'Tickets Abiertos',
  explorerAvgWait: 'Resolución Promedio',
  explorerActiveCrews: 'Equipos Activos',
  explorerEquityIndex: 'Índice de Equidad',
  explorerSlaCompliance: 'Cumplimiento SLA',
  explorerResolutionRate: 'Tasa de Cierre',
  explorerSimulatorTitle: 'Simulador de Recursos y SLA (What-If)',
  explorerSimulatorSubtitle: 'Ajusta parámetros operativos para proyectar tiempos de cierre y equidad.',
  explorerSimCrews: 'Equipos de Campo',
  explorerSimOvertime: 'Presupuesto Horas Extra ($M)',
  explorerSimPreventive: 'Mantenimiento Preventivo (%)',
  explorerSimEquity: 'Peso de Prioridad de Equidad (%)',
  explorerSimReset: 'Restablecer Base',
  explorerSimProjectedRes: 'Resolución Proyectada',
  explorerSimProjectedEquity: 'Equidad Proyectada',
  explorerSimBacklogDays: 'Días para Despejar Pendientes',
  explorerSimAnnualSavings: 'Eficiencia Anual Est.',
  explorerEquityTableTitle: 'Matriz de Equidad y Desempeño de 5 Distritos',
  explorerEquityTableSubtitle: 'Base 2026 sincronizada para toda la ciudad',
  explorerColBorough: 'Distrito',
  explorerColTotal: 'Total Tickets 311',
  explorerColOpen: 'Pendientes Abiertos',
  explorerColResolution: 'Tasa de Cierre',
  explorerColAvgWait: 'Resolución Prom.',
  explorerColEquity: 'Índice de Equidad',
  explorerColCrews: 'Equipos Activos',
  explorerCitizenCardTitle: 'Transparencia Pública y Acción Cívica',
  explorerCitizenCardBody:
    'Cada reporte ciudadano alimenta directamente el panel vecinal y la cola de despacho. Cambia a Funcionario para usar el simulador What-If.',
  explorerSwitchToOfficial: 'Cambiar a Vista Oficial',
  explorerPlayAcademy: 'Academia 3D',
  explorerSubmitTicket: 'Reportar Peligro',

  analyticsCitizenTitle: 'Centro de Analítica Ciudadana',
  analyticsCitizenSubtitle:
    'Transparencia vecinal con Microsoft Power BI y el conjunto verificado NYC 311 2026 (3,598,826 registros).',
  analyticsOfficialTitle: 'Centro Ejecutivo de Analítica',
  analyticsOfficialSubtitle:
    'Espacio Power BI de 4 vistas con 3,598,826 registros (3.60M), 60.5% cumplimiento SLA vs meta 85.0% y 140.27 hrs promedio.',
  analyticsResearcherTitle: 'Centro Power BI (Corpus 2026)',
  analyticsResearcherSubtitle:
    'Referencia 3.60M (3,598,826) Registros Verificados 2026 — 140.27 hrs Promedio vs 7.32 hrs Mediana, 60.5% SLA (meta 85.0%) y 93.86% Cierre.',
  analyticsPocLabel: 'Prueba de Concepto GovTech Escalable',
  analyticsPocNoteBtn: 'Nota de Arquitectura',
  analyticsPocFullBrief: 'Resumen Ejecutivo Completo',
  analyticsPocCollapse: 'Ocultar Nota de Arquitectura',
  analyticsPocResearcherTag: '3.60M (3,598,826) NYC 311 (2026) → Portal Unificado de Quejas Municipales',
  analyticsPocStandardTag: '3.60M (3,598,826) NYC 311 (2026) → Portal Unificado de Quejas Municipales',
  analyticsPocResearcherHeadline:
    'Tubería de 3.60M (3,598,826) Registros Verificados 2026 Lista para Despliegue Municipal Escalable',
  analyticsPocStandardHeadline:
    'Tubería NYC 311 de 3.60M (3,598,826) Registros Lista para Despliegue Municipal',
  analyticsPocCard1ResearcherTitle: '3.60M (3,598,826) Registros Verificados 2026',
  analyticsPocCard1StandardTitle: 'Base Verificada 3.60M (3,598,826) 2026',
  analyticsPocCard2Title: 'Listo para Portales Municipales Unificados',
  analyticsPocCard2Body:
    'Arquitectura desacoplada y multilingüe (RTL + LTR) lista para integrarse con sistemas municipales y nacionales de quejas.',
  analyticsPocCard3Title: 'Optimización Presupuestaria y Meta 85% SLA',
  analyticsPocCard3Body:
    'La deduplicación espacial de 200m elimina despachos repetidos, ahorrando 18%–24% del presupuesto rumbo al 85.0% SLA.',
  analyticsPbiWorkspaceBtn: 'Espacio Power BI',
  analyticsBuiltInBtn: 'Vista Integrada',
  analyticsShowPbiBtn: 'Mostrar Paneles Power BI',
  analyticsConfigureEmbedBtn: 'Configurar Enlace',
  analyticsConnectPbiLabel: 'Conectar URL Publish-to-Web de Power BI',
  analyticsSaveEmbedBtn: 'Guardar e Incrustar',
  analyticsCitizenLineTitle: 'Resumen Vecinal Ciudadano en Vivo',
  analyticsCitizenLineDesc:
    'Transparencia vecinal · 60.5% SLA · 93.86% cierre · 6.1% pendientes · 140.27 hrs prom. / 7.32 hrs mediana.',
  analyticsKpiTotal: 'Total de Tickets 311',
  analyticsKpiResolution: 'Tasa de Resolución %',
  analyticsKpiAvgRes: 'Tiempo Prom. de Cierre (Hrs)',
  analyticsKpiEquity: 'Índice de Equidad Vecinal',
  analyticsKpiPeakWindow: 'Ventana Diaria Pico',
  analyticsKpiTopSector: 'Sector Principal (2026)',
  analyticsKpiTopCategory: 'Categoría Más Reportada',
  analyticsKpiQuietestPrefix: 'Más tranquila',
  analyticsTabs: {
    executive: 'Resumen Ejecutivo',
    agency: 'Agencias y SLA',
    temporal: 'Tendencias Temporales',
    citizen: 'Transparencia y Equidad',
  },
  pbiCitizenHeader: 'Paneles de Transparencia Ciudadana',
  pbiOfficialHeader: 'Analítica Ejecutiva City Pulse (4 Paneles)',
  pbiOfficialBanner: 'Espacio Oficial: Los 4 paneles de Power BI están desbloqueados.',
  pbiFullScreen: 'Pantalla Completa',
  pbiExitFullScreen: 'Salir de Pantalla Completa',
  pbiOverviewLabel: 'Resumen General (3.60M Registros)',
  pbiAgencyLabel: 'Desempeño de Agencias y SLA',
  pbiTemporalLabel: 'Tendencias Temporales',
  pbiAgencyDesc:
    'Vista Oficial: Ranking de agencias, meta 85.0% SLA frente a 60.5% real y tickets vencidos.',
  pbiTemporalDesc:
    'Vista Oficial: Trayectoria mensual 2026, distribución semanal y desglose por los 5 distritos.',
  pbiLoadingPrefix: 'Cargando',
  pbiConnecting: 'Conectando al informe interactivo de Microsoft Power BI',
  pbiSourcePrefix: 'Fuente: Microsoft Power BI',
  pbiFallbackHelp:
    'Si Microsoft solicita inicio de sesión o el navegador restringe el marco incrustado, abre el informe en Power BI o usa el resumen integrado.',
  pbiSyncedSummaryBtn: 'Resumen Integrado Sincronizado',

  dispatchTitle: 'Despacho y Triaje en Vivo',
  dispatchSubtitle:
    'Prioriza incidentes 311, fusiona duplicados de 200m, asigna agencias y controla los SLA frente a la base 2026 (3,598,826 registros · 93.86% cierre · 140.27 hrs prom.).',
  dispatchSearchPlaceholder: 'Buscar ID, dirección, agencia o palabra clave...',
  dispatchAllStatuses: 'Todos los Estados',
  dispatchAllSeverities: 'Todas las Severidades',
  dispatchAllSla: 'Todos los SLA',
  dispatchExportSummary: 'Resumen de Despacho PDF',
  dispatchDuplicateEngine: 'Motor de Deduplicación Espacial (200m)',
  dispatchMergeBtn: 'Fusionar Duplicado',
  dispatchMarkDispatched: 'Despachar Equipo',
  dispatchMarkInProgress: 'En Progreso',
  dispatchMarkResolved: 'Marcar Resuelto',
  dispatchViewOnMap: 'Ver en Mapa',
  dispatchDownloadPdf: 'Ticket PDF',
  dispatchUnmaskContact: 'Revelar Contacto',
  dispatchAuditLog: 'Registro de Auditoría PII',

  trendsBadge: 'CORPUS ESTADÍSTICO NYC 311 2026 · 3,598,826 REGISTROS',
  trendsTitle: 'Explorador de Datos y Tendencias Mensuales 2026',
  trendsSubtitle:
    'Distribución del año calendario 2026 en 4 grupos Service_Sector, estacionalidad, mapa de calor horario y resumen de los 5 distritos.',
  trendsMonthlyTitle: 'Tendencias Mensuales de Quejas 2026 (Ene – Dic 2026)',
  trendsMonthlySubtitle:
    'Modelo depurado 2026 con 3,598,826 registros verificados: Roads & Traffic (45.2%), Housing & Buildings (32.8%), Public Health & Environment (13.7%) y Water & Sewer (8.4%).',
  trendsSeriesAll: 'Todos los Sectores (3.60M)',
  trendsSeriesRoads: 'Vías y Tráfico (45.2%)',
  trendsSeriesHousing: 'Vivienda y Edificios (32.8%)',
  trendsSeriesHealth: 'Salud y Ambiente (13.7%)',
  trendsSeriesWater: 'Agua y Alcantarillado (8.4%)',
  trendsSeasonAll: 'Año Completo 2026',
  trendsSeasonWinter: 'Calefacción Invierno',
  trendsSeasonSummer: 'Pico de Verano',
  trendsSeasonStorm: 'Tormentas',
  trendsSeasonalityTitle: 'Índice de Estacionalidad Mensual 2026 (100 = Media Anual)',
  trendsHeatmapTitle: 'Mapa de Calor por Día y Franja de 2 Horas',
  trendsEquityTitle: 'Índice de Equidad vs. Tiempo Promedio de Espera',
  trendsBoroughTableTitle: 'Tabla Estadística de los 5 Distritos (2026)',
  trendsBoroughTableSubtitle:
    'Totales verificados 2026 (3,598,826 registros · 93.86% cierre · 140.27 hrs prom. · 7.32 hrs mediana)',
  trendsColBorough: 'Distrito',
  trendsColTotal: 'Total 2026',
  trendsColShare: 'Cuota',
  trendsColClosure: 'Tasa Cierre',
  trendsColAvgRes: 'Res. Prom.',
  trendsColMedian: 'Mediana',
  trendsColEquity: 'Equidad',
  trendsColTopIssue: 'Factor Principal',
  trendsCitywideRow: 'Total Ciudad de NYC (2026)',

  schemaBadge: 'ESQUEMA ESTRELLA POWER BI · MODELO 2026',
  schemaTitle: 'Laboratorio de Datos y Esquema Estrella',
  schemaSubtitle:
    'Diccionario interactivo de Fact-NYC311-Rwquests (3,598,826 filas 2026), tablas de dimensión, Live_Web_Reports y ETL Power Query M + GitHub Actions.',
  schemaExportBoroughCsv: 'Exportar CSV Distritos',
  schemaExportIncidentCsv: 'Exportar CSV Incidentes',
  schemaExportSchemaJson: 'Exportar Esquema JSON',
  schemaTopologyTitle: 'Topología del Esquema Estrella (Haz clic en una tabla)',
  schemaTopologySubtitle: 'Relaciones 1:* uniendo Fact-NYC311-Rwquests con 4 dimensiones + Live_Web_Reports',
  schemaDictionaryTitle: 'Diccionario de Columnas y Reglas de Validación',
  schemaSampleRowTitle: 'Registro de Muestra Verificado (JSON)',
  schemaPipelineTitle: 'Pipeline ETL y Limpieza 2026',
  schemaPipelineSubtitle: 'Ingesta GitHub Actions + normalización Power Query M',
  schemaColName: 'Columna',
  schemaColKey: 'Clave',
  schemaColType: 'Tipo',
  schemaColNull: 'Nulo',
  schemaColRule: 'Regla de Negocio / Validación',

  accountOfficialTitle: 'Configuración de Agencia y Copiloto',
  accountOfficialSubtitle:
    'Configura el perfil oficial, sincroniza el JSON base Power BI 2026 (3,598,826 registros · 140.27 hrs · 93.86% cierre) y gestiona webhooks n8n.',
  accountCitizenTitle: 'Perfil Ciudadano y Preferencias',
  accountCitizenSubtitle:
    'Administra tu dirección vecinal, radar de proximidad 200m, avatar e insignias de la Academia 3D.',
  accountPowerBiSyncTitle: 'Sincronización JSON Base Power BI',
  accountApplyJsonBtn: 'Aplicar JSON',
  accountResetJsonBtn: 'Restablecer Base 2026',
  accountUploadJsonBtn: 'Subir JSON',
  accountDownloadTemplateBtn: 'Descargar Plantilla',
  accountWebhookTitle: 'Integración Webhook n8n del Copiloto IA',
  accountWebhookTestBtn: 'Probar Webhook',
  accountBadgesTitle: 'Insignias de la Academia 3D',
};

const RU: UiStrings = {
  ...EN,
  live: 'онлайн',
  active: 'Активно',
  close: 'Закрыть',
  done: 'Готово',
  cancel: 'Отмена',
  reset: 'Сбросить',
  hoursUnit: 'ч',
  all5Boroughs: 'Все 5 районов',
  allCategories: 'Все категории',
  confirmations: 'подтв.',
  crewsUnit: 'бригад',
  viewAttachedPhoto: 'Открыть фотодоказательство',
  closePhotoPreview: 'Закрыть просмотр фото',
  errorBoundaryTitle: 'Раздел временно недоступен',
  errorBoundaryBody:
    'Неожиданная ошибка отображения изолирована. Вы можете перезагрузить раздел без потери данных.',
  errorBoundaryReload: 'Перезагрузить раздел',
  mapsKeyBannerTitle: 'Активен резервный режим карты',
  mapsKeyBannerBody:
    'Обнаружено ограничение ключа Google Maps API. Интерактивная карта 5 районов продолжает работать.',
  mapsKeyDismiss: 'Скрыть',

  utilityPrefix: 'Городская аналитика NYC 311',
  activeRolePrefix: 'Активная роль',
  liveSync2026: 'Синхронизация 2026',
  roleLabel: 'Роль',
  switchRoleHeader: 'Переключить рабочую роль',
  roles: {
    citizen: {
      label: 'Житель / Гражданин NYC',
      shortLabel: 'Гражданин',
      summary: 'Заявки 311, 3D-академия безопасности и прозрачность района.',
    },
    official: {
      label: 'Госслужащий / Мэрия',
      shortLabel: 'Чиновник',
      summary: 'Симулятор SLA What-If, PDF-отчёты и оперативная диспетчерская.',
    },
    researcher: {
      label: 'Исследователь / Аналитик данных',
      shortLabel: 'Аналитик',
      summary: 'Схема данных 2026 (3.60M), месячные тренды, экспорт CSV и Power BI.',
    },
  },
  officialNav: {
    home: 'Главная',
    explorer: 'Исполнительный обзор',
    analytics: 'Центр аналитики',
    dispatch: 'Диспетчерская и триаж',
    account: 'Настройки ведомства и ИИ',
  },
  researcherNav: {
    home: 'Главная',
    trends: 'Обзор данных и тренды',
    schema: 'Лаборатория схемы данных',
    analytics: 'Центр Power BI',
  },
  languageMenuTitle: 'Топ-10 языков NYC',
  languageMenuHint: 'Авто RTL / LTR',
  themeMenuTitle: 'Тема и типографика',
  accentPalette: 'Цветовая палитра',
  typographyPairing: 'Шрифтовая пара',
  readingScale: 'Масштаб текста',
  darkModeLabel: 'Тёмная тема',
  lightModeLabel: 'Светлая тема',
  openInboxTooltip: 'Открыть входящие диспетчерской',
  toggleMenuAria: 'Открыть меню навигации',
  scaleSmall: 'Компакт',
  scaleDefault: 'Стандарт',
  scaleLarge: 'Крупный',

  copilotFabLabel: 'Спросить City Pulse ИИ',
  copilotTitle: 'ИИ-ассистент City Pulse',
  copilotSubtitle: 'NYC 311 · Телеметрия 2026',
  copilotWelcomeTemplate:
    'Здравствуйте! Я ИИ-ассистент City Pulse на базе данных NYC 311 за 2026 год (3,598,826 записей · закрытие {resRate}% · среднее время {avgHrs} ч). Спросите о районах, SLA или безопасности.',
  copilotSettingsOfficial: 'Настройки ведомства и ИИ',
  copilotSettingsCitizen: 'Профиль жителя и настройки',
  copilotReset: 'Сбросить диалог',
  copilotClose: 'Закрыть ассистент',
  copilotMapsGrounding: 'Привязка к Google Maps',
  copilotOn: 'ВКЛ',
  copilotOff: 'ВЫКЛ',
  copilotServiceNotice: 'Служебное уведомление',
  copilotMapsSources: 'Источники Google Maps',
  copilotThinking: 'Запрос к City Pulse ИИ...',
  copilotInputPlaceholder: 'Спросите о трендах 311, SLA или безопасности NYC...',
  copilotSendAria: 'Отправить сообщение',
  copilotErrorTag: 'Ошибка',
  copilotMapsGroundedTag: 'Gemini · Карты',
  copilotQuickChips: [
    {
      id: 'peak-sla',
      label: 'Разрыв SLA 2026 и ведомства',
      query: 'Кратко опиши разрыв SLA за 2026 год (60.5% против цели 85.0%) и ведущие ведомства.',
    },
    {
      id: 'borough-equity',
      label: 'Объём и индекс равенства районов',
      query: 'Сравни объём заявок 2026 и индекс равенства по всем 5 районам Нью-Йорка.',
    },
    {
      id: 'safety-tip',
      label: 'Как быстро сообщить об угрозе',
      query: 'Как быстрее всего сообщить о срочной городской проблеме в City Pulse?',
    },
  ],

  homeHeroRecordsTag: '3,598,826 ПОДТВЕРЖДЁННЫХ ЗАПИСЕЙ (3.60M) · NYC 311 (2026)',
  homeHeroTitle: 'Городская аналитика NYC 311 и безопасность жителей в реальном времени.',
  homeHeroSubtitle:
    'Единый портал: геолокационные заявки 311, симуляция SLA по 5 районам, аналитика Power BI и 12-уровневая 3D-академия безопасности.',
  homeKpiTotalLabel: 'Всего заявок 311',
  homeKpiTotalCaption: 'Подтверждённые записи NYC 311 за 2026 год',
  homeKpiResolutionLabel: 'Доля закрытия %',
  homeKpiResolutionCaption: 'Доля закрытых обращений от общего числа 311',
  homeKpiAvgTimeLabel: 'Среднее время решения (ч)',
  homeKpiAvgTimeCaption: 'От создания до закрытия (медиана 7.32 ч)',
  homeKpiAcademyLabel: '3D-академия безопасности',
  homeKpiAcademyLevels: '12 уровней',
  homeKpiAcademyCaption: 'Интерактивные 3D-сценарии безопасности',
  homeCitizenMedianLabel: 'Среднее время · Медиана',
  homeCitizenOpenScopeLabel: 'открытых заявок в выборке 2026',
  homeRoleEyebrow: 'Выбор рабочего портала',
  homeRoleTitle: 'Выберите вашу роль',
  homeRoleHint: 'Роль можно переключить в любой момент в верхней панели',
  homeRoleCards: {
    citizen: {
      tag: '01 · Житель',
      title: 'Житель / Гражданин NYC',
      description:
        'Подавайте заявки 311 с PDF-квитанцией, проверяйте безопасность района и проходите 12 уровней 3D-академии.',
      cta: 'Войти как житель',
      highlights: [
        'Заявки 311 и мгновенный PDF-отчёт',
        '3D-академия безопасности (12 уровней)',
        'Открытая карта прозрачности районов',
      ],
    },
    official: {
      tag: '02 · Чиновник',
      title: 'Госслужащий / Мэрия',
      description:
        'Запускайте What-If симуляции бригад и SLA, формируйте PDF-сводки по районам и управляйте 4 панелями Power BI.',
      cta: 'Войти как чиновник',
      highlights: [
        'Симулятор ресурсов и SLA (What-If)',
        'Генератор PDF-отчётов по районам',
        'Диспетчерская и 4 панели Power BI',
      ],
    },
    researcher: {
      tag: '03 · Аналитик',
      title: 'Исследователь / Аналитик данных',
      description:
        'Изучайте схему 3,598,826 записей 2026 года (3.60M), экспортируйте чистые CSV и анализируйте месячные тренды.',
      cta: 'Войти как аналитик',
      highlights: [
        'Лаборатория схемы 2026 (3,598,826)',
        'Экспорт CSV по районам и заявкам',
        'Месячные тренды 2026 и Power BI',
      ],
    },
  },
  homeAcademyEyebrow: 'ВСТРОЕННАЯ 3D-СИМУЛЯЦИЯ · АКАДЕМИЯ БЕЗОПАСНОСТИ',
  homeAcademyTitle: '12-уровневая академия безопасности в 4 районах NYC',
  homeAcademyDesc:
    'Пройдите 12 практических миссий 311 в Манхэттене, Бронксе, Бруклине и Квинсе с динамической погодой, радаром и значками безопасности.',
  homeAcademySideTitle: 'Запускается прямо в портале',
  homeAcademySideDesc:
    'Полноэкранный режим, управление с клавиатуры и касанием, динамическая погода и многоязычные подсказки.',
  homeAcademyCta: 'Открыть академию безопасности (12 уровней)',
  homeAcademyLevelsPrefix: 'Уровни',
  homeFooterCitizen:
    'City Pulse Городская аналитика · 3,598,826 записей (3.60M) · Издание 5 районов',
  homeFooterAcademy: 'Академия 12 уровней',

  explorerCitizenBadge: 'ПРОЗРАЧНОСТЬ ДЛЯ ЖИТЕЛЕЙ · БАЗА 2026',
  explorerCitizenTitle: 'Карта горячих точек и 5 районов NYC',
  explorerCitizenSubtitle:
    'Показатели городских служб за 2026 год (3,598,826 записей · 60.5% SLA · 93.86% закрытия) и активные инциденты.',
  explorerOfficialBadge: 'ОПЕРАТИВНЫЙ ШТАБ · БАЗА 2026',
  explorerOfficialTitle: 'Управление 5 районами и симулятор What-If',
  explorerOfficialSubtitle:
    'Моделируйте бригады, бюджет и профилактику относительно базы 2026 (3,598,826 записей · 60.5% SLA при цели 85.0%).',
  explorerExportPdfBtn: 'PDF-сводка по району',
  explorerFilterBorough: 'Район',
  explorerFilterCategory: 'Категория',
  explorerMapTitle: 'Интерактивная карта 5 районов',
  explorerMapSubtitle: 'Нажмите на район или маркер для просмотра телеметрии',
  explorerTelemetryTitle: 'Телеметрия района',
  explorerOpenTickets: 'Открытые заявки',
  explorerAvgWait: 'Ср. время решения',
  explorerActiveCrews: 'Активные бригады',
  explorerEquityIndex: 'Индекс равенства',
  explorerSlaCompliance: 'Соблюдение SLA',
  explorerResolutionRate: 'Доля закрытия',
  explorerSimulatorTitle: 'Симулятор ресурсов и SLA (What-If)',
  explorerSimulatorSubtitle: 'Настройте параметры для прогноза времени решения и снижения очереди.',
  explorerSimCrews: 'Выездные бригады',
  explorerSimOvertime: 'Бюджет сверхурочных ($M)',
  explorerSimPreventive: 'Профилактика (%)',
  explorerSimEquity: 'Приоритет равенства (%)',
  explorerSimReset: 'Сбросить базу',
  explorerSimProjectedRes: 'Прогноз решения',
  explorerSimProjectedEquity: 'Прогноз равенства',
  explorerSimBacklogDays: 'Срок разбора очереди',
  explorerSimAnnualSavings: 'Годовая экономия',
  explorerEquityTableTitle: 'Матрица равенства и эффективности по районам',
  explorerEquityTableSubtitle: 'Синхронизированная база 2026 по всем 5 районам',
  explorerColBorough: 'Район',
  explorerColTotal: 'Всего заявок',
  explorerColOpen: 'Открытая очередь',
  explorerColResolution: 'Закрытие',
  explorerColAvgWait: 'Ср. время',
  explorerColEquity: 'Равенство',
  explorerColCrews: 'Бригады',
  explorerCitizenCardTitle: 'Публичная прозрачность и участие',
  explorerCitizenCardBody:
    'Каждое обращение жителя сразу обновляет панель района и очередь диспетчера. Переключитесь на роль чиновника для симулятора.',
  explorerSwitchToOfficial: 'Перейти в режим чиновника',
  explorerPlayAcademy: '3D-академия',
  explorerSubmitTicket: 'Сообщить о проблеме',

  analyticsCitizenTitle: 'Аналитический центр для жителей',
  analyticsCitizenSubtitle:
    'Прозрачность районов на базе Microsoft Power BI и данных NYC 311 за 2026 год (3,598,826 записей).',
  analyticsOfficialTitle: 'Исполнительный центр аналитики',
  analyticsOfficialSubtitle:
    '4 панели Power BI по 3,598,826 записям (3.60M), соблюдению SLA 60.5% при цели 85.0% и среднему времени 140.27 ч.',
  analyticsResearcherTitle: 'Центр аналитики Power BI (Корпус 2026)',
  analyticsResearcherSubtitle:
    'Эталон 3.60M (3,598,826) записей 2026 — среднее 140.27 ч против медианы 7.32 ч, SLA 60.5% (цель 85.0%) и закрытие 93.86%.',
  analyticsPocLabel: 'Масштабируемый GovTech прототип',
  analyticsPocNoteBtn: 'Архитектурная заметка',
  analyticsPocFullBrief: 'Полная сводка',
  analyticsPocCollapse: 'Свернуть заметку',
  analyticsPocResearcherTag: '3.60M (3,598,826) NYC 311 (2026) → Единый муниципальный портал жалоб',
  analyticsPocStandardTag: '3.60M (3,598,826) NYC 311 (2026) → Единый муниципальный портал жалоб',
  analyticsPocResearcherHeadline:
    'Конвейер 3.60M (3,598,826) записей 2026 года готов к масштабируемому муниципальному внедрению',
  analyticsPocStandardHeadline:
    'Конвейер NYC 311 на 3.60M (3,598,826) записей готов к муниципальному внедрению',
  analyticsPocCard1ResearcherTitle: '3.60M (3,598,826) проверенных записей 2026',
  analyticsPocCard1StandardTitle: 'Эталон 3.60M (3,598,826) записей 2026',
  analyticsPocCard2Title: 'Готовность к единому порталу жалоб',
  analyticsPocCard2Body:
    'Модульная многоязычная архитектура (RTL + LTR) для прямой интеграции с муниципальными системами обращений.',
  analyticsPocCard3Title: 'Оптимизация бюджета и цель 85% SLA',
  analyticsPocCard3Body:
    'Дедупликация в радиусе 200 м сокращает повторные выезды и экономит 18%–24% бюджета на пути к 85.0% SLA.',
  analyticsPbiWorkspaceBtn: 'Панель Power BI',
  analyticsBuiltInBtn: 'Встроенный вид',
  analyticsShowPbiBtn: 'Показать панели Power BI',
  analyticsConfigureEmbedBtn: 'Настроить ссылку',
  analyticsConnectPbiLabel: 'Подключить URL Publish-to-Web Power BI',
  analyticsSaveEmbedBtn: 'Сохранить и встроить',
  analyticsCitizenLineTitle: 'Сводка по районам для жителей',
  analyticsCitizenLineDesc:
    'Прозрачность районов · SLA 60.5% · закрытие 93.86% · очередь 6.1% · среднее 140.27 ч / медиана 7.32 ч.',
  analyticsKpiTotal: 'Всего заявок 311',
  analyticsKpiResolution: 'Доля закрытия %',
  analyticsKpiAvgRes: 'Ср. время решения (ч)',
  analyticsKpiEquity: 'Индекс равенства района',
  analyticsKpiPeakWindow: 'Пиковое окно обращений',
  analyticsKpiTopSector: 'Ведущий сектор (2026)',
  analyticsKpiTopCategory: 'Топ категория жалоб',
  analyticsKpiQuietestPrefix: 'Самое тихое',
  analyticsTabs: {
    executive: 'Исполнительный обзор',
    agency: 'Ведомства и SLA',
    temporal: 'Временные тренды',
    citizen: 'Прозрачность и равенство',
  },
  pbiCitizenHeader: 'Панели прозрачности для жителей',
  pbiOfficialHeader: 'Исполнительная аналитика City Pulse (4 панели)',
  pbiOfficialBanner: 'Режим чиновника: открыты все 4 панели Power BI.',
  pbiFullScreen: 'На весь экран',
  pbiExitFullScreen: 'Выйти из полноэкранного',
  pbiOverviewLabel: 'Обзор (3.60M записей)',
  pbiAgencyLabel: 'Эффективность ведомств и SLA',
  pbiTemporalLabel: 'Временные тренды',
  pbiAgencyDesc:
    'Панель руководителя: рейтинг ведомств, цель SLA 85.0% против факта 60.5% и просроченные заявки.',
  pbiTemporalDesc:
    'Панель руководителя: помесячная динамика 2026 года, дни недели и распределение по 5 районам.',
  pbiLoadingPrefix: 'Загрузка',
  pbiConnecting: 'Подключение к отчёту Microsoft Power BI',
  pbiSourcePrefix: 'Источник: Microsoft Power BI',
  pbiFallbackHelp:
    'Если браузер требует вход в Microsoft или блокирует фрейм, откройте отчёт напрямую в Power BI или переключитесь на встроенную сводку.',
  pbiSyncedSummaryBtn: 'Встроенная сводка',

  dispatchTitle: 'Оперативная диспетчерская и триаж',
  dispatchSubtitle:
    'Приоритизация заявок 311, слияние дубликатов (200м), маршрутизация и контроль SLA по базе 2026 (3,598,826 записей · 93.86% закрытия · 140.27 ч).',
  dispatchSearchPlaceholder: 'Поиск по ID, адресу, ведомству или тексту...',
  dispatchAllStatuses: 'Все статусы',
  dispatchAllSeverities: 'Все уровни критичности',
  dispatchAllSla: 'Все статусы SLA',
  dispatchExportSummary: 'Сводка диспетчерской PDF',
  dispatchDuplicateEngine: 'Модуль дедупликации (200м)',
  dispatchMergeBtn: 'Объединить дубликат',
  dispatchMarkDispatched: 'Направить бригаду',
  dispatchMarkInProgress: 'В работе',
  dispatchMarkResolved: 'Решено',
  dispatchViewOnMap: 'На карте',
  dispatchDownloadPdf: 'PDF заявки',
  dispatchUnmaskContact: 'Показать контакт заявителя',
  dispatchAuditLog: 'Журнал аудита доступа к ПДн',

  trendsBadge: 'СТАТИСТИЧЕСКИЙ КОРПУС NYC 311 2026 · 3,598,826 ЗАПИСЕЙ',
  trendsTitle: 'Обзор данных и месячные тренды 2026',
  trendsSubtitle:
    'Эмпирическое распределение за 2026 год по 4 группам Service_Sector, сезонность, тепловая карта часов и статистика 5 районов.',
  trendsMonthlyTitle: 'Месячные тренды обращений за 2026 год (Янв – Дек 2026)',
  trendsMonthlySubtitle:
    'Очищенная модель за 2026 год (3,598,826 записей): Roads & Traffic (45.2%), Housing & Buildings (32.8%), Public Health & Environment (13.7%), Water & Sewer (8.4%).',
  trendsSeriesAll: 'Все секторы (3.60M)',
  trendsSeriesRoads: 'Дороги и трафик (45.2%)',
  trendsSeriesHousing: 'Жильё и здания (32.8%)',
  trendsSeriesHealth: 'Здоровье и среда (13.7%)',
  trendsSeriesWater: 'Вода и канализация (8.4%)',
  trendsSeasonAll: 'Весь 2026 год',
  trendsSeasonWinter: 'Зимнее отопление',
  trendsSeasonSummer: 'Летний пик',
  trendsSeasonStorm: 'Штормы',
  trendsSeasonalityTitle: 'Индекс месячной сезонности 2026 (100 = среднее)',
  trendsHeatmapTitle: 'Тепловая карта активности (День недели × 2 часа)',
  trendsEquityTitle: 'Корреляция индекса равенства и времени ожидания',
  trendsBoroughTableTitle: 'Сводная статистика по 5 районам (2026)',
  trendsBoroughTableSubtitle:
    'Точные итоги 2026 (3,598,826 записей · 93.86% закрытия · 140.27 ч ср. · 7.32 ч медиана)',
  trendsColBorough: 'Район',
  trendsColTotal: 'Всего 2026',
  trendsColShare: 'Доля',
  trendsColClosure: 'Закрытие',
  trendsColAvgRes: 'Ср. время',
  trendsColMedian: 'Медиана',
  trendsColEquity: 'Равенство',
  trendsColTopIssue: 'Главный фактор',
  trendsCitywideRow: 'Итого по Нью-Йорку (2026)',

  schemaBadge: 'ЗВЕЗДНАЯ СХЕМА POWER BI · МОДЕЛЬ 2026',
  schemaTitle: 'Лаборатория данных и звездной схемы',
  schemaSubtitle:
    'Интерактивный словарь Fact-NYC311-Rwquests (3,598,826 строк 2026), таблиц измерений, Live_Web_Reports и ETL-конвейера.',
  schemaExportBoroughCsv: 'Экспорт CSV районов',
  schemaExportIncidentCsv: 'Экспорт CSV заявок',
  schemaExportSchemaJson: 'Экспорт схемы JSON',
  schemaTopologyTitle: 'Топология звездной схемы (нажмите на таблицу)',
  schemaTopologySubtitle: 'Связи 1:* между Fact-NYC311-Rwquests, 4 измерениями и Live_Web_Reports',
  schemaDictionaryTitle: 'Словарь столбцов и правила валидации',
  schemaSampleRowTitle: 'Пример проверенной записи (JSON)',
  schemaPipelineTitle: 'Автоматизированный ETL-конвейер 2026',
  schemaPipelineSubtitle: 'Загрузка GitHub Actions + очистка Power Query M',
  schemaColName: 'Столбец',
  schemaColKey: 'Ключ',
  schemaColType: 'Тип',
  schemaColNull: 'Null',
  schemaColRule: 'Бизнес-правило / валидация',

  accountOfficialTitle: 'Настройки ведомства и ИИ-ассистента',
  accountOfficialSubtitle:
    'Профиль руководителя, синхронизация JSON базы Power BI 2026 (3,598,826 записей · 140.27 ч · 93.86% закрытия) и webhook n8n.',
  accountCitizenTitle: 'Профиль жителя и настройки',
  accountCitizenSubtitle:
    'Домашний адрес, радар безопасности 200м, аватар и значки 3D-академии.',
  accountPowerBiSyncTitle: 'Синхронизация JSON Power BI',
  accountApplyJsonBtn: 'Применить JSON',
  accountResetJsonBtn: 'Сбросить базу 2026',
  accountUploadJsonBtn: 'Загрузить JSON',
  accountDownloadTemplateBtn: 'Скачать шаблон',
  accountWebhookTitle: 'Интеграция n8n Webhook для ИИ-ассистента',
  accountWebhookTestBtn: 'Проверить Webhook',
  accountBadgesTitle: 'Значки 3D-академии безопасности',
};

const ZH: UiStrings = {
  ...EN,
  live: '实时',
  active: '当前',
  close: '关闭',
  done: '完成',
  cancel: '取消',
  reset: '重置',
  hoursUnit: '小时',
  all5Boroughs: '全部 5 大行政区',
  allCategories: '全部分类',
  confirmations: '次确认',
  crewsUnit: '支队',
  viewAttachedPhoto: '查看现场照片',
  closePhotoPreview: '关闭预览',
  errorBoundaryTitle: '该模块暂时不可用',
  errorBoundaryBody: '已隔离意外渲染错误，您可重新加载此区域而不丢失会话。',
  errorBoundaryReload: '重新加载',
  mapsKeyBannerTitle: '已启用备用矢量地图',
  mapsKeyBannerBody: '检测到 Google Maps API 配额受限，五大区交互地图仍可正常使用。',
  mapsKeyDismiss: '关闭',

  utilityPrefix: 'NYC 311 城市智能',
  activeRolePrefix: '当前角色',
  liveSync2026: '2026 实时同步',
  roleLabel: '角色',
  switchRoleHeader: '切换工作区角色',
  roles: {
    citizen: { label: '纽约市民 / 居民', shortLabel: '市民', summary: '提交 311 隐患、体验 3D 安全学院与社区透明度。' },
    official: { label: '政府官员 / 市长办公室', shortLabel: '政府官员', summary: 'What-If 资源与 SLA 模拟、行政 PDF 简报与实时调度。' },
    researcher: { label: '数据研究员 / 分析师', shortLabel: '研究员', summary: '2026 (3.60M) 星型架构、月度趋势、CSV 导出与 Power BI。' },
  },
  officialNav: { home: '首页', explorer: '行政总览', analytics: '分析汇总中心', dispatch: '实时调度与分诊', account: '机构与 AI 设置' },
  researcherNav: { home: '首页', trends: '数据探索与趋势', schema: '数据集与星型架构', analytics: 'Power BI 分析中心' },
  languageMenuTitle: '纽约前 10 大语言',
  languageMenuHint: '自动切换 RTL / LTR',
  themeMenuTitle: '主题与字体',
  accentPalette: '主题强调色',
  typographyPairing: '字体组合',
  readingScale: '阅读字号',
  darkModeLabel: '深色模式',
  lightModeLabel: '浅色模式',
  openInboxTooltip: '打开机构实时调度收件箱',
  toggleMenuAria: '切换导航菜单',
  scaleSmall: '紧凑',
  scaleDefault: '标准',
  scaleLarge: '大号',

  copilotFabLabel: '咨询 City Pulse AI',
  copilotTitle: 'City Pulse AI 助手',
  copilotSubtitle: 'NYC 311 · 2026 实时遥测',
  copilotWelcomeTemplate:
    '您好！我是 City Pulse AI 助手，已连接 2026 年 NYC 311 核验数据（3,598,826 条记录 · 结案率 {resRate}% · 平均 {avgHrs} 小时）。欢迎咨询各区热点、SLA 或安全指南。',
  copilotSettingsOfficial: '机构与 AI 助手设置',
  copilotSettingsCitizen: '市民资料与偏好',
  copilotReset: '重置对话',
  copilotClose: '关闭助手',
  copilotMapsGrounding: 'Google 地图实时数据关联',
  copilotOn: '开启',
  copilotOff: '关闭',
  copilotServiceNotice: '服务提示',
  copilotMapsSources: 'Google 地图来源',
  copilotThinking: '正在咨询 City Pulse AI...',
  copilotInputPlaceholder: '询问 311 趋势、机构 SLA 或纽约安全...',
  copilotSendAria: '发送消息',
  copilotErrorTag: '错误',
  copilotMapsGroundedTag: 'Gemini · 地图关联',
  copilotQuickChips: [
    { id: 'peak-sla', label: '2026 SLA 差距与机构', query: '总结 2026 年 NYC 311 SLA 达标差距（60.5% vs 目标 85.0%）及主要响应机构。' },
    { id: 'borough-equity', label: '五大区工单与公平指数', query: '对比布鲁克林、皇后区、布朗克斯、曼哈顿和史泰登岛的 2026 工单量与公平指数。' },
    { id: 'safety-tip', label: '如何快速上报隐患', query: '如何通过 City Pulse 最快上报紧急街道或住房隐患？' },
  ],

  homeHeroRecordsTag: '3,598,826 条核验记录 (3.60M) · NYC 311 (2026)',
  homeHeroTitle: '纽约 311 实时城市智能与市民安全门户。',
  homeHeroSubtitle: '集地理定位 311 报修、五大区 SLA 模拟、Power BI 智能看板与 12 关 3D 安全学院于一体。',
  homeKpiTotalLabel: '311 工单总数',
  homeKpiTotalCaption: '2026 年度已核验 NYC 311 记录',
  homeKpiResolutionLabel: '结案率 %',
  homeKpiResolutionCaption: '已关闭工单占 311 总量的比例',
  homeKpiAvgTimeLabel: '平均解决耗时 (小时)',
  homeKpiAvgTimeCaption: '创建至结案平均耗时（中位数 7.32 小时）',
  homeKpiAcademyLabel: '3D 安全学院',
  homeKpiAcademyLevels: '12 关卡',
  homeKpiAcademyCaption: '交互式 3D 城市隐患演练',
  homeCitizenMedianLabel: '平均结案 · 中位数',
  homeCitizenOpenScopeLabel: '条 2026 未结工单',
  homeRoleEyebrow: '按角色进入门户',
  homeRoleTitle: '选择您的工作角色',
  homeRoleHint: '可随时在顶部导航栏切换角色',
  homeRoleCards: {
    citizen: { tag: '01 · 市民', title: '纽约市民 / 居民', description: '提交带定位的 311 隐患并获取 PDF 回执，查看社区透明度并畅玩 12 关 3D 安全学院。', cta: '以市民身份进入', highlights: ['311 上报与即时 PDF 回执', '12 关原生 3D 安全学院', '社区公开透明度地图'] },
    official: { tag: '02 · 政府官员', title: '政府官员 / 市长办公室', description: '运行 What-If 人员与 SLA 预算模拟，生成行政区 PDF 简报并管理 4 个 Power BI 看板。', cta: '以官员身份进入', highlights: ['What-If 资源与 SLA 模拟器', '行政区 PDF 简报生成器', '实时调度与 4 页 Power BI 中心'] },
    researcher: { tag: '03 · 研究员', title: '数据研究员 / 分析师', description: '检查 2026 年 3,598,826 条记录（3.60M）的星型架构，导出清洁 CSV 并分析月度趋势。', cta: '以研究员身份进入', highlights: ['2026 星型架构实验室 (3,598,826)', '一键导出行政区与工单 CSV', '2026 月度趋势与 Power BI 洞察'] },
  },
  homeAcademyEyebrow: '原生 3D 模拟 · 市民安全学院',
  homeAcademyTitle: '横跨纽约 4 大行政区的 12 关安全学院',
  homeAcademyDesc: '走进曼哈顿、布朗克斯、布鲁克林与皇后区街头，在动态天气与战术雷达下完成 12 项 311 实战任务。',
  homeAcademySideTitle: '内置于市民门户直接游玩',
  homeAcademySideDesc: '支持全屏模式、键盘与触控操作、动态天气与多语言提示。',
  homeAcademyCta: '启动 12 关安全学院',
  homeAcademyLevelsPrefix: '关卡',
  homeFooterCitizen: 'City Pulse 市政智能 · 3,598,826 条核验记录 (3.60M) · 五大区版',
  homeFooterAcademy: '12 关安全学院',

  explorerCitizenBadge: '市民透明度 · 2026 基准',
  explorerCitizenTitle: '纽约五大区热点与社区探索器',
  explorerCitizenSubtitle: '查看 2026 年实时服务表现（3,598,826 条记录 · 60.5% SLA · 93.86% 结案率）与五大区活跃隐患。',
  explorerOfficialBadge: '行政指挥中心 · 2026 基准',
  explorerOfficialTitle: '五大区行政运营与 What-If 模拟器',
  explorerOfficialSubtitle: '基于 2026 基准（3,598,826 条 · 60.5% SLA 对比 85.0% 目标）模拟人员与预防维护配比。',
  explorerExportPdfBtn: '行政区 PDF 简报',
  explorerFilterBorough: '行政区',
  explorerFilterCategory: '类别',
  explorerMapTitle: '五大区交互式热点地图',
  explorerMapSubtitle: '点击行政区或隐患标记查看实时遥测',
  explorerTelemetryTitle: '行政区遥测数据',
  explorerOpenTickets: '未结工单',
  explorerAvgWait: '平均耗时',
  explorerActiveCrews: '活跃外勤队',
  explorerEquityIndex: '公平指数',
  explorerSlaCompliance: 'SLA 达标率',
  explorerResolutionRate: '结案率',
  explorerSimulatorTitle: 'What-If 人员与 SLA 资源模拟器',
  explorerSimulatorSubtitle: '调节全市参数，预测结案耗时、公平增益与积压清理速度。',
  explorerSimCrews: '分配外勤队',
  explorerSimOvertime: '加班预算 ($M)',
  explorerSimPreventive: '预防性巡检占比 (%)',
  explorerSimEquity: '公平优先权重 (%)',
  explorerSimReset: '重置基准',
  explorerSimProjectedRes: '预计平均耗时',
  explorerSimProjectedEquity: '预计公平指数',
  explorerSimBacklogDays: '预计积压清理',
  explorerSimAnnualSavings: '预计年度节支',
  explorerEquityTableTitle: '五大区公平与绩效矩阵',
  explorerEquityTableSubtitle: '全市同步 2026 基准数据',
  explorerColBorough: '行政区',
  explorerColTotal: '311 总工单',
  explorerColOpen: '未结积压',
  explorerColResolution: '结案率',
  explorerColAvgWait: '平均耗时',
  explorerColEquity: '公平指数',
  explorerColCrews: '活跃队伍',
  explorerCitizenCardTitle: '公共透明与市民参与',
  explorerCitizenCardBody: '每条市民报修均实时更新社区看板与调度队列。切换至政府官员模式可运行 What-If 模拟。',
  explorerSwitchToOfficial: '切换至官员视图',
  explorerPlayAcademy: '3D 安全学院',
  explorerSubmitTicket: '上报隐患',

  analyticsCitizenTitle: '市民分析中心',
  analyticsCitizenSubtitle: '基于 Microsoft Power BI 与 2026 年 NYC 311 核验数据（3,598,826 条记录）。',
  analyticsOfficialTitle: '行政分析汇总中心',
  analyticsOfficialSubtitle: '4 页 Power BI 行政看板：3,598,826 条记录 (3.60M)、60.5% SLA（目标 85.0%）与平均 140.27 小时。',
  analyticsResearcherTitle: 'Power BI 分析中心（2026 语料库）',
  analyticsResearcherSubtitle: '3.60M (3,598,826) 条 2026 核验记录 — 平均 140.27 小时 vs 中位数 7.32 小时，SLA 60.5%（目标 85.0%），结案率 93.86%。',
  analyticsPocLabel: '可扩展政务科技概念验证',
  analyticsPocNoteBtn: '架构说明',
  analyticsPocFullBrief: '完整行政简报',
  analyticsPocCollapse: '收起架构说明',
  analyticsPocResearcherTag: '3.60M (3,598,826) NYC 311 (2026) → 统一市政投诉平台',
  analyticsPocStandardTag: '3.60M (3,598,826) NYC 311 (2026) → 统一市政投诉平台',
  analyticsPocResearcherHeadline: '面向市政规模化部署的 3.60M (3,598,826) 条 2026 核验数据管道',
  analyticsPocStandardHeadline: '面向市政部署的 3.60M (3,598,826) 条 NYC 311 数据管道',
  analyticsPocCard1ResearcherTitle: '3.60M (3,598,826) 条 2026 核验记录',
  analyticsPocCard1StandardTitle: '2026 基准 3.60M (3,598,826) 条记录',
  analyticsPocCard2Title: '支持统一市政投诉门户集成',
  analyticsPocCard2Body: '解耦数据架构与原生多语言（RTL + LTR），可直接对接国家级与市政投诉系统。',
  analyticsPocCard3Title: '预算优化与 85% SLA 目标',
  analyticsPocCard3Body: '200米空间去重减少重复派车，优化 18%–24% 预算并加速达成 85.0% SLA。',
  analyticsPbiWorkspaceBtn: 'Power BI 工作区',
  analyticsBuiltInBtn: '内置视图',
  analyticsShowPbiBtn: '显示 Power BI 看板',
  analyticsConfigureEmbedBtn: '配置嵌入链接',
  analyticsConnectPbiLabel: '连接 Power BI Publish-to-Web 链接',
  analyticsSaveEmbedBtn: '保存并嵌入',
  analyticsCitizenLineTitle: '市民社区实时摘要',
  analyticsCitizenLineDesc: '社区透明度 · SLA 60.5% · 结案率 93.86% · 积压 6.1% · 平均 140.27 小时 / 中位数 7.32 小时。',
  analyticsKpiTotal: '311 工单总数',
  analyticsKpiResolution: '结案率 %',
  analyticsKpiAvgRes: '平均解决耗时 (小时)',
  analyticsKpiEquity: '社区公平指数',
  analyticsKpiPeakWindow: '每日高峰时段',
  analyticsKpiTopSector: '最大服务板块 (2026)',
  analyticsKpiTopCategory: '高频投诉类别',
  analyticsKpiQuietestPrefix: '最平稳时段',
  analyticsTabs: { executive: '行政总览', agency: '机构与 SLA', temporal: '时间趋势分析', citizen: '市民透明与公平' },
  pbiCitizenHeader: '市民透明看板 (City Pulse)',
  pbiOfficialHeader: 'City Pulse 行政分析看板（4 页）',
  pbiOfficialBanner: '官员工作区：已解锁全部 4 页 Power BI 看板。',
  pbiFullScreen: '全屏',
  pbiExitFullScreen: '退出全屏',
  pbiOverviewLabel: '总览 (3.60M 记录)',
  pbiAgencyLabel: '机构与 SLA 绩效',
  pbiTemporalLabel: '时间与趋势分析',
  pbiAgencyDesc: '行政视图：机构处理排行、85.0% SLA 目标对比 60.5% 实际及逾期工单。',
  pbiTemporalDesc: '行政视图：2026 月度趋势、星期分布与五大区明细。',
  pbiLoadingPrefix: '正在加载',
  pbiConnecting: '正在连接 Microsoft Power BI 交互式报表',
  pbiSourcePrefix: '来源：Microsoft Power BI',
  pbiFallbackHelp: '若浏览器受限或要求登录 Microsoft，请直接打开 Power BI 报表或切换至内置同步摘要。',
  pbiSyncedSummaryBtn: '内置同步摘要',

  dispatchTitle: '实时调度与现场分诊',
  dispatchSubtitle: '对 311 工单排序、合并 200 米重复报修、指派机构并追踪 SLA（2026 基准：3,598,826 条 · 93.86% 结案 · 140.27 小时）。',
  dispatchSearchPlaceholder: '搜索工单编号、地址、机构或关键词...',
  dispatchAllStatuses: '全部状态',
  dispatchAllSeverities: '全部严重度',
  dispatchAllSla: '全部 SLA 状态',
  dispatchExportSummary: '导出调度 PDF',
  dispatchDuplicateEngine: '200米空间去重引擎',
  dispatchMergeBtn: '合并重复项',
  dispatchMarkDispatched: '派发队伍',
  dispatchMarkInProgress: '处理中',
  dispatchMarkResolved: '标记已解决',
  dispatchViewOnMap: '地图定位',
  dispatchDownloadPdf: '工单 PDF',
  dispatchUnmaskContact: '查看上报人联系',
  dispatchAuditLog: '隐私访问审计日志',

  trendsBadge: '2026 NYC 311 统计语料 · 3,598,826 条记录',
  trendsTitle: '数据探索与 2026 月度趋势',
  trendsSubtitle: '2026 年度 4 大 Service_Sector 分布、季节性波动、高峰热力图与五大区统计。',
  trendsMonthlyTitle: '2026 月度投诉趋势（2026 年 1 月 – 12 月）',
  trendsMonthlySubtitle: '仅限 2026 年清洗模型（3,598,826 条）：Roads & Traffic (45.2%)、Housing & Buildings (32.8%)、Public Health & Environment (13.7%)、Water & Sewer (8.4%)。',
  trendsSeriesAll: '全部板块 (3.60M)',
  trendsSeriesRoads: '道路与交通 (45.2%)',
  trendsSeriesHousing: '住房与建筑 (32.8%)',
  trendsSeriesHealth: '公共卫生与环境 (13.7%)',
  trendsSeriesWater: '供水与排污 (8.4%)',
  trendsSeasonAll: '2026 全年',
  trendsSeasonWinter: '冬季供暖',
  trendsSeasonSummer: '夏季高峰',
  trendsSeasonStorm: '风暴汛情',
  trendsSeasonalityTitle: '2026 月度季节性指数（100 = 年均）',
  trendsHeatmapTitle: '星期 × 2小时 上报强度热力图',
  trendsEquityTitle: '区域公平指数与平均等待时长相关性',
  trendsBoroughTableTitle: '五大区 2026 统计汇总表',
  trendsBoroughTableSubtitle: '2026 核验总量（3,598,826 条 · 93.86% 结案 · 平均 140.27 小时 · 中位数 7.32 小时）',
  trendsColBorough: '行政区',
  trendsColTotal: '2026 总量',
  trendsColShare: '占比',
  trendsColClosure: '结案率',
  trendsColAvgRes: '平均耗时',
  trendsColMedian: '中位数',
  trendsColEquity: '公平指数',
  trendsColTopIssue: '主要诱因',
  trendsCitywideRow: '纽约市总计 (2026)',

  schemaBadge: 'POWER BI 星型架构 · 2026 模型规范',
  schemaTitle: '数据集与星型架构实验室',
  schemaSubtitle: 'Fact-NYC311-Rwquests（3,598,826 条 2026 记录）、维度表、Live_Web_Reports 与 Power Query M + GitHub Actions ETL 交互字典。',
  schemaExportBoroughCsv: '导出行政区 CSV',
  schemaExportIncidentCsv: '导出工单 CSV',
  schemaExportSchemaJson: '导出架构 JSON',
  schemaTopologyTitle: '星型架构拓扑（点击任意表查看详情）',
  schemaTopologySubtitle: '1:* 关系连接 Fact-NYC311-Rwquests 与 4 张维度表及 Live_Web_Reports',
  schemaDictionaryTitle: '字段字典与校验规则',
  schemaSampleRowTitle: '核验样本记录 (JSON)',
  schemaPipelineTitle: '2026 自动化 ETL 与清洗管道',
  schemaPipelineSubtitle: 'GitHub Actions 数据拉取 + Power Query M 清洗规则',
  schemaColName: '字段',
  schemaColKey: '键',
  schemaColType: '类型',
  schemaColNull: '可空',
  schemaColRule: '业务 / 校验规则',

  accountOfficialTitle: '机构与 AI 助手设置',
  accountOfficialSubtitle: '配置官员资料、同步 Power BI 2026 基准 JSON（3,598,826 条 · 140.27 小时 · 93.86% 结案）并管理 n8n Webhook。',
  accountCitizenTitle: '市民资料与偏好',
  accountCitizenSubtitle: '管理社区地址、200米安全雷达、头像与 3D 安全学院徽章。',
  accountPowerBiSyncTitle: 'Power BI 基准 JSON 同步',
  accountApplyJsonBtn: '应用 JSON',
  accountResetJsonBtn: '重置 2026 基准',
  accountUploadJsonBtn: '上传 JSON',
  accountDownloadTemplateBtn: '下载模板',
  accountWebhookTitle: 'AI 助手 n8n Webhook 集成',
  accountWebhookTestBtn: '测试连接',
  accountBadgesTitle: '3D 安全学院徽章',
};

const FR: UiStrings = {
  ...EN,
  live: 'en direct',
  active: 'Actif',
  close: 'Fermer',
  done: 'Terminé',
  cancel: 'Annuler',
  reset: 'Réinitialiser',
  hoursUnit: 'h',
  all5Boroughs: 'Les 5 Arrondissements',
  allCategories: 'Toutes les Catégories',
  confirmations: 'confirmations',
  crewsUnit: 'équipes',
  viewAttachedPhoto: 'Voir la photo jointe',
  closePhotoPreview: 'Fermer l’aperçu',
  errorBoundaryTitle: 'Section Temporairement Indisponible',
  errorBoundaryBody: 'Une erreur inattendue a été isolée afin de préserver City Pulse. Rechargez cette section sans perdre votre session.',
  errorBoundaryReload: 'Recharger la Section',
  mapsKeyBannerTitle: 'Carte Vectorielle de Secours Active',
  mapsKeyBannerBody: 'Restriction détectée sur la clé Google Maps API. La carte interactive des 5 arrondissements reste pleinement opérationnelle.',
  mapsKeyDismiss: 'Masquer',

  utilityPrefix: 'Intelligence Urbaine NYC 311',
  activeRolePrefix: 'Rôle Actif',
  liveSync2026: 'Synchro 2026',
  roleLabel: 'Rôle',
  switchRoleHeader: 'Changer de Rôle',
  roles: {
    citizen: { label: 'Citoyen / Résident NYC', shortLabel: 'Citoyen', summary: 'Signalez un incident 311, jouez à l’Académie 3D et suivez votre quartier.' },
    official: { label: 'Officiel / Mairie', shortLabel: 'Officiel', summary: 'Simulateur SLA What-If, Rapports PDF et Dispatch en direct.' },
    researcher: { label: 'Chercheur / Analyste Données', shortLabel: 'Chercheur', summary: 'Schéma 2026 (3.60M), tendances mensuelles, exports CSV et Power BI.' },
  },
  officialNav: { home: 'Accueil', explorer: 'Vue Exécutive', analytics: 'Centre Analytique', dispatch: 'Dispatch & Tri en Direct', account: 'Agence & Copilote IA' },
  researcherNav: { home: 'Accueil', trends: 'Explorateur & Tendances', schema: 'Labo Schéma Étoile', analytics: 'Centre Power BI' },
  languageMenuTitle: 'Top 10 Langues de NYC',
  languageMenuHint: 'Disposition auto RTL / LTR',
  themeMenuTitle: 'Thème & Typographie',
  accentPalette: 'Palette Civique',
  typographyPairing: 'Typographie',
  readingScale: 'Taille du Texte',
  darkModeLabel: 'Mode Sombre',
  lightModeLabel: 'Mode Clair',
  openInboxTooltip: 'Ouvrir la Boîte de Dispatch',
  toggleMenuAria: 'Ouvrir le menu',
  scaleSmall: 'Compact',
  scaleDefault: 'Standard',
  scaleLarge: 'Grand',

  copilotFabLabel: 'Demander à City Pulse IA',
  copilotTitle: 'Copilote City Pulse IA',
  copilotSubtitle: 'NYC 311 · Télémétrie 2026',
  copilotWelcomeTemplate:
    'Bonjour ! Je suis le Copilote City Pulse IA connecté aux données NYC 311 2026 (3,598,826 dossiers · {resRate}% résolus · {avgHrs} h en moyenne). Posez vos questions sur les arrondissements, SLA ou sécurité.',
  copilotSettingsOfficial: 'Paramètres Agence & Copilote',
  copilotSettingsCitizen: 'Profil Citoyen & Préférences',
  copilotReset: 'Réinitialiser',
  copilotClose: 'Fermer le copilote',
  copilotMapsGrounding: 'Ancrage Google Maps en Direct',
  copilotOn: 'ACTIF',
  copilotOff: 'INACTIF',
  copilotServiceNotice: 'Avis de Service',
  copilotMapsSources: 'Sources Google Maps',
  copilotThinking: 'Consultation de City Pulse IA...',
  copilotInputPlaceholder: 'Posez une question sur 311, les SLA ou la sécurité...',
  copilotSendAria: 'Envoyer',
  copilotErrorTag: 'Erreur',
  copilotMapsGroundedTag: 'Gemini · Google Maps',
  copilotQuickChips: [
    { id: 'peak-sla', label: 'Écart SLA 2026 & Agences', query: 'Résume l’écart SLA 2026 (60.5% vs objectif 85.0%) et les principales agences.' },
    { id: 'borough-equity', label: 'Volume & Équité des 5 Arrondissements', query: 'Compare le volume 2026 et l’indice d’équité des 5 arrondissements de NYC.' },
    { id: 'safety-tip', label: 'Signaler un danger rapidement', query: 'Quelle est la méthode la plus rapide pour signaler un danger urgent sur City Pulse ?' },
  ],

  homeHeroRecordsTag: '3,598,826 DOSSIERS VÉRIFIÉS (3.60M) · NYC 311 (2026)',
  homeHeroTitle: 'Intelligence Urbaine NYC 311 en Temps Réel & Sécurité Citoyenne.',
  homeHeroSubtitle: 'Portail unifié combinant signalements 311 géolocalisés, simulation SLA, Power BI et Académie de Sécurité 3D en 12 niveaux.',
  homeKpiTotalLabel: 'Total Tickets 311',
  homeKpiTotalCaption: 'Dossiers NYC 311 vérifiés (2026)',
  homeKpiResolutionLabel: 'Taux de Résolution %',
  homeKpiResolutionCaption: 'Part des tickets clôturés sur le total 311',
  homeKpiAvgTimeLabel: 'Temps Moyen de Résolution (h)',
  homeKpiAvgTimeCaption: 'Délai moyen de clôture (Médiane 7.32 h)',
  homeKpiAcademyLabel: 'Académie Sécurité 3D',
  homeKpiAcademyLevels: '12 Niveaux',
  homeKpiAcademyCaption: 'Exercices civiques 3D interactifs',
  homeCitizenMedianLabel: 'Temps moyen · Médiane',
  homeCitizenOpenScopeLabel: 'tickets ouverts en 2026',
  homeRoleEyebrow: 'Accès par Rôle',
  homeRoleTitle: 'Choisissez Votre Rôle',
  homeRoleHint: 'Changez de rôle à tout moment dans la barre supérieure',
  homeRoleCards: {
    citizen: { tag: '01 · Citoyen', title: 'Citoyen / Résident NYC', description: 'Signalez des incidents 311 avec reçu PDF immédiat, consultez la transparence locale et jouez à l’Académie 3D.', cta: 'Entrer en tant que Citoyen', highlights: ['Signalements 311 & Reçus PDF', 'Académie Sécurité 3D (12 Niveaux)', 'Carte Publique de Transparence'] },
    official: { tag: '02 · Officiel', title: 'Officiel / Mairie', description: 'Simulez les équipes et SLA (What-If), générez des rapports PDF et pilotez les 4 tableaux Power BI.', cta: 'Entrer en tant qu’Officiel', highlights: ['Simulateur What-If Ressources & SLA', 'Rapports Exécutifs PDF par Arrondissement', 'Dispatch en Direct & Hub Power BI'] },
    researcher: { tag: '03 · Chercheur', title: 'Chercheur / Analyste Données', description: 'Inspectez le schéma 2026 de 3,598,826 dossiers (3.60M), exportez en CSV et analysez les tendances mensuelles.', cta: 'Entrer en tant que Chercheur', highlights: ['Labo Schéma 2026 (3,598,826)', 'Exports CSV en Un Clic', 'Tendances Mensuelles 2026 & Power BI'] },
  },
  homeAcademyEyebrow: 'SIMULATION 3D NATIVE · ACADÉMIE DE SÉCURITÉ',
  homeAcademyTitle: 'Académie de Sécurité 12 Niveaux dans 4 Arrondissements',
  homeAcademyDesc: 'Explorez Manhattan, The Bronx, Brooklyn et Queens à travers 12 missions 311 réalistes avec météo dynamique et radar tactique.',
  homeAcademySideTitle: 'Jouable Directement dans le Portail',
  homeAcademySideDesc: 'Plein écran, contrôles clavier et tactiles, météo dynamique et guide multilingue.',
  homeAcademyCta: 'Lancer l’Académie 3D (12 Niveaux)',
  homeAcademyLevelsPrefix: 'Niveaux',
  homeFooterCitizen: 'City Pulse Intelligence Municipale · 3,598,826 Dossiers Vérifiés (3.60M)',
  homeFooterAcademy: 'Académie 12 Niveaux',

  explorerCitizenBadge: 'TRANSPARENCE CITOYENNE · BASE 2026',
  explorerCitizenTitle: 'Explorateur des 5 Arrondissements de NYC',
  explorerCitizenSubtitle: 'Performance municipale 2026 (3,598,826 dossiers · 60.5% SLA · 93.86% clôture) et incidents actifs.',
  explorerOfficialBadge: 'COMMANDE EXÉCUTIVE · BASE 2026',
  explorerOfficialTitle: 'Opérations Exécutives & Simulateur What-If',
  explorerOfficialSubtitle: 'Modélisez équipes, budget et prévention par rapport à la base 2026 (3,598,826 dossiers · 60.5% SLA vs 85.0%).',
  explorerExportPdfBtn: 'Rapport PDF Exécutif',
  explorerFilterBorough: 'Arrondissement',
  explorerFilterCategory: 'Catégorie',
  explorerMapTitle: 'Carte Interactive des 5 Arrondissements',
  explorerMapSubtitle: 'Cliquez sur un arrondissement ou un marqueur pour la télémétrie',
  explorerTelemetryTitle: 'Télémétrie de l’Arrondissement',
  explorerOpenTickets: 'Tickets Ouverts',
  explorerAvgWait: 'Délai Moyen',
  explorerActiveCrews: 'Équipes Actives',
  explorerEquityIndex: 'Indice d’Équité',
  explorerSlaCompliance: 'Conformité SLA',
  explorerResolutionRate: 'Taux de Clôture',
  explorerSimulatorTitle: 'Simulateur de Ressources & SLA (What-If)',
  explorerSimulatorSubtitle: 'Ajustez les leviers pour prévoir les délais et l’équité.',
  explorerSimCrews: 'Équipes Déployées',
  explorerSimOvertime: 'Heures Supplémentaires ($M)',
  explorerSimPreventive: 'Part Préventive (%)',
  explorerSimEquity: 'Priorité d’Équité (%)',
  explorerSimReset: 'Réinitialiser',
  explorerSimProjectedRes: 'Résolution Projetée',
  explorerSimProjectedEquity: 'Équité Projetée',
  explorerSimBacklogDays: 'Résorption du Stock',
  explorerSimAnnualSavings: 'Économie Annuelle Est.',
  explorerEquityTableTitle: 'Matrice d’Équité des 5 Arrondissements',
  explorerEquityTableSubtitle: 'Base 2026 synchronisée à l’échelle de la ville',
  explorerColBorough: 'Arrondissement',
  explorerColTotal: 'Total Tickets 311',
  explorerColOpen: 'Stock Ouvert',
  explorerColResolution: 'Taux Clôture',
  explorerColAvgWait: 'Délai Moyen',
  explorerColEquity: 'Indice Équité',
  explorerColCrews: 'Équipes',
  explorerCitizenCardTitle: 'Transparence Publique & Action Civique',
  explorerCitizenCardBody: 'Chaque signalement citoyen met à jour le tableau local et le dispatch. Passez en mode Officiel pour le simulateur.',
  explorerSwitchToOfficial: 'Passer en Vue Officielle',
  explorerPlayAcademy: 'Académie 3D',
  explorerSubmitTicket: 'Signaler un Danger',

  analyticsCitizenTitle: 'Centre Analytique Citoyen',
  analyticsCitizenSubtitle: 'Transparence locale propulsée par Power BI et le jeu de données NYC 311 2026 (3,598,826 dossiers).',
  analyticsOfficialTitle: 'Centre Analytique Exécutif',
  analyticsOfficialSubtitle: 'Espace Power BI 4 pages couvrant 3,598,826 dossiers (3.60M), 60.5% SLA vs objectif 85.0% et 140.27 h en moyenne.',
  analyticsResearcherTitle: 'Centre Power BI (Corpus 2026)',
  analyticsResearcherSubtitle: 'Référence 3.60M (3,598,826) dossiers 2026 — 140.27 h moyenne vs 7.32 h médiane, 60.5% SLA (objectif 85.0%) et 93.86% clôture.',
  analyticsPocLabel: 'Preuve de Concept GovTech Évolutive',
  analyticsPocNoteBtn: 'Note d’Architecture',
  analyticsPocFullBrief: 'Note Complète',
  analyticsPocCollapse: 'Masquer la Note',
  analyticsPocResearcherTag: '3.60M (3,598,826) NYC 311 (2026) → Portail Municipal Unifié',
  analyticsPocStandardTag: '3.60M (3,598,826) NYC 311 (2026) → Portail Municipal Unifié',
  analyticsPocResearcherHeadline: 'Pipeline 3.60M (3,598,826) Dossiers Vérifiés 2026 Prêt pour Déploiement Municipal',
  analyticsPocStandardHeadline: 'Pipeline NYC 311 3.60M (3,598,826) Prêt pour Déploiement Municipal',
  analyticsPocCard1ResearcherTitle: '3.60M (3,598,826) Dossiers Vérifiés 2026',
  analyticsPocCard1StandardTitle: 'Base Vérifiée 3.60M (3,598,826) 2026',
  analyticsPocCard2Title: 'Prêt pour les Portails Municipaux Unifiés',
  analyticsPocCard2Body: 'Architecture découplée et multilingue (RTL + LTR) prête à s’intégrer aux portails nationaux de plaintes.',
  analyticsPocCard3Title: 'Optimisation Budgétaire & Objectif 85% SLA',
  analyticsPocCard3Body: 'La déduplication 200m réduit les interventions redondantes, optimisant 18%–24% du budget vers 85.0% SLA.',
  analyticsPbiWorkspaceBtn: 'Espace Power BI',
  analyticsBuiltInBtn: 'Vue Intégrée',
  analyticsShowPbiBtn: 'Afficher Power BI',
  analyticsConfigureEmbedBtn: 'Configurer le Lien',
  analyticsConnectPbiLabel: 'Connecter URL Publish-to-Web Power BI',
  analyticsSaveEmbedBtn: 'Enregistrer',
  analyticsCitizenLineTitle: 'Résumé Local Citoyen en Direct',
  analyticsCitizenLineDesc: 'Transparence locale · 60.5% SLA · 93.86% clôture · 6.1% ouverts · 140.27 h moy. / 7.32 h médiane.',
  analyticsKpiTotal: 'Total Tickets 311',
  analyticsKpiResolution: 'Taux de Résolution %',
  analyticsKpiAvgRes: 'Temps Moyen de Résolution (h)',
  analyticsKpiEquity: 'Indice d’Équité',
  analyticsKpiPeakWindow: 'Pic Quotidien',
  analyticsKpiTopSector: 'Secteur Principal (2026)',
  analyticsKpiTopCategory: 'Catégorie Principale',
  analyticsKpiQuietestPrefix: 'Plus calme',
  analyticsTabs: { executive: 'Vue Exécutive', agency: 'Agences & SLA', temporal: 'Tendances Temporelles', citizen: 'Transparence & Équité' },
  pbiCitizenHeader: 'Tableaux de Transparence Citoyenne',
  pbiOfficialHeader: 'Analytique Exécutive City Pulse (4 Pages)',
  pbiOfficialBanner: 'Espace Officiel : Les 4 tableaux Power BI sont débloqués.',
  pbiFullScreen: 'Plein Écran',
  pbiExitFullScreen: 'Quitter Plein Écran',
  pbiOverviewLabel: 'Vue Générale (3.60M Dossiers)',
  pbiAgencyLabel: 'Performance Agences & SLA',
  pbiTemporalLabel: 'Tendances Temporelles',
  pbiAgencyDesc: 'Vue Officielle : Classement des agences, objectif 85.0% SLA vs 60.5% réel et retards.',
  pbiTemporalDesc: 'Vue Officielle : Trajectoire mensuelle 2026, jours de semaine et 5 arrondissements.',
  pbiLoadingPrefix: 'Chargement de',
  pbiConnecting: 'Connexion au rapport interactif Microsoft Power BI',
  pbiSourcePrefix: 'Source : Microsoft Power BI',
  pbiFallbackHelp: 'Si Microsoft demande une connexion ou si le navigateur bloque l’iframe, ouvrez le rapport dans Power BI ou basculez vers le résumé intégré.',
  pbiSyncedSummaryBtn: 'Résumé Intégré Synchronisé',

  dispatchTitle: 'Dispatch & Tri Terrain en Direct',
  dispatchSubtitle: 'Priorisez les tickets 311, fusionnez les doublons (200m), assignez les agences et suivez les SLA (2026 : 3,598,826 dossiers · 93.86% · 140.27 h).',
  dispatchSearchPlaceholder: 'Rechercher ID, adresse, agence ou mot-clé...',
  dispatchAllStatuses: 'Tous les Statuts',
  dispatchAllSeverities: 'Toutes les Gravités',
  dispatchAllSla: 'Tous les SLA',
  dispatchExportSummary: 'Résumé Dispatch PDF',
  dispatchDuplicateEngine: 'Moteur de Déduplication (200m)',
  dispatchMergeBtn: 'Fusionner Doublon',
  dispatchMarkDispatched: 'Envoyer Équipe',
  dispatchMarkInProgress: 'En Cours',
  dispatchMarkResolved: 'Marquer Résolu',
  dispatchViewOnMap: 'Voir sur Carte',
  dispatchDownloadPdf: 'PDF Ticket',
  dispatchUnmaskContact: 'Afficher Contact',
  dispatchAuditLog: 'Journal d’Audit PII',

  trendsBadge: 'CORPUS STATISTIQUE NYC 311 2026 · 3,598,826 DOSSIERS',
  trendsTitle: 'Explorateur de Données & Tendances 2026',
  trendsSubtitle: 'Distribution 2026 sur 4 Service_Sector, saisonnalité, carte thermique horaire et tableau des 5 arrondissements.',
  trendsMonthlyTitle: 'Tendances Mensuelles 2026 (Jan – Déc 2026)',
  trendsMonthlySubtitle: 'Modèle 2026 nettoyé (3,598,826 dossiers) : Roads & Traffic (45.2%), Housing & Buildings (32.8%), Public Health & Environment (13.7%), Water & Sewer (8.4%).',
  trendsSeriesAll: 'Tous les Secteurs (3.60M)',
  trendsSeriesRoads: 'Routes & Trafic (45.2%)',
  trendsSeriesHousing: 'Logement & Bâtiments (32.8%)',
  trendsSeriesHealth: 'Santé & Environnement (13.7%)',
  trendsSeriesWater: 'Eau & Égouts (8.4%)',
  trendsSeasonAll: 'Année 2026',
  trendsSeasonWinter: 'Chauffage Hiver',
  trendsSeasonSummer: 'Pic Été',
  trendsSeasonStorm: 'Tempêtes',
  trendsSeasonalityTitle: 'Indice de Saisonnalité Mensuel 2026 (100 = Moyenne)',
  trendsHeatmapTitle: 'Carte Thermique Jour × Tranche de 2h',
  trendsEquityTitle: 'Corrélation Équité vs. Attente Moyenne',
  trendsBoroughTableTitle: 'Tableau Statistique des 5 Arrondissements (2026)',
  trendsBoroughTableSubtitle: 'Totaux vérifiés 2026 (3,598,826 · 93.86% clôture · 140.27 h moy. · 7.32 h médiane)',
  trendsColBorough: 'Arrondissement',
  trendsColTotal: 'Total 2026',
  trendsColShare: 'Part',
  trendsColClosure: 'Clôture',
  trendsColAvgRes: 'Moyenne',
  trendsColMedian: 'Médiane',
  trendsColEquity: 'Équité',
  trendsColTopIssue: 'Cause Principale',
  trendsCitywideRow: 'Total NYC (2026)',

  schemaBadge: 'SCHÉMA ÉTOILE POWER BI · MODÈLE 2026',
  schemaTitle: 'Laboratoire Données & Schéma Étoile',
  schemaSubtitle: 'Dictionnaire interactif pour Fact-NYC311-Rwquests (3,598,826 lignes 2026), tables de dimension, Live_Web_Reports et ETL.',
  schemaExportBoroughCsv: 'Exporter CSV Arrondissements',
  schemaExportIncidentCsv: 'Exporter CSV Incidents',
  schemaExportSchemaJson: 'Exporter Schéma JSON',
  schemaTopologyTitle: 'Topologie du Schéma Étoile (Cliquez sur une table)',
  schemaTopologySubtitle: 'Relations 1:* liant Fact-NYC311-Rwquests à 4 dimensions + Live_Web_Reports',
  schemaDictionaryTitle: 'Dictionnaire des Colonnes & Validation',
  schemaSampleRowTitle: 'Exemple Vérifié (JSON)',
  schemaPipelineTitle: 'Pipeline ETL Automatisé 2026',
  schemaPipelineSubtitle: 'Ingestion GitHub Actions + règles Power Query M',
  schemaColName: 'Colonne',
  schemaColKey: 'Clé',
  schemaColType: 'Type',
  schemaColNull: 'Nullable',
  schemaColRule: 'Règle Métier / Validation',

  accountOfficialTitle: 'Paramètres Agence & Copilote IA',
  accountOfficialSubtitle: 'Configurez le profil officiel, synchronisez le JSON Power BI 2026 (3,598,826 · 140.27 h · 93.86%) et les webhooks n8n.',
  accountCitizenTitle: 'Profil Citoyen & Préférences',
  accountCitizenSubtitle: 'Gérez votre adresse, radar 200m, avatar et badges Académie 3D.',
  accountPowerBiSyncTitle: 'Synchronisation JSON Power BI',
  accountApplyJsonBtn: 'Appliquer JSON',
  accountResetJsonBtn: 'Réinitialiser Base 2026',
  accountUploadJsonBtn: 'Importer JSON',
  accountDownloadTemplateBtn: 'Télécharger Modèle',
  accountWebhookTitle: 'Intégration Webhook n8n du Copilote IA',
  accountWebhookTestBtn: 'Tester Webhook',
  accountBadgesTitle: 'Badges Académie Sécurité 3D',
};

const IT: UiStrings = {
  ...EN,
  live: 'live',
  active: 'Attivo',
  close: 'Chiudi',
  done: 'Fatto',
  cancel: 'Annulla',
  reset: 'Ripristina',
  hoursUnit: 'ore',
  all5Boroughs: 'Tutti i 5 Distretti',
  allCategories: 'Tutte le Categorie',
  confirmations: 'conferme',
  crewsUnit: 'squadre',
  utilityPrefix: 'Intelligenza Urbana NYC 311',
  activeRolePrefix: 'Ruolo Attivo',
  liveSync2026: 'Sync Live 2026',
  roleLabel: 'Ruolo',
  switchRoleHeader: 'Cambia Ruolo di Lavoro',
  roles: {
    citizen: { label: 'Cittadino / Residente NYC', shortLabel: 'Cittadino', summary: 'Segnala rischi 311, gioca all’Accademia 3D e monitora il quartiere.' },
    official: { label: 'Funzionario / Comune', shortLabel: 'Funzionario', summary: 'Simulatore SLA What-If, Report PDF e Dispatch Live.' },
    researcher: { label: 'Ricercatore / Analista Dati', shortLabel: 'Ricercatore', summary: 'Schema 2026 (3.60M), trend mensili, export CSV e Power BI.' },
  },
  officialNav: { home: 'Home', explorer: 'Panoramica Esecutiva', analytics: 'Hub Analitico', dispatch: 'Dispatch e Triage Live', account: 'Impostazioni Agenzia e IA' },
  researcherNav: { home: 'Home', trends: 'Esploratore Dati e Trend', schema: 'Lab Schema a Stella', analytics: 'Hub Power BI' },
  languageMenuTitle: 'Top 10 Lingue di NYC',
  languageMenuHint: 'Layout automatico RTL / LTR',
  themeMenuTitle: 'Tema e Tipografia',
  accentPalette: 'Palette Civica',
  typographyPairing: 'Tipografia',
  readingScale: 'Dimensione Testo',
  darkModeLabel: 'Modalità Scura',
  lightModeLabel: 'Modalità Chiara',
  copilotFabLabel: 'Chiedi a City Pulse IA',
  copilotTitle: 'Copilota City Pulse IA',
  copilotSubtitle: 'NYC 311 · Telemetria 2026 Live',
  copilotInputPlaceholder: 'Chiedi sui trend 311, SLA o sicurezza NYC...',
  copilotThinking: 'Consultazione City Pulse IA...',
  copilotOn: 'ATTIVO',
  copilotOff: 'DISATTIVO',
  copilotReset: 'Reimposta conversazione',
  copilotClose: 'Chiudi copilota',
  homeHeroTitle: 'Intelligenza Urbana NYC 311 in Tempo Reale e Sicurezza Cittadina.',
  homeRoleTitle: 'Seleziona il Tuo Ruolo per Iniziare',
  analyticsCitizenTitle: 'Hub Analitico Cittadini',
  analyticsOfficialTitle: 'Hub Analitico Esecutivo',
  analyticsResearcherTitle: 'Hub Power BI (Corpus 2026)',
  analyticsTabs: { executive: 'Panoramica Esecutiva', agency: 'Agenzie e SLA', temporal: 'Trend Temporali', citizen: 'Trasparenza ed Equità' },
  dispatchTitle: 'Dispatch Live e Triage',
  trendsTitle: 'Esploratore Dati e Trend Mensili 2026',
  schemaTitle: 'Laboratorio Dataset e Schema a Stella',
};

const KO: UiStrings = {
  ...EN,
  live: '실시간',
  active: '활성',
  close: '닫기',
  done: '완료',
  cancel: '취소',
  reset: '초기화',
  hoursUnit: '시간',
  all5Boroughs: '5개 자치구 전체',
  allCategories: '전체 카테고리',
  confirmations: '건 확인',
  crewsUnit: '개 팀',
  utilityPrefix: 'NYC 311 도시 인텔리전스',
  activeRolePrefix: '현재 역할',
  liveSync2026: '2026 실시간 동기화',
  roleLabel: '역할',
  switchRoleHeader: '작업 공간 역할 전환',
  roles: {
    citizen: { label: '시민 / NYC 거주자', shortLabel: '시민', summary: '311 위험 신고, 3D 안전 아카데미 및 지역 투명성 확인.' },
    official: { label: '공무원 / 시청', shortLabel: '공무원', summary: 'What-If SLA 시뮬레이터, 행정 PDF 브리핑 및 실시간 배차.' },
    researcher: { label: '데이터 연구원 / 분석가', shortLabel: '연구원', summary: '2026 (3.60M) 스키마, 월별 추이, CSV 내보내기 및 Power BI.' },
  },
  officialNav: { home: '홈', explorer: '행정 총괄', analytics: '분석 요약 허브', dispatch: '실시간 배차 및 분류', account: '기관 및 AI 설정' },
  researcherNav: { home: '홈', trends: '데이터 탐색 및 추이', schema: '스타 스키마 랩', analytics: 'Power BI 분석 허브' },
  languageMenuTitle: '뉴욕 상위 10개 언어',
  languageMenuHint: '자동 RTL / LTR 레이아웃',
  themeMenuTitle: '테마 및 글꼴',
  accentPalette: '강조 색상',
  typographyPairing: '글꼴 조합',
  readingScale: '글자 크기',
  darkModeLabel: '다크 모드',
  lightModeLabel: '라이트 모드',
  copilotFabLabel: 'City Pulse AI에게 묻기',
  copilotTitle: 'City Pulse AI 코파일럿',
  copilotSubtitle: 'NYC 311 · 2026 실시간 원격측정',
  copilotInputPlaceholder: '311 추세, 기관 SLA 또는 안전에 대해 질문하세요...',
  copilotThinking: 'City Pulse AI 응답 생성 중...',
  copilotOn: '켜짐',
  copilotOff: '꺼짐',
  copilotReset: '대화 초기화',
  copilotClose: '닫기',
  homeHeroTitle: '실시간 NYC 311 도시 인텔리전스 및 시민 안전 포털.',
  homeRoleTitle: '시작할 역할을 선택하세요',
  analyticsCitizenTitle: '시민 분석 허브',
  analyticsOfficialTitle: '행정 분석 요약 허브',
  analyticsResearcherTitle: 'Power BI 분석 허브 (2026)',
  analyticsTabs: { executive: '행정 요약', agency: '기관 및 SLA', temporal: '시간 추세 분석', citizen: '시민 투명성 및 형평성' },
  dispatchTitle: '실시간 배차 및 현장 분류',
  trendsTitle: '데이터 탐색 및 2026 월별 추이',
  schemaTitle: '데이터셋 및 스타 스키마 랩',
};

const BN: UiStrings = {
  ...EN,
  live: 'লাইভ',
  active: 'সক্রিয়',
  close: 'বন্ধ',
  done: 'সম্পন্ন',
  cancel: 'বাতিল',
  reset: 'রিসেট',
  hoursUnit: 'ঘণ্টা',
  all5Boroughs: 'সব ৫টি বরো',
  allCategories: 'সব বিভাগ',
  confirmations: 'নিশ্চিতকরণ',
  crewsUnit: 'টিম',
  utilityPrefix: 'NYC 311 নগর বুদ্ধিমত্তা',
  activeRolePrefix: 'সক্রিয় ভূমিকা',
  liveSync2026: '2026 লাইভ সিঙ্ক',
  roleLabel: 'ভূমিকা',
  switchRoleHeader: 'ওয়ার্কস্পেস ভূমিকা পরিবর্তন করুন',
  roles: {
    citizen: { label: 'নাগরিক / NYC বাসিন্দা', shortLabel: 'নাগরিক', summary: '311 ঝুঁকি রিপোর্ট, 3D নিরাপত্তা একাডেমি এবং এলাকার স্বচ্ছতা।' },
    official: { label: 'সরকারি কর্মকর্তা / মেয়র', shortLabel: 'কর্মকর্তা', summary: 'What-If SLA সিমুলেটর, নির্বাহী PDF ব্রিফ ও লাইভ ডিসপ্যাচ।' },
    researcher: { label: 'ডেটা গবেষক / বিশ্লেষক', shortLabel: 'গবেষক', summary: '2026 (3.60M) স্কিমা, মাসিক প্রবণতা, CSV ও Power BI।' },
  },
  officialNav: { home: 'হোম', explorer: 'নির্বাহী সারসংক্ষেপ', analytics: 'বিশ্লেষণ হাব', dispatch: 'লাইভ ডিসপ্যাচ ও ট্রায়াজ', account: 'সংস্থা ও AI সেটিংস' },
  researcherNav: { home: 'হোম', trends: 'ডেটা এক্সপ্লোরার ও প্রবণতা', schema: 'স্টার স্কিমা ল্যাব', analytics: 'Power BI হাব' },
  languageMenuTitle: 'NYC-এর শীর্ষ ১০ ভাষা',
  languageMenuHint: 'স্বয়ংক্রিয় RTL / LTR',
  themeMenuTitle: 'থিম ও ফন্ট',
  darkModeLabel: 'ডার্ক মোড',
  lightModeLabel: 'লাইট মোড',
  copilotFabLabel: 'City Pulse AI-কে জিজ্ঞাসা করুন',
  copilotTitle: 'City Pulse AI সহায়ক',
  copilotSubtitle: 'NYC 311 · 2026 লাইভ টেলিমেট্রি',
  copilotInputPlaceholder: '311 প্রবণতা, SLA বা NYC নিরাপত্তা সম্পর্কে জিজ্ঞাসা করুন...',
  copilotThinking: 'City Pulse AI উত্তর তৈরি করছে...',
  copilotOn: 'চালু',
  copilotOff: 'বন্ধ',
  homeHeroTitle: 'রিয়েল-টাইম NYC 311 নগর বুদ্ধিমত্তা ও নাগরিক নিরাপত্তা।',
  homeRoleTitle: 'শুরু করতে আপনার ভূমিকা নির্বাচন করুন',
  analyticsCitizenTitle: 'নাগরিক বিশ্লেষণ হাব',
  analyticsOfficialTitle: 'নির্বাহী বিশ্লেষণ হাব',
  analyticsResearcherTitle: 'Power BI বিশ্লেষণ হাব (2026)',
  dispatchTitle: 'লাইভ ডিসপ্যাচ ও ফিল্ড ট্রায়াজ',
  trendsTitle: 'ডেটা এক্সপ্লোরার ও 2026 মাসিক প্রবণতা',
  schemaTitle: 'ডেটাসেট ও স্টার স্কিমা ল্যাব',
};

const HT: UiStrings = {
  ...EN,
  live: 'an dirèk',
  active: 'Aktif',
  close: 'Fèmen',
  done: 'Fini',
  cancel: 'Anile',
  reset: 'Reyinisyalize',
  hoursUnit: 'èdtan',
  all5Boroughs: 'Tout 5 Komin yo',
  allCategories: 'Tout Kategori',
  confirmations: 'konfimasyon',
  crewsUnit: 'ekip',
  utilityPrefix: 'Entèlijans Iben NYC 311',
  activeRolePrefix: 'Wòl Aktif',
  liveSync2026: 'Senkronizasyon 2026',
  roleLabel: 'Wòl',
  switchRoleHeader: 'Chanje Wòl Espas Travay la',
  roles: {
    citizen: { label: 'Sitwayen / Rezidan NYC', shortLabel: 'Sitwayen', summary: 'Rapòte danje 311, jwe Akademi 3D epi swiv transparans katye a.' },
    official: { label: 'Ofisyèl Gouvènman / Lameri', shortLabel: 'Ofisyèl', summary: 'Similatè SLA What-If, Rapò PDF ak Dispatch an dirèk.' },
    researcher: { label: 'Chèchè / Analis Done', shortLabel: 'Chèchè', summary: 'Chema 2026 (3.60M), tandans chak mwa, CSV ak Power BI.' },
  },
  officialNav: { home: 'Akèy', explorer: 'Rezime Egzekitif', analytics: 'Sant Analitik', dispatch: 'Dispatch ak Triyaj', account: 'Ajans ak Kopilòt IA' },
  researcherNav: { home: 'Akèy', trends: 'Eksploratè Done & Tandans', schema: 'Laboratwa Chema Etwal', analytics: 'Sant Power BI' },
  languageMenuTitle: 'Top 10 Lang nan NYC',
  languageMenuHint: 'Otomatik RTL / LTR',
  themeMenuTitle: 'Tèm ak Tipografi',
  darkModeLabel: 'Mòd Nwa',
  lightModeLabel: 'Mòd Klè',
  copilotFabLabel: 'Mande City Pulse IA',
  copilotTitle: 'Kopilòt City Pulse IA',
  copilotSubtitle: 'NYC 311 · Telemetri 2026',
  copilotInputPlaceholder: 'Poze kesyon sou 311, SLA oswa sekirite NYC...',
  copilotThinking: 'Ap konsilte City Pulse IA...',
  copilotOn: 'AKTIVE',
  copilotOff: 'DEZAKTIVE',
  homeHeroTitle: 'Entèlijans Iben NYC 311 an Tan Reyèl ak Sekirite Sitwayen.',
  homeRoleTitle: 'Chwazi Wòl Ou pou Kòmanse',
  analyticsCitizenTitle: 'Sant Analitik Sitwayen',
  analyticsOfficialTitle: 'Sant Analitik Egzekitif',
  analyticsResearcherTitle: 'Sant Power BI (2026)',
  dispatchTitle: 'Dispatch an Dirèk ak Triyaj',
  trendsTitle: 'Eksploratè Done ak Tandans 2026',
  schemaTitle: 'Laboratwa Done ak Chema Etwal',
};

export const UI_STRINGS: Record<Language, UiStrings> = {
  en: EN,
  ar: AR,
  es: ES,
  ru: RU,
  zh: ZH,
  fr: FR,
  it: IT,
  ko: KO,
  bn: BN,
  ht: HT,
};

export function getUiStrings(language: Language): UiStrings {
  return UI_STRINGS[language] ?? EN;
}

export interface CitizenPortalStrings {
  headerEyebrow: string;
  headerTitle: string;
  headerSubtitle: string;
  tabReport: string;
  tabAcademy: string;
  formTitle: string;
  formSubtitle: string;
  aiPhotoTitle: string;
  aiPhotoSubtitle: string;
  snapPhotoBtn: string;
  liveWebcamBtn: string;
  uploadGalleryBtn: string;
  presetLabel: string;
  verifiedAddressTitle: string;
  useSavedHomeBtn: string;
  fullAddressLabel: string;
  zipLabel: string;
  landmarkLabel: string;
  severityLabel: string;
  latitudeLabel: string;
  longitudeLabel: string;
  getGpsBtn: string;
  detectingGps: string;
  summaryTitleLabel: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  photoEvidenceLabel: string;
  submitAnonTitle: string;
  submitReportBtn: string;
  submittingBtn: string;
  detectorTitle: string;
  detectorRadius: string;
  exitFullscreenBtn: string;
}

const CITIZEN_PORTAL_EN: CitizenPortalStrings = {
  headerEyebrow: 'Citizen Street Reporting · Interactive 3D Safety Training',
  headerTitle: 'Citizen Portal & 3D Civic Safety Academy',
  headerSubtitle:
    'Report street hazards via photo, voice, or map pin with automatic 200m duplicate checks, or train in the 3D Safety Academy.',
  tabReport: 'Incident Report & 200m Merger',
  tabAcademy: '3D Safety Academy (12 Levels)',
  formTitle: 'Submit NYC 311 Street Hazard Report',
  formSubtitle:
    'Use your live GPS location, search any NYC street, or drop a map pin — exact coordinates and 200m duplicate checks run automatically.',
  aiPhotoTitle: 'AI Instant Photo Report (Computer Vision)',
  aiPhotoSubtitle:
    'Snap a live street photo or upload an image to auto-fill complaint type, agency, severity, summary, and GPS address.',
  snapPhotoBtn: 'Snap Live Photo',
  liveWebcamBtn: 'Live Webcam Preview',
  uploadGalleryBtn: 'Upload from Gallery',
  presetLabel: 'Quick Street Intersection Preset (Tests 200m Radius)',
  verifiedAddressTitle: 'Verified Street Address & Nearby Landmark',
  useSavedHomeBtn: 'Use Saved Home Address',
  fullAddressLabel: 'Full Street Address (Street Name, Building #, Cross Street) *',
  zipLabel: 'ZIP Code',
  landmarkLabel: 'Nearby Landmark / Cross Street / Unit Details (Optional)',
  severityLabel: 'Severity',
  latitudeLabel: 'Latitude',
  longitudeLabel: 'Longitude',
  getGpsBtn: 'Get My GPS Location',
  detectingGps: 'Detecting...',
  summaryTitleLabel: 'Incident Summary Title',
  descriptionLabel: 'Complaint Description & Field Observations',
  descriptionPlaceholder:
    'Describe the street hazard or use the Voice Complaint recorder above...',
  photoEvidenceLabel: 'Photo Evidence (Drag & Drop or Browse)',
  submitAnonTitle: 'Submit Anonymously',
  submitReportBtn: 'Submit Complaint & Sync to Civic Pipeline',
  submittingBtn: 'Standardizing & Submitting...',
  detectorTitle: '200m Geospatial Duplicate Detector',
  detectorRadius: 'Radius: 200m',
  exitFullscreenBtn: 'Exit Fullscreen',
};

const CITIZEN_PORTAL_STRINGS: Record<Language, CitizenPortalStrings> = {
  en: CITIZEN_PORTAL_EN,
  ar: {
    headerEyebrow: 'بوابة البلاغات الموحدة · أكاديمية السلامة ثلاثية الأبعاد',
    headerTitle: 'بوابة المواطن وأكاديمية السلامة المدنية',
    headerSubtitle:
      'أبلغ عن مخاطر الشوارع بالصورة أو الصوت أو الخريطة مع فحص تلقائي للتكرار ضمن 200 متر، أو تدرّب في أكاديمية السلامة.',
    tabReport: 'تقديم بلاغ والدمج ضمن 200 متر',
    tabAcademy: 'أكاديمية السلامة ثلاثية الأبعاد (12 مستوى)',
    formTitle: 'تقديم بلاغ 311 عن خطر في الشارع',
    formSubtitle:
      'استخدم تحديد موقعك الحالي تلقائياً أو ابحث عن شارع أو انقر على الخريطة — تُسجَّل إحداثيات GPS في الخلفية تلقائياً.',
    aiPhotoTitle: 'التبليغ الفوري بالصورة (الذكاء الاصطناعي البصري)',
    aiPhotoSubtitle:
      'التقط صورة مباشرة أو ارفع صورة للخطر ليقوم الذكاء الاصطناعي بتحديد النوع والجهة والخطورة وتثبيت موقعك تلقائياً.',
    snapPhotoBtn: 'التقاط صورة (كاميرا)',
    liveWebcamBtn: 'فتح الكاميرا المباشرة',
    uploadGalleryBtn: 'رفع صورة من الجهاز',
    presetLabel: 'تقاطع شوارع تجريبي سريع (لاختبار نطاق الدمج 200 متر)',
    verifiedAddressTitle: 'تفاصيل العنوان الموثق والمعلم القريب',
    useSavedHomeBtn: 'استخدام عنوان منزلي المحفوظ',
    fullAddressLabel: 'عنوان الشارع الكامل (اسم الشارع، رقم المبنى، التقاطع) *',
    zipLabel: 'الرمز البريدي',
    landmarkLabel: 'معلم قريب أو تفاصيل إضافية (اختياري)',
    severityLabel: 'درجة الخطورة',
    latitudeLabel: 'خط العرض',
    longitudeLabel: 'خط الطول',
    getGpsBtn: 'تحديد موقعي GPS',
    detectingGps: 'جارٍ التحديد...',
    summaryTitleLabel: 'عنوان ملخص البلاغ',
    descriptionLabel: 'وصف الشكوى والملاحظات الميدانية',
    descriptionPlaceholder:
      'اكتب تفاصيل البلاغ أو استخدم التسجيل الصوتي أعلاه...',
    photoEvidenceLabel: 'دليل مصوّر (اسحب الصورة هنا أو اختر من جهازك)',
    submitAnonTitle: 'تقديم البلاغ كمجهول الهوية',
    submitReportBtn: 'إرسال بلاغ 311 ومزامنته',
    submittingBtn: 'جارٍ التوحيد والإرسال...',
    detectorTitle: 'كاشف البلاغات المكررة ضمن 200 متر',
    detectorRadius: 'النطاق: 200 متر',
    exitFullscreenBtn: 'إغلاق ملء الشاشة',
  },
  es: {
    ...CITIZEN_PORTAL_EN,
    headerEyebrow: 'Reportes Ciudadanos · Entrenamiento 3D de Seguridad',
    headerTitle: 'Portal Ciudadano y Academia de Seguridad 3D',
    headerSubtitle:
      'Reporta peligros viales con foto, voz o mapa con verificación automática de duplicados en 200 m, o entrena en la Academia 3D.',
    tabReport: 'Reporte de Incidente y Fusión 200 m',
    tabAcademy: 'Academia de Seguridad 3D (12 Niveles)',
    formTitle: 'Enviar Reporte 311 de Peligro Urbano',
    formSubtitle:
      'Usa tu GPS en vivo, busca una calle de NYC o coloca un pin en el mapa con verificación automática de 200 m.',
    aiPhotoTitle: 'Reporte Fotográfico Instantáneo con IA',
    aiPhotoSubtitle:
      'Toma una foto o sube una imagen para autocompletar el tipo de queja, agencia, gravedad y dirección GPS.',
    snapPhotoBtn: 'Tomar Foto en Vivo',
    liveWebcamBtn: 'Cámara en Vivo',
    uploadGalleryBtn: 'Subir desde Galería',
    presetLabel: 'Intersección de Prueba Rápida (Radio 200 m)',
    verifiedAddressTitle: 'Dirección Verificada y Referencia Cercana',
    useSavedHomeBtn: 'Usar Dirección de Casa Guardada',
    fullAddressLabel: 'Dirección Completa (Calle, Número, Intersección) *',
    zipLabel: 'Código Postal',
    landmarkLabel: 'Punto de Referencia Cercano (Opcional)',
    severityLabel: 'Gravedad',
    latitudeLabel: 'Latitud',
    longitudeLabel: 'Longitud',
    getGpsBtn: 'Obtener Mi Ubicación GPS',
    detectingGps: 'Detectando...',
    summaryTitleLabel: 'Título del Incidente',
    descriptionLabel: 'Descripción de la Queja y Observaciones',
    descriptionPlaceholder:
      'Describe el peligro urbano o utiliza la grabadora de voz arriba...',
    photoEvidenceLabel: 'Evidencia Fotográfica (Arrastrar o Examinar)',
    submitAnonTitle: 'Enviar de Forma Anónima',
    submitReportBtn: 'Enviar Queja y Sincronizar con 311',
    submittingBtn: 'Estandarizando y Enviando...',
    detectorTitle: 'Detector Geoespacial de Duplicados (200 m)',
    detectorRadius: 'Radio: 200 m',
    exitFullscreenBtn: 'Salir de Pantalla Completa',
  },
  ru: {
    ...CITIZEN_PORTAL_EN,
    headerEyebrow: 'Городские обращения · Интерактивная 3D-академия',
    headerTitle: 'Портал граждан и 3D-академия безопасности',
    headerSubtitle:
      'Сообщайте об инцидентах по фото, голосу или на карте с проверкой дубликатов в радиусе 200 м, либо проходите 3D-обучение.',
    tabReport: 'Отчёт и слияние (200 м)',
    tabAcademy: '3D-академия безопасности (12 уровней)',
    formTitle: 'Отправить обращение NYC 311',
    formSubtitle:
      'Используйте GPS, поиск улицы или метку на карте — координаты и проверка дубликатов 200 м работают автоматически.',
    aiPhotoTitle: 'Мгновенный фотоотчёт с ИИ',
    aiPhotoSubtitle:
      'Сделайте снимок или загрузите фото для автозаполнения категории, службы, срочности и GPS-адреса.',
    snapPhotoBtn: 'Сделать фото',
    liveWebcamBtn: 'Веб-камера',
    uploadGalleryBtn: 'Загрузить из галереи',
    presetLabel: 'Быстрый пресет перекрёстка (тест 200 м)',
    verifiedAddressTitle: 'Подтверждённый адрес и ориентир',
    useSavedHomeBtn: 'Использовать домашний адрес',
    fullAddressLabel: 'Полный адрес улицы *',
    zipLabel: 'Индекс ZIP',
    landmarkLabel: 'Ближайший ориентир (необязательно)',
    severityLabel: 'Срочность',
    latitudeLabel: 'Широта',
    longitudeLabel: 'Долгота',
    getGpsBtn: 'Определить GPS',
    detectingGps: 'Определение...',
    summaryTitleLabel: 'Краткий заголовок инцидента',
    descriptionLabel: 'Описание обращения и детали',
    descriptionPlaceholder:
      'Опишите проблему или используйте голосовой ввод выше...',
    photoEvidenceLabel: 'Фотодоказательство (перетащите или выберите)',
    submitAnonTitle: 'Отправить анонимно',
    submitReportBtn: 'Отправить и синхронизировать с 311',
    submittingBtn: 'Отправка и нормализация...',
    detectorTitle: 'Детектор дубликатов в радиусе 200 м',
    detectorRadius: 'Радиус: 200 м',
    exitFullscreenBtn: 'Выйти из полноэкранного режима',
  },
  zh: {
    ...CITIZEN_PORTAL_EN,
    headerEyebrow: '市民街道上报 · 互动 3D 安全学院',
    headerTitle: '市民门户与 3D 城市安全学院',
    headerSubtitle: '通过照片、语音或地图定位上报隐患（自动 200 米查重），或进入 3D 安全学院训练。',
    tabReport: '事件上报与 200 米去重',
    tabAcademy: '3D 安全学院（12 关）',
    formTitle: '提交 NYC 311 街道隐患报告',
    aiPhotoTitle: 'AI 即时拍照上报（计算机视觉）',
    snapPhotoBtn: '实时拍照',
    liveWebcamBtn: '实时摄像头预览',
    uploadGalleryBtn: '从相册上传',
    severityLabel: '严重程度',
    latitudeLabel: '纬度',
    longitudeLabel: '经度',
    getGpsBtn: '获取我的 GPS 位置',
    summaryTitleLabel: '事件摘要标题',
    descriptionLabel: '投诉说明与现场观察',
    submitAnonTitle: '匿名提交',
    submitReportBtn: '提交报告并同步至 311 管道',
    detectorTitle: '200 米地理空间查重器',
    detectorRadius: '半径：200 米',
    exitFullscreenBtn: '退出全屏',
  },
  fr: {
    ...CITIZEN_PORTAL_EN,
    headerEyebrow: 'Signalement Citoyen · Formation Sécurité 3D',
    headerTitle: 'Portail Citoyen & Académie de Sécurité 3D',
    headerSubtitle: 'Signalez un incident par photo, voix ou carte avec dédoublonnage automatique à 200 m.',
    tabReport: 'Signalement & Fusion 200 m',
    tabAcademy: 'Académie Sécurité 3D (12 Niveaux)',
    formTitle: 'Soumettre un signalement NYC 311',
    aiPhotoTitle: 'Signalement Photo Instantané par IA',
    snapPhotoBtn: 'Prendre une photo',
    liveWebcamBtn: 'Caméra en direct',
    uploadGalleryBtn: 'Importer une image',
    severityLabel: 'Gravité',
    getGpsBtn: 'Ma position GPS',
    summaryTitleLabel: 'Titre du signalement',
    descriptionLabel: 'Description et observations',
    submitAnonTitle: 'Envoyer anonymement',
    submitReportBtn: 'Envoyer et synchroniser (311)',
    detectorTitle: 'Détecteur de doublons (200 m)',
    detectorRadius: 'Rayon : 200 m',
    exitFullscreenBtn: 'Quitter le plein écran',
  },
  it: {
    ...CITIZEN_PORTAL_EN,
    headerEyebrow: 'Segnalazioni Cittadine · Accademia Sicurezza 3D',
    headerTitle: 'Portale Cittadino e Accademia Sicurezza 3D',
    tabReport: 'Segnalazione e Fusione 200 m',
    tabAcademy: 'Accademia Sicurezza 3D (12 Livelli)',
    formTitle: 'Invia Segnalazione NYC 311',
    aiPhotoTitle: 'Segnalazione Foto Istantanea IA',
    snapPhotoBtn: 'Scatta Foto',
    liveWebcamBtn: 'Webcam dal vivo',
    uploadGalleryBtn: 'Carica da Galleria',
    severityLabel: 'Gravità',
    getGpsBtn: 'Rileva GPS',
    submitAnonTitle: 'Invia in forma anonima',
    submitReportBtn: 'Invia e sincronizza con 311',
    detectorTitle: 'Rilevatore Duplicati 200 m',
    exitFullscreenBtn: 'Esci da schermo intero',
  },
  ko: {
    ...CITIZEN_PORTAL_EN,
    headerEyebrow: '시민 신고 포털 · 인터랙티브 3D 안전 아카데미',
    headerTitle: '시민 포털 및 3D 안전 아카데미',
    tabReport: '신고 및 200m 중복 병합',
    tabAcademy: '3D 안전 아카데미 (12단계)',
    formTitle: 'NYC 311 위험 요소 신고',
    aiPhotoTitle: 'AI 즉시 사진 신고',
    snapPhotoBtn: '사진 촬영',
    liveWebcamBtn: '실시간 웹캠',
    uploadGalleryBtn: '갤러리에서 업로드',
    severityLabel: '심각도',
    getGpsBtn: '내 GPS 위치 가져오기',
    submitAnonTitle: '익명으로 제출',
    submitReportBtn: '신고 제출 및 311 동기화',
    detectorTitle: '200m 중복 감지기',
    exitFullscreenBtn: '전체 화면 종료',
  },
  bn: {
    ...CITIZEN_PORTAL_EN,
    headerEyebrow: 'নাগরিক রিপোর্টিং · ৩ডি নিরাপত্তা একাডেমি',
    headerTitle: 'নাগরিক পোর্টাল ও ৩ডি নিরাপত্তা একাডেমি',
    tabReport: 'অভিযোগ রিপোর্ট ও ২০০মি মার্জার',
    tabAcademy: '৩ডি নিরাপত্তা একাডেমি (১২ স্তর)',
    formTitle: 'NYC 311 অভিযোগ জমা দিন',
    aiPhotoTitle: 'এআই তাৎক্ষণিক ফটো রিপোর্ট',
    snapPhotoBtn: 'ছবি তুলুন',
    liveWebcamBtn: 'লাইভ ওয়েবক্যাম',
    uploadGalleryBtn: 'গ্যালারি থেকে আপলোড',
    severityLabel: 'গুরুত্ব',
    getGpsBtn: 'আমার GPS অবস্থান',
    submitAnonTitle: 'বেনামে জমা দিন',
    submitReportBtn: 'অভিযোগ জমা ও সিঙ্ক করুন',
    detectorTitle: '২০০মি ডুপ্লিকেট ডিটেক্টর',
    exitFullscreenBtn: 'পূর্ণ স্ক্রিন বন্ধ করুন',
  },
  ht: {
    ...CITIZEN_PORTAL_EN,
    headerEyebrow: 'Rapò Sitwayen · Akademi Sekirite 3D',
    headerTitle: 'Pòtay Sitwayen ak Akademi Sekirite 3D',
    tabReport: 'Rapò Ensidan & Fizyon 200m',
    tabAcademy: 'Akademi Sekirite 3D (12 Nivo)',
    formTitle: 'Soumèt yon Rapò NYC 311',
    aiPhotoTitle: 'Rapò Foto Enstantane IA',
    snapPhotoBtn: 'Pran Foto',
    liveWebcamBtn: 'Kamera an dirèk',
    uploadGalleryBtn: 'Chaje Foto',
    severityLabel: 'Gravite',
    getGpsBtn: 'Jwenn Pozisyon GPS Mwen',
    submitAnonTitle: 'Soumèt Anonim',
    submitReportBtn: 'Soumèt ak Senkronize (311)',
    detectorTitle: 'Detektè Doublon 200m',
    exitFullscreenBtn: 'Soti nan Ekran Konplè',
  },
};

export function getCitizenPortalStrings(language: Language): CitizenPortalStrings {
  return CITIZEN_PORTAL_STRINGS[language] ?? CITIZEN_PORTAL_EN;
}

