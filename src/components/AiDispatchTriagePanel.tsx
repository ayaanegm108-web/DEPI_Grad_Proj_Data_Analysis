import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CheckCircle2,
  FlaskConical,
  Gauge,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  AiTriageDecision,
  AiTriagePriority,
  BoroughId,
  Language,
} from '../types';
import { BOROUGH_DATA } from '../data/nycData';
import { getDispatchTriageStrings } from '../i18n';

export interface SandboxReportDraft {
  title: string;
  description: string;
  borough: BoroughId;
  address: string;
}

interface AiDispatchTriagePanelProps {
  language: Language;
  totalQueueCount: number;
  decisionsMap: Record<string, AiTriageDecision>;
  isBatchScoring: boolean;
  triageError: string | null;
  activePriorityFilter: AiTriagePriority | 'all';
  onFilterByPriority: (level: AiTriagePriority | 'all') => void;
  onRunBatchTriage: () => void;
  onScoreCustomReport: (draft: SandboxReportDraft) => Promise<AiTriageDecision | null>;
  onAddSandboxToQueue: (draft: SandboxReportDraft, decision: AiTriageDecision) => Promise<void>;
}

export function getPriorityBadgeClasses(level: AiTriagePriority): string {
  switch (level) {
    case 'Critical':
      return 'border-rose-500/45 bg-rose-500/15 text-rose-700 dark:text-rose-300';
    case 'High':
      return 'border-amber-500/45 bg-amber-500/15 text-amber-800 dark:text-amber-300';
    case 'Medium':
      return 'border-sky-500/45 bg-sky-500/15 text-sky-800 dark:text-sky-300';
    case 'Low':
    default:
      return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300';
  }
}

export function getPriorityBarClass(level: AiTriagePriority): string {
  switch (level) {
    case 'Critical':
      return 'bg-rose-500';
    case 'High':
      return 'bg-amber-500';
    case 'Medium':
      return 'bg-sky-500';
    case 'Low':
    default:
      return 'bg-emerald-500';
  }
}

