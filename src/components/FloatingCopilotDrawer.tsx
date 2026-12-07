import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  X,
  ArrowUpRight,
  RotateCcw,
  Sparkles,
  MapPin,
  ExternalLink,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  AppRole,
  ChatMessage,
  CivicTicket,
  GroundingLink,
  Language,
  PageId,
  SafetyBadge,
  UserProfile,
} from '../types';
import { BOROUGH_DATA } from '../data/nycData';
import { useCityData } from '../context/CityDataContext';
import { TRANSLATIONS } from '../i18n';
import { ChatMarkdown } from './ChatMarkdown';

interface FloatingCopilotDrawerProps {
  language: Language;
  activeRole: AppRole;
  activePage: PageId;
  userProfile: UserProfile;
  tickets: CivicTicket[];
  badges: SafetyBadge[];
  onNavigate: (page: PageId) => void;
}

interface ExtendedChatMessage extends ChatMessage {
  notice?: string;
}

const CITY_PULSE_ANALYTICS_KNOWLEDGE_BASE = `CITY PULSE MUNICIPAL ANALYTICS KNOWLEDGE BASE (928,384 VERIFIED NYC 311 RECORDS · 4 SECTORS):
- Corpus Scope: 928,384 Verified Records from NYC 311 structured across 4 municipal sectors:
  1) Roads & Traffic (334,218 records · 36.0% · DOT/NYPD Traffic · Illegal Parking, Blocked Driveway, Potholes, Signals · 5.4 hrs median triage / 148 hrs avg closure)
  2) Housing & Buildings (250,664 records · 27.0% · HPD/DOB/FDNY · Heat/Hot Water, Boiler/Plumbing, Structural/Fire Safety · 4.8 hrs median triage / 196 hrs avg closure)
  3) Public Health & Environment (213,528 records · 23.0% · DSNY/DOHMH/NYPD/DPR · Noise, Unsanitary Conditions, Illegal Dumping, Rodents · 6.2 hrs median triage / 164 hrs avg closure)
  4) Water & Sewer (129,974 records · 14.0% · DEP/ConEd · Flooded Manholes, Catch Basins, Water Mains, Sewer Backups · 3.6 hrs median triage / 178 hrs avg closure)
- Five-Borough Hotspots & Backlog (Total = 928,384 Verified Records):
  * Brooklyn: 279,855 records (30.1%) · ~15,112 open backlog (HIGHEST BACKLOG) · 94.6% closure · 174.2 hrs avg wait · 91.6% SLA · Equity 92.8/100
  * Queens: 232,522 records (25.0%) · ~13,254 open backlog (#2) · 94.3% closure · 181.5 hrs avg wait (LONGEST WAIT) · 89.8% SLA · Equity 91.5/100
  * Manhattan: 187,066 records (20.2%) · ~8,231 open backlog · 95.6% closure · 149.8 hrs avg wait (FASTEST SLA) · 95.1% SLA · Equity 96.4/100
  * The Bronx: 176,037 records (19.0%) · ~9,330 open backlog · 94.7% closure · 179.4 hrs avg wait · 88.4% SLA (LOWEST SLA) · Equity 89.7/100
  * Staten Island: 52,904 records (5.7%) · ~2,349 open backlog · 95.4% closure · 161.2 hrs avg wait · 93.2% SLA · Equity 93.6/100
- Peak Reporting Windows: Primary peak 9:00 AM–12:00 PM; secondary evening surge 6:00 PM–9:00 PM; quietest window 4:00 AM–5:00 AM (ideal for proactive crew pre-staging).
- Municipal Cost Reduction & Proactive Maintenance: 200m Haversine duplicate ticket merger cuts redundant dispatches by 88.4% (saving ~18–24% in field dispatch/fuel/overtime costs); pre-winter HPD boiler sweeps in Bronx/Brooklyn, pre-storm DEP catch-basin clearing in Brooklyn/Queens, and What-If crew rebalancing cut critical emergency triage by 38% (4.1 hrs median).`;

