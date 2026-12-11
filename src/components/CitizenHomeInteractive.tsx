import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  MapPin,
  Search,
  Building2,
} from 'lucide-react';
import {
  BoroughId,
  BoroughMetrics,
  CivicTicket,
  Language,
} from '../types';
import { getCitizenHomeStrings } from '../i18nCitizenHome';
import { localizeStatus } from '../i18n';

export type CitizenSectorKey = 'water' | 'housing' | 'roads' | 'health';

interface CitizenTicketTrackerCardProps {
  language: Language;
  tickets: CivicTicket[];
  boroughs: BoroughMetrics[];
  boroughNameMap: Record<string, string>;
  selectedBorough: BoroughId | 'all';
  onSelectBorough: (borough: BoroughId | 'all') => void;
  trackedTicketId: string;
  onTrackedTicketIdChange: (value: string) => void;
  onInspectTicketOnMap: (ticket: CivicTicket) => void;
}

function getStatusStepIndex(status: CivicTicket['status']): number {
  switch (status) {
    case 'Resolved':
      return 3;
    case 'Dispatched':
    case 'In Progress':
      return 2;
    case 'Triaged':
    case 'Pending Review':
      return 1;
    default:
      return 0;
  }
}

export const CitizenTicketTrackerCard: React.FC<CitizenTicketTrackerCardProps> = ({
  language,
  tickets,
  boroughs,
  boroughNameMap,
  selectedBorough,
  onSelectBorough,
  trackedTicketId,
  onTrackedTicketIdChange,
  onInspectTicketOnMap,
}) => {
  const s = getCitizenHomeStrings(language);
  const isAr = language === 'ar';

  const scopedTickets = useMemo(
    () =>
      selectedBorough === 'all'
        ? tickets
        : tickets.filter((tk) => tk.borough === selectedBorough),
    [tickets, selectedBorough]
  );

  const [queryInput, setQueryInput] = useState<string>(
    trackedTicketId || scopedTickets[0]?.id || ''
  );

  useEffect(() => {
    if (trackedTicketId) {
      setQueryInput(trackedTicketId);
    }
  }, [trackedTicketId]);

  const matchedTicket = useMemo(() => {
    const q = (queryInput || trackedTicketId).trim().toLowerCase();
    if (!q) return scopedTickets[0] ?? null;
    return (
      scopedTickets.find((tk) => tk.id.toLowerCase() === q) ??
      scopedTickets.find(
        (tk) =>
          tk.id.toLowerCase().includes(q) ||
          tk.address.toLowerCase().includes(q) ||
          tk.title.toLowerCase().includes(q) ||
          tk.agency.toLowerCase().includes(q)
      ) ??
      tickets.find((tk) => tk.id.toLowerCase() === q) ??
      null
    );
  }, [queryInput, trackedTicketId, scopedTickets, tickets]);

  const recentSamples = useMemo(() => scopedTickets.slice(0, 3), [scopedTickets]);
  const activeStep = matchedTicket ? getStatusStepIndex(matchedTicket.status) : 0;

  const steps = [
    s.trackerStepSubmitted,
    s.trackerStepTriaged,
    s.trackerStepDispatched,
    s.trackerStepResolved,
  ];

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0A192E] p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
      <div className="space-y-4">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
            {s.trackerTitle}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {s.trackerSubtitle}
          </p>
        </div>

        {/* Consistent 5-Borough Filter Buttons inside Tracker */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onSelectBorough('all');
              setQueryInput('');
              onTrackedTicketIdChange('');
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
              selectedBorough === 'all'
                ? 'bg-[#0FAB7D] text-[#031410] font-bold'
                : 'bg-slate-100 dark:bg-[#061324] text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            {s.allBoroughsFilter}
          </button>
          {boroughs.map((b) => {
            const active = selectedBorough === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  onSelectBorough(b.id);
                  setQueryInput('');
                  onTrackedTicketIdChange('');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0FAB7D] text-[#031410] font-bold'
                    : 'bg-slate-100 dark:bg-[#061324] text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {isAr ? b.nameAr : b.name}
              </button>
            );
          })}
        </div>

        {/* Lookup Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onTrackedTicketIdChange(queryInput.trim());
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => {
                setQueryInput(e.target.value);
                onTrackedTicketIdChange(e.target.value);
              }}
              placeholder={s.trackerPlaceholder}
              className="w-full ps-9 pe-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-[#061121] text-xs text-[#0F172A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0FAB7D]"
            />
          </div>
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg bg-[#0FAB7D] hover:bg-[#0D966D] text-xs font-bold text-[#041410] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            {s.trackerSearchBtn}
          </button>
        </form>

        {/* Quick-select live NYC ticket IDs */}
        {recentSamples.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-500 dark:text-slate-400 me-1">
              {s.trackerRecentLabel}
            </span>
            {recentSamples.map((tk) => {
              const isSelected = matchedTicket?.id === tk.id;
              return (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => {
                    setQueryInput(tk.id);
                    onTrackedTicketIdChange(tk.id);
                  }}
                  className={`px-2 py-0.5 rounded font-mono-tabular transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0FAB7D]/15 text-[#059669] dark:text-[#10B981] font-semibold'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  {tk.id}
                </button>
              );
            })}
          </div>
        )}

        {/* Matched Ticket Result & Timeline */}
        {matchedTicket ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#071120] p-4 space-y-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-mono-tabular">
                <span className="font-bold text-[#0284C7] dark:text-[#38BDF8]">
                  {matchedTicket.id}
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="font-semibold text-[#059669] dark:text-[#10B981]">
                  {localizeStatus(matchedTicket.status, language)}
                </span>
              </div>
              <div className="text-sm font-semibold text-[#0F172A] dark:text-white mt-1 line-clamp-2">
                {matchedTicket.title}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {matchedTicket.address}
              </div>
            </div>

            {/* 4-Step Progress Bar */}
            <div className="grid grid-cols-4 gap-1.5">
              {steps.map((label, idx) => {
                const done = idx <= activeStep;
                return (
                  <div key={label} className="space-y-1">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        done
                          ? 'bg-[#0FAB7D]'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                    <span
                      className={`block text-[10px] truncate ${
                        done
                          ? 'font-semibold text-[#0F172A] dark:text-slate-200'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800/90 text-xs">
              <div className="flex items-center gap-1.5 min-w-0 text-slate-600 dark:text-slate-300">
                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{matchedTicket.agency}</span>
              </div>
              <div className="flex items-center gap-1.5 min-w-0 text-slate-600 dark:text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  {boroughNameMap[matchedTicket.borough] ?? matchedTicket.borough}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-xs text-slate-500 dark:text-slate-400">
            {s.trackerNotFound}
          </div>
        )}
      </div>

      {matchedTicket && (
        <button
          type="button"
          onClick={() => onInspectTicketOnMap(matchedTicket)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700/90 hover:border-[#0FAB7D]/60 bg-slate-50 dark:bg-[#071120] hover:bg-slate-100 dark:hover:bg-slate-800/60 text-xs font-semibold text-[#0F172A] dark:text-slate-100 transition-colors cursor-pointer"
        >
          <MapPin className="w-3.5 h-3.5 text-[#0FAB7D]" />
          <span>{s.trackerViewMapBtn}</span>
          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
        </button>
      )}
    </div>
  );
};
