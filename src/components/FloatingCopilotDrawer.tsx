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

function createWelcomeMessage(
  language: Language,
  totalRequests: number,
  resolutionRatePct: number,
  avgWaitTimeHrs: number
): ExtendedChatMessage {
  return {
    id: 'welcome-msg',
    sender: 'assistant',
    text:
      language === 'ar'
        ? `مرحباً بك في "اسأل سيتي بالس" (Gemini AI). أنا متصل مباشرة ببيانات NYC 311 الحية (${totalRequests.toLocaleString()} طلب · نسبة الحل ${resolutionRatePct.toFixed(1)}% · متوسط الانتظار ${avgWaitTimeHrs.toFixed(2)} ساعة) ويمكنني متابعة أحدث بلاغ قمت بتقديمه فوراً.`
        : `Welcome to Ask City Pulse (Gemini AI). I am grounded in our live NYC 311 analytics engine (${totalRequests.toLocaleString()} total requests · ${resolutionRatePct.toFixed(1)}% resolution rate · ${avgWaitTimeHrs.toFixed(2)} hrs avg wait) and can look up your newly submitted Ticket IDs in real time.`,
    timestamp: 'Now',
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
  const { metrics, latestSubmittedTicket, buildLiveAiSnapshot } = useCityData();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [useMapsGrounding, setUseMapsGrounding] = useState(false);
  const [messages, setMessages] = useState<ExtendedChatMessage[]>(() => [
    createWelcomeMessage(
      language,
      metrics.totalRequests,
      metrics.resolutionRatePct,
      metrics.avgWaitTimeHrs
    ),
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep welcome message language and live KPI totals in sync
  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome-msg'
          ? createWelcomeMessage(
              language,
              metrics.totalRequests,
              metrics.resolutionRatePct,
              metrics.avgWaitTimeHrs
            )
          : m
      )
    );
  }, [language, metrics.totalRequests, metrics.resolutionRatePct, metrics.avgWaitTimeHrs]);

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
        const liveDataContext = buildLiveAiSnapshot();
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
          aria-label="City Pulse AI Copilot"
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
                  ? 'n8n Webhook Mode · Custom Endpoint'
                  : `Gemini AI · ${metrics.totalRequests.toLocaleString()} Live NYC 311 Records`}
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
                      ? 'Agency & Copilot Settings'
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
                      metrics.totalRequests,
                      metrics.resolutionRatePct,
                      metrics.avgWaitTimeHrs
                    ),
                  ])
                }
                title="Reset conversation"
                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close copilot drawer"
                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Grounding Toggle & Quick Prompts */}
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
            {!usingWebhook && (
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
            )}

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {[
                {
                  label:
                    language === 'ar'
                      ? 'ما أكثر الشكاوى تسجيلاً؟'
                      : 'Top reported issues?',
                  query:
                    language === 'ar'
                      ? 'ما أكثر الشكاوى تسجيلاً وقطاعات الخدمة في بيانات سيتي بالس؟'
                      : 'What are the top reported NYC 311 issues and service sectors?',
                },
                {
                  label:
                    language === 'ar'
                      ? 'ما متوسط وقت الانتظار؟'
                      : 'Average wait time?',
                  query:
                    language === 'ar'
                      ? 'ما متوسط وقت الانتظار ونسبة الإغلاق وساعات الذروة عبر الأحياء؟'
                      : 'What is the average wait time, resolution rate, and peak reporting hours?',
                },
                activeRole === 'researcher'
                  ? {
                      label:
                        language === 'ar'
                          ? 'ارتباط مؤشر العدالة'
                          : 'Equity index correlation?',
                      query:
                        language === 'ar'
                          ? 'اشرح العلاقة الإحصائية بين مؤشر العدالة ووقت الاستجابة عبر أحياء نيويورك الخمسة ومخطط Star Schema.'
                          : 'Explain the statistical correlation between the Equity Index and resolution wait times across the five NYC boroughs and the Star Schema dataset.',
                    }
                  : {
                      label:
                        language === 'ar'
                          ? 'تحقق من أحدث بلاغ لي'
                          : 'Check my latest ticket',
                      query: latestSubmittedTicket?.isUserSubmitted
                        ? language === 'ar'
                          ? `تحقق من حالة أحدث بلاغ قمت بتقديمه (${latestSubmittedTicket.id}).`
                          : `Check the status and details of my latest submitted ticket (${latestSubmittedTicket.id}).`
                        : language === 'ar'
                        ? 'تحقق من أحدث بلاغ في سجل البلاغات المباشر.'
                        : 'Check my latest ticket in the live City Pulse queue.',
                    },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={sending}
                  onClick={() => void handleSend(chip.query)}
                  className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#38BDF8]/60 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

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
                      <span>Service Notice</span>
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
                        Google Maps Sources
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
                    ? 'Error'
                    : m.mapsGrounded
                    ? 'Gemini 4 · Maps Grounded'
                    : 'Gemini 4 · NYC 311'}
                </div>
              </div>
            ))}
            {sending && (
              <div className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>
                  {language === 'ar'
                    ? 'جاري استشارة مساعد سيتي بالس (Gemini)...'
                    : 'Consulting City Pulse Gemini AI...'}
                </span>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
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
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
};