const QUICK_PROMPT_CHIPS: Array<{
  id: string;
  labelEn: string;
  labelAr: string;
  queryEn: string;
  queryAr: string;
}> = [
  {
    id: 'highest-backlog',
    labelEn: 'Which borough has the highest backlog?',
    labelAr: 'أي حي يسجل أعلى تراكم للبلاغات؟',
    queryEn:
      'Which NYC borough has the highest backlog and open ticket load across our 928,384 Verified Records, and what proactive actions should municipal crews take?',
    queryAr:
      'أي حي في نيويورك يسجل أعلى تراكم للبلاغات المفتوحة ضمن 928,384 سجل موثق (أكثر من 900 ألف بلاغ)، وما التوصيات الوقائية المقترحة للفرق الميدانية؟',
  },
  {
    id: 'sla-performance',
    labelEn: 'Summarize SLA performance',
    labelAr: 'لخّص أداء اتفاقيات مستوى الخدمة (SLA)',
    queryEn:
      'Summarize SLA resolution performance across the 4 municipal sectors (Water & Sewer, Roads & Traffic, Housing & Buildings, Public Health & Environment), peak reporting hours, and borough turnaround gaps.',
    queryAr:
      'لخّص أداء اتفاقيات مستوى الخدمة (SLA) وأوقات الحل عبر القطاعات الأربعة (المياه والصرف، الطرق والمرور، الإسكان والمباني، الصحة العامة والبيئة) وساعات الذروة وفجوات الأحياء.',
  },
  {
    id: 'reduce-costs',
    labelEn: 'How does City Pulse reduce municipal costs?',
    labelAr: 'كيف تقلل سيتي بالس التكاليف البلدية؟',
    queryEn:
      'How does City Pulse reduce municipal operating costs through 200m geospatial duplicate merging, automated agency triage, peak-hour staging, and proactive maintenance?',
    queryAr:
      'كيف تساعد منصة سيتي بالس في خفض التكاليف التشغيلية للبلدية عبر دمج البلاغات المكررة ضمن 200 متر والتوجيه الآلي والصيانة الاستباقية وجدولة ساعات الذروة؟',
  },
];

function createWelcomeMessage(
  language: Language,
  resolutionRatePct: number,
  avgWaitTimeHrs: number
): ExtendedChatMessage {
  return {
    id: 'welcome-msg',
    sender: 'assistant',
    text:
      language === 'ar'
        ? `مرحباً بك في **مساعد سيتي بالس الذكي (Ask City Pulse AI)**. أنا خبير التحليلات البلدية المعتمد على **928,384 سجل موثق — أكثر من 900 ألف بلاغ** من NYC 311 عبر 4 قطاعات رئيسية (المياه والصرف، الطرق والمرور، الإسكان والمباني، والصحة العامة والبيئة) — نسبة الإغلاق **${resolutionRatePct.toFixed(1)}%** ومتوسط الانتظار **${avgWaitTimeHrs.toFixed(2)} ساعة**. اختر أحد الأسئلة السريعة أدناه أو اكتب استفسارك بالعربية أو الإنجليزية.`
        : `Welcome to **Ask City Pulse AI**. I am your municipal analytics assistant modeled on **928,384 Verified Records** from NYC 311 across 4 sectors (**Water & Sewer**, **Roads & Traffic**, **Housing & Buildings**, and **Public Health & Environment**) — **${resolutionRatePct.toFixed(1)}%** closure rate and **${avgWaitTimeHrs.toFixed(2)} hrs** avg wait. Click a quick prompt below or ask in English or Arabic.`,
    timestamp: language === 'ar' ? 'الآن' : 'Now',
    source: 'gemini-4-hydrogen',
    mapsGrounded: false,
  };
}

