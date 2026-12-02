import React, { useEffect } from 'react';
import { CheckCircle2, Globe, Lock, Play, RotateCcw, Star, Volume2, VolumeX } from 'lucide-react';
import { BadgeId, Language, MissionId, SaveData } from './types';
import { TRANSLATIONS } from './translations';
import { AcademyCrestSvg, CivicBadgeSvg } from './CivicIcons';

interface TitleScreenProps {
  lang: Language;
  muted: boolean;
  saveData: SaveData;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onStartMission: (missionId: MissionId) => void;
  onResetSave: () => void;
}

const LEVEL_BADGE_MAP: Record<MissionId, BadgeId> = {
  1: 'peacekeeper',
  2: 'sanitation_watch',
  3: 'parking_enforcer',
  4: 'dot_road_crew',
  5: 'housing_advocate',
  6: 'gas_guardian',
  7: 'grid_guardian',
  8: 'park_steward',
  9: 'tlc_inspector',
  10: 'dep_sentinel',
  11: 'dob_watchdog',
  12: 'master_responder',
};

const MISSION_IDS: MissionId[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  lang,
  muted,
  saveData,
  onToggleLang,
  onToggleMute,
  onStartMission,
  onResetSave,
}) => {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const completedCount = saveData.completedLevels.length;
  const pct = Math.round((completedCount / 12) * 100);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStartMission(saveData.unlockedLevel);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStartMission, saveData.unlockedLevel]);

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 pointer-events-none"
      style={{
        background:
          'linear-gradient(180deg, rgba(10,16,28,0.68) 0%, rgba(10,16,28,0.18) 38%, rgba(10,16,28,0.82) 100%)',
      }}
    >
      {/* Top Header Bar */}
      <div className="flex items-start justify-between gap-3 pointer-events-auto">
        <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-slate-950/75 px-4 py-2.5 backdrop-blur-md shadow-xl">
          <AcademyCrestSvg className="w-10 h-10 shrink-0" />
          <div>
            <h1 className="text-base sm:text-xl font-black tracking-tight text-white leading-tight">
              {t.appTitle}
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-300">{t.appSubtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLang}
            className="flex items-center gap-1.5 rounded-xl border border-white/20 bg-slate-950/75 px-3 py-2 text-xs font-bold text-white hover:bg-slate-900 backdrop-blur-md transition cursor-pointer"
          >
            <Globe className="w-4 h-4 text-sky-400" />
            <span>{lang === 'en' ? 'عربي' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.unmute : t.mute}
            className="flex items-center justify-center rounded-xl border border-white/20 bg-slate-950/75 p-2 text-white hover:bg-slate-900 backdrop-blur-md transition cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </div>

      {/* Bottom Sequential 12-Level NYC Borough Map */}
      <div className="w-full max-w-5xl mx-auto rounded-2xl border border-white/15 bg-slate-950/82 p-4 sm:p-5 backdrop-blur-md shadow-2xl pointer-events-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              {t.levelMapTitle}
            </div>
            <div className="flex items-center gap-3 mt-1">
              <div className="w-40 h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-200 tabular-nums">
                {completedCount}/12 ({pct}%) · {t.totalScoreLabel}:{' '}
                <span className="text-amber-400">{saveData.totalScore}</span>
              </span>
            </div>
          </div>

          {completedCount > 0 && (
            <button
              type="button"
              onClick={onResetSave}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:bg-rose-500/20 hover:text-rose-200 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.resetProgress}</span>
            </button>
          )}
        </div>

        {/* 12-Level Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-[34vh] overflow-y-auto pr-1">
          {MISSION_IDS.map((id) => {
            const meta = t.missions[id];
            const unlocked = id <= saveData.unlockedLevel;
            const completed = saveData.completedLevels.includes(id);
            const stars = saveData.stars[id] || 0;
            const badgeId = LEVEL_BADGE_MAP[id];
            const isCurrent = id === saveData.unlockedLevel;

            return (
              <button
                key={id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onStartMission(id)}
                className={`group relative flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                  unlocked
                    ? isCurrent
                      ? 'border-amber-400/75 bg-amber-500/15 hover:bg-amber-500/25 cursor-pointer'
                      : 'border-white/15 bg-white/6 hover:bg-white/12 cursor-pointer'
                    : 'border-white/8 bg-slate-900/55 opacity-55 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-black tracking-wider text-sky-300">
                    {t.levelLabel} {String(id).padStart(2, '0')} · {meta.agencyCode}
                  </span>
                  {!unlocked ? (
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                  ) : completed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <CivicBadgeSvg badgeId={badgeId} className="w-5 h-5" />
                  )}
                </div>

                <div className="mt-1 text-xs font-bold text-white leading-snug line-clamp-2">
                  {meta.title}
                </div>

                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-[10px] text-slate-300">{meta.borough}</span>
                  {completed ? (
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-3 h-3 ${
                            s <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                          }`}
                        />
                      ))}
                    </div>
                  ) : !unlocked ? (
                    <span className="text-[9px] font-bold uppercase text-slate-400">
                      {t.lockedLabel}
                    </span>
                  ) : (
                    <span className="text-[9px] font-black uppercase text-amber-300">
                      PLAY
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom Action Bar */}
        <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-slate-300">{t.controlHint}</span>
          <button
            type="button"
            onClick={() => onStartMission(saveData.unlockedLevel)}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400 shadow-lg shadow-amber-500/20 transition cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>
              {completedCount === 0
                ? t.startAcademy
                : `${t.continueAcademy} ${String(saveData.unlockedLevel).padStart(2, '0')}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
