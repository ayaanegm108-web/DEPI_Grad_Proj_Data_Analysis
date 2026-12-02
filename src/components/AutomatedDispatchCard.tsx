import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Radio,
  Send,
  ShieldCheck,
  MapPin,
  Clock,
  X,
} from 'lucide-react';
import { DispatchInboxMessage, Language } from '../types';
import { TRANSLATIONS } from '../i18n';

interface AutomatedDispatchCardProps {
  dispatch: DispatchInboxMessage;
  language: Language;
  onClose?: () => void;
}

export const AutomatedDispatchCard: React.FC<AutomatedDispatchCardProps> = ({
  dispatch,
  language,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  // 2-second 3-stage animation: step 1 (0ms) -> step 2 (650ms) -> step 3 (1350ms) -> complete (1950ms)
  const [stage, setStage] = useState<1 | 2 | 3 | 4>(1);

  useEffect(() => {
    setStage(1);
    const t1 = window.setTimeout(() => setStage(2), 650);
    const t2 = window.setTimeout(() => setStage(3), 1350);
    const t3 = window.setTimeout(() => setStage(4), 1950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [dispatch.id]);

  const progressPct =
    stage === 1 ? 28 : stage === 2 ? 62 : stage === 3 ? 88 : 100;

  const steps = [
    {
      num: 1,
      label: t.dispatchStep1,
      detail: `${dispatch.severity} · ${dispatch.borough.replace('_', ' ').toUpperCase()}`,
      done: stage >= 2,
      active: stage === 1,
    },
    {
      num: 2,
      label: `${t.dispatchStep2Prefix} ${dispatch.agency}`,
      detail: dispatch.agencyFull,
      done: stage >= 3,
      active: stage === 2,
    },
    {
      num: 3,
      label: t.dispatchStep3,
      detail: `${dispatch.dispatchCode} · ${dispatch.timestamp}`,
      done: stage >= 4,
      active: stage === 3,
    },
  ];

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-emerald-400/50 dark:border-emerald-500/40 bg-emerald-50/70 dark:bg-[#0B1726] p-4 sm:p-5 space-y-4 shadow-md"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#10B981]/15 border border-[#10B981]/40 text-[#059669] dark:text-[#10B981] shrink-0">
            {stage < 4 ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </span>
          <div>
            <div className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white flex items-center gap-2 flex-wrap">
              <span>{t.dispatchConfirmTitle}</span>
              <span className="font-mono-tabular text-[11px] px-2 py-0.5 rounded bg-[#0F172A] dark:bg-[#10B981]/20 text-[#38BDF8] dark:text-[#10B981] border border-slate-700 dark:border-[#10B981]/40">
                {dispatch.dispatchCode}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
              {t.dispatchDeliveredNote}
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss dispatch confirmation"
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Smooth 2-second Progress Bar */}
      <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#38BDF8] transition-all duration-500 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* 3 Animated Pipeline Stages */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {steps.map((s) => (
          <div
            key={s.num}
            className={`p-3 rounded-lg border transition-all duration-300 ${
              s.done
                ? 'border-emerald-300 dark:border-emerald-700/70 bg-white dark:bg-[#0F1F2E]'
                : s.active
                ? 'border-sky-400/70 dark:border-[#38BDF8]/60 bg-white/90 dark:bg-[#102033]'
                : 'border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-[#090D16]/50 opacity-55'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-white">
              {s.done ? (
                <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              ) : s.active ? (
                <Loader2 className="w-4 h-4 text-[#38BDF8] animate-spin shrink-0" />
              ) : (
                <Radio className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
              <span className="truncate">
                ({s.num}) {s.label}
              </span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {s.detail}
            </div>
          </div>
        ))}
      </div>

      {/* Official Dispatch Metadata Footer */}
      <div className="pt-2.5 border-t border-emerald-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-600 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
            <span>
              {dispatch.ticketId} · {dispatch.severity}
            </span>
          </span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>
              {dispatch.lat.toFixed(4)}, {dispatch.lng.toFixed(4)}
            </span>
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
          <Clock className="w-3.5 h-3.5" />
          <span>{dispatch.timestamp}</span>
        </span>
      </div>
    </div>
  );
};