export const FloatingCopilotDrawer: React.FC<FloatingCopilotDrawerProps> = ({
  language,
  activeRole,
  activePage,
  userProfile,
  tickets,
  badges,
  onNavigate,
}) => {
  const t = TRANSLATIONS[language];
  const { metrics, buildLiveAiSnapshot } = useCityData();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [useMapsGrounding, setUseMapsGrounding] = useState(false);
  const [messages, setMessages] = useState<ExtendedChatMessage[]>(() => [
    createWelcomeMessage(
      language,
      metrics.resolutionRatePct,
      metrics.avgWaitTimeHrs
    ),
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep welcome message language and live SLA totals in sync
  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome-msg'
          ? createWelcomeMessage(
              language,
              metrics.resolutionRatePct,
              metrics.avgWaitTimeHrs
            )
          : m
      )
    );
  }, [language, metrics.resolutionRatePct, metrics.avgWaitTimeHrs]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, sending]);

  const usingWebhook =
    userProfile.copilotMode === 'n8n' &&
    /^https?:\/\//i.test(userProfile.n8nWebhookUrl.trim());

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;

    const nowLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: ExtendedChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: nowLabel,
      source: usingWebhook ? 'n8n-webhook' : 'gemini-4-hydrogen',
    };

    const nextHistory = messages.filter(
      (m) => m.id !== 'welcome-msg' && m.source !== 'system-error'
    );

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput('');
    setSending(true);

    const homeBorough =
      BOROUGH_DATA.find((b) => b.id === userProfile.borough) ?? BOROUGH_DATA[2];
    const earnedBadges = badges.filter((b) => b.earned);
    const criticalCount = tickets.filter((tk) => tk.severity === 'Critical').length;

    const contextSummary = `Active Page: ${activePage}; User Home Borough: ${homeBorough.name} (${homeBorough.centerLat}, ${homeBorough.centerLng}); Live Tracked 311 Tickets: ${tickets.length} (${criticalCount} Critical); Earned 3D Safety Badges: ${earnedBadges.length}/${badges.length}.`;

    try {
      if (usingWebhook) {
        const webhook = userProfile.n8nWebhookUrl.trim();
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (userProfile.n8nApiHeader.trim()) {
          headers['X-CityPulse-Token'] = userProfile.n8nApiHeader.trim();
        }

        const res = await fetch(webhook, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            query: text,
            activePage,
            language,
            userProfile: {
              fullName: userProfile.fullName,
              roleTitle: userProfile.roleTitle,
              borough: userProfile.borough,
            },
            earnedBadges: earnedBadges.map((b) => b.id),
            openTicketsCount: tickets.length,
          }),
        });

        const raw = await res.text();
        if (!res.ok) {
          throw new Error(`n8n Webhook returned HTTP ${res.status}.`);
        }

        let parsedText = raw;
        try {
          const json = JSON.parse(raw);
          parsedText =
            json.reply ||
            json.output ||
            json.message ||
            json.text ||
            JSON.stringify(json);
        } catch {
          // plain text response
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            text: parsedText || 'Webhook responded with an empty payload.',
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            source: 'n8n-webhook',
          },
        ]);
      } else {
        const liveDataContext = `${CITY_PULSE_ANALYTICS_KNOWLEDGE_BASE}\n\n${buildLiveAiSnapshot()}`;
        const res = await fetch('/api/gemini/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            history: nextHistory.map((m) => ({
              sender: m.sender,
              text: m.text,
            })),
            message: text,
            language,
            useMapsGrounding,
            location: {
              lat: homeBorough.centerLat,
              lng: homeBorough.centerLng,
            },
            contextSummary,
            liveDataContext,
          }),
        });

        const rawBody = await res.text();
        let data: {
          reply?: string;
          mapsGrounded?: boolean;
          mapsNotice?: string;
          groundingLinks?: GroundingLink[];
          error?: string;
        } = {};
        try {
          data = JSON.parse(rawBody);
        } catch {
          throw new Error(`Unexpected server response (HTTP ${res.status}).`);
        }

        if (!res.ok || !data.reply) {
          throw new Error(
            data.error || `Gemini API request failed (HTTP ${res.status}).`
          );
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'assistant',
            text: data.reply!,
            timestamp: new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            source: 'gemini-4-hydrogen',
            mapsGrounded: Boolean(data.mapsGrounded),
            groundingLinks: data.groundingLinks ?? [],
            notice: data.mapsNotice,
          },
        ]);
      }
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Unable to reach City Pulse AI service.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: errMsg,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          source: 'system-error',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const isRtl = language === 'ar';

  return (
    <>
      {/* Floating Trigger Button */}
      <div className={`fixed bottom-5 z-40 ${isRtl ? 'left-5' : 'right-5'}`}>
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            style={{ backgroundColor: 'var(--cp-accent)' }}
            className="inline-flex items-center gap-2.5 px-4 py-3 rounded-lg text-white text-sm font-semibold shadow-lg hover:opacity-95 transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">{t.askCopilot}</span>
          </button>
        )}
      </div>

      {/* Chat Drawer */}
      {open && (
        <aside
          aria-label={language === 'ar' ? 'مساعد سيتي بالس الذكي' : 'City Pulse AI Copilot'}
          className={`fixed bottom-5 z-50 w-[min(430px,calc(100vw-2rem))] h-[570px] flex flex-col rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden ${
            isRtl ? 'left-5' : 'right-5'
          }`}
        >
          <div className="px-4 py-3 bg-[#0F172A] text-white flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>{t.askCopilot}</span>
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                {usingWebhook
                  ? language === 'ar'
                    ? 'وضع n8n Webhook · نقطة ربط مخصصة'
                    : 'n8n Webhook Mode · Custom Endpoint'
                  : language === 'ar'
                  ? '928,384 سجل موثق — أكثر من 900 ألف بلاغ · 4 قطاعات'
                  : '928,384 Verified Records · 4 Municipal Sectors'}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {activeRole !== 'researcher' && (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onNavigate(
                      activeRole === 'official' ? 'official_settings' : 'account'
                    );
                  }}
                  title={
                    activeRole === 'official'
                      ? language === 'ar'
                        ? 'إعدادات الجهة والمساعد الذكي'
                        : 'Agency & Copilot Settings'
                      : language === 'ar'
                      ? 'ملف المواطن والتفضيلات'
                      : 'Citizen Profile & Preferences'
                  }
                  className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    createWelcomeMessage(
                      language,
                      metrics.resolutionRatePct,
                      metrics.avgWaitTimeHrs
                    ),
                  ])
                }
                title={language === 'ar' ? 'إعادة ضبط المحادثة' : 'Reset conversation'}
                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={language === 'ar' ? 'إغلاق المساعد الذكي' : 'Close copilot drawer'}
                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Grounding Toggle */}
          {!usingWebhook && (
            <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-600 dark:text-slate-300 inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                  <span>
                    {language === 'ar'
                      ? 'تضمين بيانات خرائط Google الحية'
                      : 'Google Maps Live Grounding'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setUseMapsGrounding((v) => !v)}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer border ${
                    useMapsGrounding
                      ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                      : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  {useMapsGrounding
                    ? language === 'ar'
                      ? 'مفعّل'
                      : 'ON'
                    : language === 'ar'
                    ? 'متوقف'
                    : 'OFF'}
                </button>
              </div>
            </div>
          )}

          {/* Message Feed */}
          <div ref={scrollRef} className="flex-1 p-4 overflow-y-auto space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] px-3.5 py-2.5 rounded-lg text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-[#0F172A] text-white dark:bg-blue-700 whitespace-pre-line'
                      : m.source === 'system-error'
                      ? 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border border-red-300 dark:border-red-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m.source === 'system-error' && (
                    <div className="flex items-center gap-1 font-semibold mb-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{language === 'ar' ? 'تنبيه الخدمة' : 'Service Notice'}</span>
                    </div>
                  )}

                  {m.sender === 'user' || m.source === 'system-error' ? (
                    m.text
                  ) : (
                    <ChatMarkdown text={m.text} />
                  )}

                  {m.notice && (
                    <div className="mt-2 pt-1.5 border-t border-slate-200 dark:border-slate-700 text-[10px] text-slate-500 dark:text-slate-400">
                      {m.notice}
                    </div>
                  )}

                  {/* Clickable Google Maps Grounding Sources */}
                  {m.groundingLinks && m.groundingLinks.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {language === 'ar' ? 'مصادر خرائط Google' : 'Google Maps Sources'}
                      </div>
                      <div className="flex flex-col gap-1">
                        {m.groundingLinks.map((link) => (
                          <a
                            key={link.uri}
                            href={link.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span className="truncate">{link.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-1 text-[10px] text-slate-400">
                  {m.timestamp} ·{' '}
                  {m.source === 'n8n-webhook'
                    ? 'n8n Webhook'
                    : m.source === 'system-error'
                    ? language === 'ar'
                      ? 'خطأ'
                      : 'Error'
                    : m.mapsGrounded
                    ? language === 'ar'
                      ? 'Gemini 4 · مرتبط بالخرائط'
                      : 'Gemini 4 · Maps Grounded'
                    : 'Gemini 4 · NYC 311'}
                </div>
              </div>
            ))}
            {sending && (
              <div
                role="status"
                aria-live="polite"
                className="max-w-[90%] p-3.5 rounded-lg bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 space-y-2"
              >
                <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0D9488] dark:text-[#38BDF8]" />
                  <span>
                    {language === 'ar'
                      ? 'جاري استشارة مساعد سيتي بالس (Gemini)...'
                      : 'Consulting City Pulse Gemini AI...'}
                  </span>
                </div>
                <div className="space-y-1.5" aria-hidden="true">
                  <div className="h-2.5 w-full rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                  <div className="h-2.5 w-5/6 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                  <div className="h-2.5 w-2/3 rounded bg-slate-200 dark:bg-slate-700 animate-pulse" />
                </div>
              </div>
            )}
          </div>

          {/* 3 Clickable Quick-Prompt Chips Above Chat Input */}
          <div className="px-3 pt-2.5 pb-1.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/80">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPT_CHIPS.map((chip) => {
                const label = language === 'ar' ? chip.labelAr : chip.labelEn;
                const query = language === 'ar' ? chip.queryAr : chip.queryEn;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    disabled={sending}
                    onClick={() => void handleSend(query)}
                    className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#0284C7] dark:hover:border-[#38BDF8] hover:text-[#0284C7] dark:hover:text-[#38BDF8] hover:bg-sky-50/70 dark:hover:bg-slate-800/90 disabled:opacity-50 cursor-pointer transition-colors text-start"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="px-3 pb-3 pt-2 bg-white dark:bg-slate-900 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                language === 'ar'
                  ? 'اسأل عن بلاغات 311، أوقات الاستجابة، أو السلامة...'
                  : 'Ask about 311 trends, agency SLAs, or NYC safety...'
              }
              className="flex-1 px-3 py-2 text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              style={{ backgroundColor: 'var(--cp-accent)' }}
              className="px-3 py-2 rounded-md text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              aria-label={language === 'ar' ? 'إرسال الرسالة' : 'Send message'}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
};
