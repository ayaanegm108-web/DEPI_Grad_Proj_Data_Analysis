import React from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  CloudCheck,
  Loader2,
  LogIn,
  MapPin,
  Trash2,
} from 'lucide-react';
import { CivicTicket, Language } from '../types';
import { BOROUGH_DATA } from '../data/nycData';
import {
  getFirebaseAuthStrings,
  localizeSeverity,
  localizeStatus,
} from '../i18n';
import { useFirebase } from '../context/FirebaseContext';

interface MySavedReportsPanelProps {
  language: Language;
  liveTickets: CivicTicket[];
}

export const MySavedReportsPanel: React.FC<MySavedReportsPanelProps> = ({
  language,
  liveTickets,
}) => {
  const isAr = language === 'ar';
  const t = getFirebaseAuthStrings(language);
  const {
    user,
    authBusy,
    savedReports,
    signInWithGoogle,
    deleteSavedReport,
  } = useFirebase();

  const boroughNameMap = Object.fromEntries(
    BOROUGH_DATA.map((b) => [b.id, isAr ? b.nameAr : b.name])
  );

  const liveStatusByTicketId = Object.fromEntries(
    liveTickets.map((tk) => [tk.id, { status: tk.status, agency: tk.agency }])
  );

  return (
    <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CloudCheck className="w-4 h-4 text-[#10B981] shrink-0" />
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white truncate">
              {t.myReportsTitle}
            </h3>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {t.myReportsSubtitle}
          </p>
        </div>

        {user && (
          <span className="px-2 py-0.5 rounded border border-emerald-500/35 bg-emerald-500/10 text-[11px] font-mono-tabular font-semibold text-emerald-700 dark:text-[#10B981] whitespace-nowrap shrink-0">
            {t.myReportsCountBadge.replace('{count}', String(savedReports.length))}
          </span>
        )}
      </div>

      {!user ? (
        <div className="p-4 space-y-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#0F172A] dark:text-white">
              {t.myReportsGuestTitle}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.myReportsGuestBody}
            </p>
          </div>
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {authBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LogIn className="w-3.5 h-3.5" />
            )}
            <span>{authBusy ? t.signingInBtn : t.signInGoogleBtn}</span>
          </button>
        </div>
      ) : savedReports.length === 0 ? (
        <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
          {t.myReportsEmpty}
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-[340px] overflow-y-auto">
          {savedReports.map((rep) => {
            const liveInfo = liveStatusByTicketId[rep.ticketId];
            const effectiveStatus = liveInfo?.status ?? rep.status;
            const effectiveAgency = liveInfo?.agency ?? rep.agency;
            const statusClass =
              effectiveStatus === 'Resolved'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-[#10B981]'
                : effectiveStatus === 'Dispatched' ||
                  effectiveStatus === 'In Progress'
                ? 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-[#38BDF8]'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300';

            return (
              <div
                key={rep.id}
                className="p-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-mono-tabular font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                        {rep.ticketId}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold ${statusClass}`}
                      >
                        {effectiveStatus === 'Resolved' ? (
                          <CheckCircle2 className="w-2.5 h-2.5" />
                        ) : (
                          <Clock className="w-2.5 h-2.5" />
                        )}
                        <span>{localizeStatus(effectiveStatus, language)}</span>
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {localizeSeverity(rep.severity, language)}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#0F172A] dark:text-white leading-snug">
                      {rep.title}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void deleteSavedReport(rep.id)}
                    title={t.myReportsDeleteBtn}
                    aria-label={t.myReportsDeleteBtn}
                    className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {boroughNameMap[rep.borough] ?? rep.borough} · {rep.address}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-600 dark:text-slate-300">
                    <Building2 className="w-3 h-3 shrink-0" />
                    <span>{effectiveAgency}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