export const AiDispatchTriagePanel: React.FC<AiDispatchTriagePanelProps> = ({
  language,
  totalQueueCount,
  decisionsMap,
  isBatchScoring,
  triageError,
  activePriorityFilter,
  onFilterByPriority,
  onRunBatchTriage,
  onScoreCustomReport,
  onAddSandboxToQueue,
}) => {
  const isAr = language === 'ar';
  const t = getDispatchTriageStrings(language);

  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [draft, setDraft] = useState<SandboxReportDraft>(() => {
    const first = t.samples[0];
    return {
      title: first.title,
      description: first.description,
      borough: first.borough,
      address: first.address,
    };
  });
  const [sandboxScoring, setSandboxScoring] = useState(false);
  const [sandboxDecision, setSandboxDecision] = useState<AiTriageDecision | null>(null);
  const [addingToQueue, setAddingToQueue] = useState(false);

  const decisionsList = Object.values(decisionsMap);
  const scoredCount = decisionsList.length;

  const countsByPriority: Record<AiTriagePriority, number> = {
    Critical: 0,
    High: 0,
    Medium: 0,
    Low: 0,
  };
  let confidenceSum = 0;
  for (const d of decisionsList) {
    countsByPriority[d.priorityLevel] += 1;
    confidenceSum += d.confidenceScore;
  }
  const avgConfidence = scoredCount > 0 ? Math.round(confidenceSum / scoredCount) : null;

  const handleSelectSample = (sample: (typeof t.samples)[number]) => {
    setDraft({
      title: sample.title,
      description: sample.description,
      borough: sample.borough,
      address: sample.address,
    });
    setSandboxDecision(null);
  };

  const handleAnalyzeCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || sandboxScoring) return;
    setSandboxScoring(true);
    try {
      const result = await onScoreCustomReport(draft);
      if (result) {
        setSandboxDecision(result);
      }
    } finally {
      setSandboxScoring(false);
    }
  };

  const handlePushToQueue = async () => {
    if (!sandboxDecision || addingToQueue) return;
    setAddingToQueue(true);
    try {
      await onAddSandboxToQueue(draft, sandboxDecision);
      setSandboxDecision(null);
    } finally {
      setAddingToQueue(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden print:hidden">
      {/* Header Bar */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0B1221] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#10B981]/15 border border-[#10B981]/35 flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-white">
                {t.panelTitle}
              </h2>
              <span className="px-2 py-0.5 rounded border border-sky-500/35 bg-sky-500/10 text-[10px] font-semibold text-sky-700 dark:text-[#38BDF8]">
                {t.engineTag}
              </span>
              {scoredCount > 0 && (
                <span className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#090D16] text-[10px] font-mono-tabular font-semibold text-slate-600 dark:text-slate-300">
                  {t.scoredCountLabel
                    .replace('{scored}', String(scoredCount))
                    .replace('{total}', String(totalQueueCount))}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.panelSubtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isBatchScoring || totalQueueCount === 0}
            onClick={onRunBatchTriage}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed"
          >
            {isBatchScoring ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : scoredCount > 0 ? (
              <RefreshCw className="w-3.5 h-3.5" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>
              {isBatchScoring
                ? t.runningQueueBtn
                : scoredCount > 0
                ? t.rescoreBtn
                : t.runQueueBtn}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSandboxOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              sandboxOpen
                ? 'border-[#38BDF8] bg-sky-500/15 text-[#0284C7] dark:text-[#38BDF8]'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-slate-200 hover:border-[#38BDF8]/60'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>{sandboxOpen ? t.hideSandboxBtn : t.testSampleToggle}</span>
          </button>
        </div>
      </div>

      {/* Real API Error Banner */}
      {triageError && (
        <div
          role="alert"
          className="mx-5 mt-4 p-3 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200 text-xs flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <span className="font-bold me-1.5">{t.errorPrefix}</span>
            <span>{triageError}</span>
          </div>
        </div>
      )}

      {/* Priority Distribution & Quick Filter Strip (Visible once tickets are scored) */}
      {scoredCount > 0 && (
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#0F1624]">
          <div className="flex flex-wrap items-center gap-2">
            {(['Critical', 'High', 'Medium', 'Low'] as AiTriagePriority[]).map((level) => {
              const active = activePriorityFilter === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => onFilterByPriority(active ? 'all' : level)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-all cursor-pointer ${getPriorityBadgeClasses(
                    level
                  )} ${active ? 'ring-2 ring-offset-1 ring-sky-400 dark:ring-offset-[#0F1624]' : 'opacity-90 hover:opacity-100'}`}
                >
                  <span>{t.priorities[level]}</span>
                  <span className="font-mono-tabular font-bold">
                    {countsByPriority[level]}
                  </span>
                </button>
              );
            })}
            {activePriorityFilter !== 'all' && (
              <button
                type="button"
                onClick={() => onFilterByPriority('all')}
                className="text-[11px] font-semibold text-slate-500 hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white underline cursor-pointer px-1"
              >
                {t.filterPriorityAll}
              </button>
            )}
          </div>

          {avgConfidence !== null && (
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <Gauge className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>{t.confidenceLabel}:</span>
              <span className="font-mono-tabular font-bold text-[#0F172A] dark:text-white">
                {avgConfidence}%
              </span>
            </div>
          )}
        </div>
      )}

      {/* Interactive New / Sample Report Sandbox */}
      {sandboxOpen && (
        <div className="p-5 bg-slate-50/60 dark:bg-[#090D16]/70 space-y-4">
          <div>
            <h3 className="text-xs font-bold text-[#0F172A] dark:text-white">
              {t.sandboxTitle}
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {t.sandboxSubtitle}
            </p>
          </div>

          {/* Quick Sample Chips */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {t.samplePresetsLabel}
            </div>
            <div className="flex flex-wrap gap-2">
              {t.samples.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSelectSample(sample)}
                  className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1624] hover:border-[#38BDF8] text-[11px] font-semibold text-[#0F172A] dark:text-slate-200 transition-colors cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <form
              onSubmit={(e) => void handleAnalyzeCustom(e)}
              className="lg:col-span-7 space-y-3"
            >
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {t.customTitleLabel}
                </label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder={t.customTitlePlaceholder}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  {t.customDescLabel}
                </label>
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder={t.customDescPlaceholder}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {t.customBoroughLabel}
                  </label>
                  <select
                    value={draft.borough}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        borough: e.target.value as BoroughId,
                      }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-white"
                  >
                    {BOROUGH_DATA.map((b) => (
                      <option key={b.id} value={b.id}>
                        {isAr ? b.nameAr : b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {t.customAddressLabel}
                  </label>
                  <input
                    type="text"
                    value={draft.address}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, address: e.target.value }))
                    }
                    placeholder={t.customAddressPlaceholder}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={sandboxScoring || !draft.title.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {sandboxScoring ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{sandboxScoring ? t.analyzingReportBtn : t.analyzeReportBtn}</span>
                </button>

                {sandboxDecision && (
                  <button
                    type="button"
                    disabled={addingToQueue}
                    onClick={() => void handlePushToQueue()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-500/45 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-[#10B981] text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {addingToQueue ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>{t.addToQueueBtn}</span>
                  </button>
                )}
              </div>
            </form>

            {/* Decision Preview Card */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] p-4 space-y-3">
              {!sandboxDecision ? (
                <div className="py-6 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
                  <ShieldAlert className="w-6 h-6 mx-auto text-slate-400" />
                  <p>{t.notScoredYet}</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-bold ${getPriorityBadgeClasses(
                        sandboxDecision.priorityLevel
                      )}`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{t.priorities[sandboxDecision.priorityLevel]}</span>
                      <span className="font-mono-tabular">
                        · {sandboxDecision.priorityScore}/100
                      </span>
                    </span>

                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[11px] font-mono-tabular font-bold text-[#0F172A] dark:text-white">
                      <Gauge className="w-3 h-3 text-[#38BDF8]" />
                      <span>
                        {t.confidenceLabel}: {sandboxDecision.confidenceScore}%
                      </span>
                    </span>
                  </div>

                  {/* Score Bar */}
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${getPriorityBarClass(
                        sandboxDecision.priorityLevel
                      )}`}
                      style={{ width: `${Math.max(6, sandboxDecision.priorityScore)}%` }}
                    />
                  </div>

                  {/* Sector & Recommended Dispatch */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800">
                      <div className="text-slate-500 dark:text-slate-400">
                        {t.sectorLabel}
                      </div>
                      <div className="mt-0.5 font-bold text-[#0F172A] dark:text-white">
                        {t.sectors[sandboxDecision.serviceSector]}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800">
                      <div className="text-slate-500 dark:text-slate-400">
                        {t.recommendedActionLabel}
                      </div>
                      <div className="mt-0.5 font-bold text-[#059669] dark:text-[#10B981] flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{sandboxDecision.recommendedUnit}</span>
                      </div>
                    </div>
                  </div>

                  {/* Calibrated Risk Signals */}
                  <div className="grid grid-cols-3 gap-2 text-[10px] font-mono-tabular">
                    <div className="px-2 py-1.5 rounded bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 text-center">
                      <div className="text-slate-500 dark:text-slate-400 truncate">
                        {t.signalSafety}
                      </div>
                      <div className="font-bold text-[#0F172A] dark:text-white mt-0.5">
                        {sandboxDecision.signals.lifeSafetyRisk}%
                      </div>
                    </div>
                    <div className="px-2 py-1.5 rounded bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 text-center">
                      <div className="text-slate-500 dark:text-slate-400 truncate">
                        {t.signalOutage}
                      </div>
                      <div className="font-bold text-[#0F172A] dark:text-white mt-0.5">
                        {sandboxDecision.signals.infrastructureOutage}%
                      </div>
                    </div>
                    <div className="px-2 py-1.5 rounded bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 text-center">
                      <div className="text-slate-500 dark:text-slate-400 truncate">
                        {t.signalCommunity}
                      </div>
                      <div className="font-bold text-[#0F172A] dark:text-white mt-0.5">
                        {sandboxDecision.signals.communityImpact}%
                      </div>
                    </div>
                  </div>

                  {/* 1-Line Rationale */}
                  <div className="p-2.5 rounded-lg border border-sky-500/25 bg-sky-500/5 text-[11px] text-slate-700 dark:text-slate-200 flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold me-1">{t.rationaleLabel}:</span>
                      <span>{sandboxDecision.rationale}</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
