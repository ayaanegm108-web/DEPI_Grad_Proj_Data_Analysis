import React from 'react';
import {
  CheckCircle2,
  Clock,
  Inbox,
  MapPin,
  Radio,
  X,
  Building2,
  TrendingUp,
  AlertTriangle,
  Truck,
} from 'lucide-react';
import { Language } from '../types';
import { useCityData } from '../context/CityDataContext';
import { TRANSLATIONS } from '../i18n';
import { BOROUGH_DATA } from '../data/nycData';
import { computeTicketSla } from '../utils/slaUtils';

interface LiveAgencyDispatchInboxProps {
  open: boolean;
  onClose: () => void;
  language: Language;
}

export const LiveAgencyDispatchInbox: React.FC<LiveAgencyDispatchInboxProps> = ({
  open,
  onClose,
  language,
}) => {
  const t = TRANSLATIONS[language];
  const isAr = language === 'ar';
  const {
    tickets,
    dispatchInbox,
    unreadDispatchCount,
    acknowledgeDispatch,
    updateTicketStatus,
  } = useCityData();

  if (!open) return null;

  const boroughNameMap = Object.fromEntries(
    BOROUGH_DATA.map((b) => [b.id, isAr ? b.nameAr : b.name])
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.inboxDrawerTitle}
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full bg-white dark:bg-[#0B1220] border-s border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 bg-slate-50 dark:bg-[#0F172A]">
          <div className="flex items-start gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#38BDF8]/15 border border-[#38BDF8]/35 text-[#0284C7] dark:text-[#38BDF8] shrink-0">
              <Inbox className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-white">
                  {t.inboxDrawerTitle}
                </h2>
                {unreadDispatchCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white font-mono-tabular">
                    {unreadDispatchCount} {t.inboxUnreadBadge}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {t.inboxDrawerSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dispatch inbox"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {dispatchInbox.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              {t.inboxEmptyMsg}
            </div>
          ) : (
            dispatchInbox.map((msg) => {
              const isUnread = msg.status === 'unread';
              const severityBadgeClass =
                msg.severity === 'Critical'
                  ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/70'
                  : msg.severity === 'High'
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/70'
                  : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/70';

              const linkedTicket = tickets.find((tk) => tk.id === msg.ticketId);
              const sla = linkedTicket ? computeTicketSla(linkedTicket) : null;
              const slaClass =
                sla?.status === 'breached'
                  ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                  : sla?.status === 'at_risk'
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-[#10B981]';

              return (
                <article
                  key={msg.id}
                  className={`rounded-xl border p-4 space-y-3 transition-all ${
                    isUnread
                      ? 'border-[#38BDF8]/60 dark:border-[#38BDF8]/45 bg-sky-50/40 dark:bg-[#101C30] shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624]/80 opacity-90'
                  }`}
                >
                  {/* Top Meta Row */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono-tabular text-xs font-bold text-[#0284C7] dark:text-[#38BDF8]">
                        {msg.dispatchCode}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold ${severityBadgeClass}`}
                      >
                        {msg.severity}
                      </span>
                      {sla && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-semibold ${slaClass}`}
                        >
                          {sla.status === 'breached' ? (
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                          ) : sla.status === 'resolved' ? (
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                          ) : (
                            <Clock className="w-3 h-3 shrink-0" />
                          )}
                          <span>{isAr ? sla.statusLabelAr : sla.statusLabelEn}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">
                            {isAr ? sla.countdownLabelAr : sla.countdownLabelEn}
                          </span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                        {msg.actionType === 'community_escalation' ? (
                          <TrendingUp className="w-3 h-3 text-amber-500" />
                        ) : (
                          <Radio className="w-3 h-3 text-[#10B981]" />
                        )}
                        <span>
                          {msg.actionType === 'community_escalation'
                            ? `${t.inboxEscalationTag} (${msg.confirmations})`
                            : t.inboxNewReportTag}
                        </span>
                      </span>
                    </div>

                    <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{msg.timestamp}</span>
                    </span>
                  </div>

                  {/* Dispatch Body */}
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-white leading-snug">
                      {msg.title}
                    </h3>
                    <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      <span className="font-semibold">{msg.agencyFull}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#38BDF8]" />
                        <span>
                          {boroughNameMap[msg.borough] ?? msg.borough} · {msg.address}
                        </span>
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                      <span>311 Ref: {msg.ticketId}</span>
                      <span>
                        GPS: {msg.lat.toFixed(4)}, {msg.lng.toFixed(4)}
                      </span>
                      <span>
                        ETA: Est. {Math.max(1, Math.abs(msg.predictedEtaHours))}h
                      </span>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    {isUnread ? (
                      <button
                        type="button"
                        onClick={() => {
                          acknowledgeDispatch(msg.id);
                          updateTicketStatus(msg.ticketId, 'Dispatched');
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>
                          {isAr
                            ? 'توجيه الفريق الميداني (Assign Field Crew)'
                            : 'Assign Field Crew & Mark Dispatched'}
                        </span>
                      </button>
                    ) : (
                      <div className="w-full flex items-center justify-between text-xs text-[#059669] dark:text-[#10B981] font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{t.inboxAcknowledgedBadge}</span>
                        </span>
                        {msg.acknowledgedAt && (
                          <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                            {msg.acknowledgedAt}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
};
