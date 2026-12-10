import React, { useState } from 'react';
import {
  Bookmark,
  Building2,
  Filter,
  Loader2,
  LogIn,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Language } from '../types';
import { BOROUGH_DATA } from '../data/nycData';
import {
  getDispatchTriageStrings,
  getFirebaseAuthStrings,
  localizeStatus,
} from '../i18n';
import {
  SavedFilterPresetDoc,
  useFirebase,
} from '../context/FirebaseContext';
import { getPriorityBadgeClasses } from './AiDispatchTriagePanel';

interface SavedWatchlistPresetsPanelProps {
  language: Language;
  scope: 'official_dispatch' | 'researcher_trends';
  showWatchlist?: boolean;
  onInspectTicket?: (ticketId: string) => void;
  onApplyPreset: (preset: SavedFilterPresetDoc) => void;
  onSaveCurrentPreset: (name: string) => Promise<boolean>;
  onToast?: (msg: string) => void;
}

export const SavedWatchlistPresetsPanel: React.FC<
  SavedWatchlistPresetsPanelProps
> = ({
  language,
  scope,
  showWatchlist = true,
  onInspectTicket,
  onApplyPreset,
  onSaveCurrentPreset,
  onToast,
}) => {
  const isAr = language === 'ar';
  const authStrings = getFirebaseAuthStrings(language);
  const triageStrings = getDispatchTriageStrings(language);
  const {
    user,
    authBusy,
    bookmarkedTickets,
    filterPresets,
    signInWithGoogle,
    toggleTicketBookmark,
    deleteFilterPreset,
  } = useFirebase();

  const [presetName, setPresetName] = useState('');
  const [savingPreset, setSavingPreset] = useState(false);

  const scopedPresets = filterPresets.filter((p) => p.scope === scope);
  const boroughNameMap = Object.fromEntries(
    BOROUGH_DATA.map((b) => [b.id, isAr ? b.nameAr : b.name])
  );

  const handleCreatePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed || savingPreset) return;
    setSavingPreset(true);
    try {
      const ok = await onSaveCurrentPreset(trimmed);
      if (ok) {
        setPresetName('');
        onToast?.(authStrings.presetSavedToast.replace('{name}', trimmed));
      }
    } finally {
      setSavingPreset(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] overflow-hidden print:hidden">
      <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-[#0B1221] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {showWatchlist ? (
            <Bookmark className="w-4 h-4 text-amber-500 shrink-0" />
          ) : (
            <Filter className="w-4 h-4 text-[#38BDF8] shrink-0" />
          )}
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white">
              {showWatchlist ? authStrings.watchlistTitle : authStrings.presetsTitle}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {showWatchlist
                ? authStrings.watchlistSubtitle
                : authStrings.presetsSubtitle}
            </p>
          </div>
        </div>

        {!user && (
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#10B981] hover:bg-[#059669] text-[#06130E] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {authBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LogIn className="w-3.5 h-3.5" />
            )}
            <span>
              {authBusy ? authStrings.signingInBtn : authStrings.signInGoogleBtn}
            </span>
          </button>
        )}
      </div>

      {!user ? (
        <div className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
          {showWatchlist ? authStrings.watchlistGuestHint : authStrings.presetsGuestHint}
        </div>
      ) : (
        <div className="p-5 space-y-4">
          {/* Saved Filter Presets Bar */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-white">
                <Filter className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{authStrings.presetsTitle}</span>
                <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono-tabular text-slate-600 dark:text-slate-300">
                  {scopedPresets.length}
                </span>
              </div>

              <form
                onSubmit={(e) => void handleCreatePreset(e)}
                className="flex items-center gap-2 w-full sm:w-auto"
              >
                <input
                  type="text"
                  maxLength={80}
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder={authStrings.presetNamePlaceholder}
                  className="flex-1 sm:w-60 px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={!presetName.trim() || savingPreset}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {savingPreset ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>{authStrings.savePresetBtn}</span>
                </button>
              </form>
            </div>

            {scopedPresets.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {authStrings.presetsEmpty}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {scopedPresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="inline-flex items-center rounded-md border border-sky-500/35 bg-sky-500/10 text-xs overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onApplyPreset(preset);
                        onToast?.(
                          authStrings.presetAppliedToast.replace('{name}', preset.name)
                        );
                      }}
                      className="px-2.5 py-1 font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-sky-500/15 transition-colors cursor-pointer"
                    >
                      {preset.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void deleteFilterPreset(preset.id);
                        onToast?.(
                          authStrings.presetDeletedToast.replace('{name}', preset.name)
                        );
                      }}
                      aria-label={authStrings.deletePresetAria}
                      className="px-1.5 py-1 text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer border-s border-sky-500/25"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bookmarked High-Priority Tickets Watchlist */}
          {showWatchlist && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A] dark:text-white">
                <Bookmark className="w-3.5 h-3.5 text-amber-500" />
                <span>{authStrings.bookmarkedBtn}</span>
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-[10px] font-mono-tabular text-amber-700 dark:text-amber-300">
                  {bookmarkedTickets.length}
                </span>
              </div>

              {bookmarkedTickets.length === 0 ? (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {authStrings.watchlistEmpty}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                  {bookmarkedTickets.map((bm) => (
                    <div
                      key={bm.id}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16] flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono-tabular font-semibold text-[#0284C7] dark:text-[#38BDF8] truncate">
                            {bm.ticketId}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-bold shrink-0 ${getPriorityBadgeClasses(
                              bm.priorityLevel
                            )}`}
                          >
                            <span>{triageStrings.priorities[bm.priorityLevel]}</span>
                            <span className="font-mono-tabular">· {bm.priorityScore}</span>
                          </span>
                        </div>
                        <div className="text-xs font-bold text-[#0F172A] dark:text-white line-clamp-1">
                          {bm.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>{boroughNameMap[bm.borough] ?? bm.borough}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3 h-3" />
                            <span>{bm.agency}</span>
                          </span>
                          <span>·</span>
                          <span>{localizeStatus(bm.status, language)}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-800/80">
                        {onInspectTicket ? (
                          <button
                            type="button"
                            onClick={() => onInspectTicket(bm.ticketId)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" />
                            <span>{authStrings.inspectTicketBtn}</span>
                          </button>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            void toggleTicketBookmark({
                              ticketId: bm.ticketId,
                              title: bm.title,
                              borough: bm.borough,
                              address: bm.address,
                              priorityLevel: bm.priorityLevel,
                              priorityScore: bm.priorityScore,
                              agency: bm.agency,
                              status: bm.status,
                              savedRole: bm.savedRole,
                            });
                            onToast?.(
                              authStrings.bookmarkRemovedToast.replace(
                                '{ticketId}',
                                bm.ticketId
                              )
                            );
                          }}
                          aria-label={authStrings.removeBookmarkAria}
                          className="p-1 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
