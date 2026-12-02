import React from 'react';
import { Award, Map, Play, RotateCcw, ShieldAlert, Star } from 'lucide-react';
import { BadgeId, GamePhase, Language, MissionId, MissionResult } from './types';
import { TRANSLATIONS } from './translations';
import { CivicBadgeSvg } from './CivicIcons';

interface ModalsProps {
  phase: GamePhase;
  missionId: MissionId;
  lang: Language;
  result: MissionResult | null;
  earnedBadges: BadgeId[];
  onResume: () => void;
  onRestart: () => void;
  onNextMission: () => void;
  onReturnTitle: () => void;
}

export const Modals: React.FC<ModalsProps> = ({
  phase,
  missionId,
  lang,
  result,
  onResume,
  onRestart,
  onNextMission,
  onReturnTitle,
}) => {
  if (phase !== 'paused' && phase !== 'mission_complete' && phase !== 'game_over') {
    return null;
  }

  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const missionMeta = t.missions[missionId];

  if (phase === 'paused') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm px-4"
      >
        <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-950/92 p-6 text-white shadow-2xl">
          <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
            {t.missionLabel} {String(missionId).padStart(2, '0')}/12 · {missionMeta.borough}
          </div>
          <h2 className="mt-1 text-xl font-black tracking-tight">{t.pausedTitle}</h2>
          <p className="mt-1 text-xs text-slate-300 leading-relaxed">{t.pausedSubtitle}</p>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-black text-slate-950 hover:bg-amber-400 transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {t.resumeBtn}
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/8 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/15 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t.restartBtn}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/10 transition cursor-pointer"
            >
              <Map className="w-4 h-4" />
              {t.returnMapBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'game_over') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm px-4"
      >
        <div className="w-full max-w-md rounded-2xl border border-rose-500/45 bg-slate-950/95 p-6 text-white shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                {missionMeta.agencyCode} · {missionMeta.borough}
              </div>
              <h2 className="text-xl font-black tracking-tight">{t.gameOverTitle}</h2>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-300 leading-relaxed">{t.gameOverSubtitle}</p>

          <div className="mt-3 rounded-xl border border-emerald-400/25 bg-emerald-950/40 p-3 text-xs text-emerald-100">
            <span className="font-bold text-emerald-300">{t.guideSafeLabel}: </span>
            {missionMeta.safeBehavior}
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-black text-white hover:bg-rose-500 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t.tryAgainBtn}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/8 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/15 transition cursor-pointer"
            >
              <Map className="w-4 h-4" />
              {t.returnMapBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Mission Complete
  const stars = result?.starsEarned ?? 3;
  const hasNext = missionId < 12;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm px-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-emerald-400/40 bg-slate-950/95 p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              {t.missionLabel} {String(missionId).padStart(2, '0')}/12 · {missionMeta.agencyCode}
            </div>
            <h2 className="mt-0.5 text-xl font-black tracking-tight">{t.missionCompleteTitle}</h2>
          </div>
          {result && <CivicBadgeSvg badgeId={result.badgeId} className="w-12 h-12 shrink-0" />}
        </div>

        <div className="mt-3 flex items-center gap-1.5">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`w-6 h-6 ${
                s <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
              }`}
            />
          ))}
          <span className="ml-2 text-xs font-bold text-amber-300">{missionMeta.title}</span>
        </div>

        {result && (
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-white/5 p-3 text-center">
            <div>
              <div className="text-[10px] text-slate-400">{t.missionScoreLabel}</div>
              <div className="mt-0.5 text-base font-black text-white tabular-nums">
                {result.missionScore}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">{t.safetyBonusLabel}</div>
              <div className="mt-0.5 text-base font-black text-emerald-400 tabular-nums">
                +{result.safetyBonus}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">{t.totalRunScoreLabel}</div>
              <div className="mt-0.5 text-base font-black text-amber-400 tabular-nums">
                {result.totalScore}
              </div>
            </div>
          </div>
        )}

        <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <Award className="w-4 h-4 shrink-0 text-amber-400" />
          <span>
            {t.badgeUnlockedLabel}: <strong className="text-white">{missionMeta.badgeName}</strong>
          </span>
        </div>

        {!hasNext && (
          <p className="mt-3 text-xs font-semibold text-emerald-300">{t.allCompleteNote}</p>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          {hasNext && (
            <button
              type="button"
              onClick={onNextMission}
              className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-black text-slate-950 hover:bg-amber-400 transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {t.nextMissionBtn} ({String(missionId + 1).padStart(2, '0')}/12)
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-2.5 text-xs font-bold text-white hover:bg-white/15 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.restartBtn}
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/15 transition cursor-pointer"
            >
              <Map className="w-3.5 h-3.5" />
              {t.returnMapBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
