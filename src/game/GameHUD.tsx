import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  Footprints,
  Globe,
  Hand,
  Pause,
  Thermometer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HudSnapshot, Language } from './types';
import { TRANSLATIONS } from './translations';
import { CivicBadgeSvg } from './CivicIcons';
import { RadarMinimap } from './RadarMinimap';

interface GameHUDProps {
  hud: HudSnapshot;
  lang: Language;
  muted: boolean;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onInteract: () => void;
  onSelectDialogue: (choiceId: string) => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchSprint: (active: boolean) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  lang,
  muted,
  onToggleLang,
  onToggleMute,
  onPause,
  onInteract,
  onSelectDialogue,
  onTouchMove,
  onTouchSprint,
}) => {
  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const [guideOpen, setGuideOpen] = useState(false);
  const [sprintLocked, setSprintLocked] = useState(false);

  const missionMeta = t.missions[hud.missionId];
  const objectiveText = t.objectives[hud.objectiveKey] || hud.objectiveKey;
  const promptText = hud.nearbyPromptKey ? t.prompts[hud.nearbyPromptKey] : null;
  const heldItemText = hud.heldItemKey ? t.items[hud.heldItemKey] : null;
  const alertText = hud.hazardAlert ? t.alerts[hud.hazardAlert.titleKey] : null;

  const safetyPct = Math.max(0, Math.min(100, Math.round((hud.safetyIntegrity / hud.maxSafetyIntegrity) * 100)));
  const safetyBarColor =
    safetyPct > 60 ? 'bg-emerald-400' : safetyPct > 30 ? 'bg-amber-400' : 'bg-rose-500';

  const handleSprintToggle = () => {
    const next = !sprintLocked;
    setSprintLocked(next);
    onTouchSprint(next);
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Camera Shutter Photo Flash Overlay */}
      {hud.photoFlash > 0.01 && (
        <div
          className="fixed inset-0 bg-white pointer-events-none transition-opacity"
          style={{ opacity: Math.min(0.85, hud.photoFlash) }}
        />
      )}

      {/* TOP 3-ZONE PUBG HUD */}
      <div className="flex items-start justify-between gap-2 p-3 sm:p-4">
        {/* Top-Left: Level, Borough, Agency, Objective, Safety Bar */}
        <div className="pointer-events-auto w-[250px] sm:w-[320px] rounded-2xl border border-white/15 bg-slate-950/78 px-3.5 py-2.5 text-white backdrop-blur-md shadow-xl">
          <div className="flex items-center justify-between gap-2 text-[11px] font-black tracking-wide">
            <span className="text-sky-400">
              {t.missionLabel} {String(hud.missionId).padStart(2, '0')}/12 · {missionMeta.borough}
            </span>
            <span className="rounded bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.5 text-[10px] text-amber-300">
              {missionMeta.agencyCode}
            </span>
          </div>

          <div className="mt-1 text-xs font-semibold text-slate-100 leading-snug">
            {objectiveText}
          </div>

          {/* Safety Integrity Bar */}
          <div className="mt-2 flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-300 tabular-nums">{safetyPct}%</span>
            <div className="flex-1 h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className={`h-full ${safetyBarColor} transition-all duration-200`}
                style={{ width: `${safetyPct}%` }}
              />
            </div>
            <span className="text-[10px] font-bold text-slate-300">{t.safety}</span>
          </div>

          {/* Contextual Live Sensors (Level 1 Noise, Level 5 Heat, Level 6 Gas) */}
          {hud.missionId === 1 && (
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-sky-300 font-mono">
              <span>APT 4B NOISE</span>
              <span className="font-bold">{Math.round(hud.noiseLevel)} dB</span>
            </div>
          )}
          {hud.missionId === 5 && (
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-sky-300 font-mono">
              <span className="flex items-center gap-1">
                <Thermometer className="w-3 h-3" /> HPD SENSOR
              </span>
              <span className="font-bold text-rose-400">{hud.thermostatTempF}°F (MIN 68°F)</span>
            </div>
          )}
          {hud.missionId === 6 && (
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-amber-300 font-mono">
              <span className="flex items-center gap-1">
                <Flame className="w-3 h-3" /> GAS DENSITY
              </span>
              <span className="font-bold">{Math.round(hud.gasDensity * 100)}%</span>
            </div>
          )}
        </div>

        {/* Top-Center: Score & Earned Badges */}
        <div className="hidden sm:flex flex-col items-center gap-1.5">
          <div className="rounded-2xl border border-white/15 bg-slate-950/78 px-4 py-1.5 text-white backdrop-blur-md shadow-xl flex items-center gap-2">
            <span className="text-[11px] font-bold tracking-wider text-slate-300">{t.score}</span>
            <span className="text-base font-black text-amber-400 tabular-nums">{hud.score}</span>
          </div>

          {!hud.characterLoaded && (
            <div className="rounded-lg border border-sky-400/30 bg-slate-950/80 px-2.5 py-1 text-[10px] font-semibold text-sky-300 backdrop-blur-md">
              {t.loadingCharacter}
            </div>
          )}

          {hud.earnedBadges.length > 0 && (
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/65 px-2 py-1 backdrop-blur-md">
              {hud.earnedBadges.slice(0, 6).map((b) => (
                <CivicBadgeSvg key={b} badgeId={b} className="w-5 h-5" />
              ))}
              {hud.earnedBadges.length > 6 && (
                <span className="text-[10px] font-bold text-amber-300 px-1">
                  +{hud.earnedBadges.length - 6}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Collapsible 311 Action Guide + Controls + PUBG Radar Minimap */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGuideOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/80 px-3 py-2 text-xs font-bold text-white hover:bg-slate-900 backdrop-blur-md transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" />
              <span>{t.guideTitle}</span>
              {guideOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onToggleLang}
              className="rounded-xl border border-white/15 bg-slate-950/80 px-2.5 py-2 text-xs font-bold text-white hover:bg-slate-900 backdrop-blur-md transition cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 inline-block text-sky-400" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? t.unmute : t.mute}
              className="rounded-xl border border-white/15 bg-slate-950/80 p-2 text-white hover:bg-slate-900 backdrop-blur-md transition cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>

            <button
              type="button"
              onClick={onPause}
              aria-label={t.pause}
              className="rounded-xl border border-white/15 bg-slate-950/80 p-2 text-white hover:bg-slate-900 backdrop-blur-md transition cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
          </div>

          {guideOpen ? (
            <div className="w-64 sm:w-72 rounded-2xl border border-white/15 bg-slate-950/88 p-3.5 text-xs text-slate-200 backdrop-blur-md shadow-2xl space-y-2">
              <div className="font-black text-white text-sm">{missionMeta.title}</div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  {t.guideSafeLabel}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-200">
                  {missionMeta.safeBehavior}
                </p>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-rose-400">
                  {t.guideTrapLabel}
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-rose-200">
                  {missionMeta.dangerTraps}
                </p>
              </div>
              <div className="pt-1 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
                <span>{t.guideAgencyLabel}</span>
                <span className="font-bold text-amber-300">
                  {missionMeta.agencyCode} · {missionMeta.problemCode}
                </span>
              </div>
            </div>
          ) : (
            <RadarMinimap minimap={hud.minimap} lang={lang} />
          )}
        </div>
      </div>

      {/* TRANSIENT HAZARD / SUCCESS ALERT BANNER */}
      {hud.hazardAlert && alertText && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-md pointer-events-none">
          <div
            className={`rounded-2xl border px-4 py-3 backdrop-blur-md shadow-2xl flex items-start gap-2.5 ${
              hud.hazardAlert.severity === 'danger'
                ? 'border-rose-400/60 bg-rose-950/88 text-rose-50'
                : hud.hazardAlert.severity === 'warning'
                ? 'border-amber-400/60 bg-amber-950/88 text-amber-50'
                : hud.hazardAlert.severity === 'success'
                ? 'border-emerald-400/60 bg-emerald-950/88 text-emerald-50'
                : 'border-sky-400/60 bg-slate-950/88 text-sky-50'
            }`}
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-black tracking-wide">{alertText.title}</div>
              <div className="text-[11px] opacity-90 leading-snug mt-0.5">{alertText.body}</div>
            </div>
          </div>
        </div>
      )}

      {/* LEVEL 1 BRANCHING DIALOGUE MODAL */}
      {hud.phase === 'dialogue' && hud.dialogue && hud.dialogue.active && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm px-4 pointer-events-auto">
          <div className="w-full max-w-lg rounded-2xl border border-sky-400/35 bg-slate-950/94 p-5 text-white shadow-2xl">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
              {t.dialogue[hud.dialogue.speakerKey] || hud.dialogue.speakerKey}
            </div>
            <p className="mt-2 text-sm font-medium text-slate-100 leading-relaxed">
              “{t.dialogue[hud.dialogue.promptKey] || hud.dialogue.promptKey}”
            </p>
            <div className="mt-4 flex flex-col gap-2">
              {hud.dialogue.choices.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onSelectDialogue(ch.id)}
                  className="rounded-xl border border-white/15 bg-white/8 px-3.5 py-2.5 text-left text-xs font-semibold text-white hover:border-amber-400/60 hover:bg-amber-500/15 transition cursor-pointer"
                >
                  {t.dialogue[ch.labelKey] || ch.labelKey}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM PERIMETER: Touch D-Pad | Center Prompt & Step Dots | Right Action Buttons */}
      <div className="fixed bottom-3 sm:bottom-5 left-0 right-0 px-3 sm:px-6 flex items-end justify-between gap-2 pointer-events-none">
        {/* Bottom-Left: 3x3 Touch D-Pad */}
        <div className="pointer-events-auto grid grid-cols-3 gap-1 w-28 h-28 sm:w-32 sm:h-32">
          <div />
          <button
            type="button"
            aria-label="Move Forward"
            onPointerDown={() => onTouchMove(0, 1)}
            onPointerUp={() => onTouchMove(0, 0)}
            onPointerLeave={() => onTouchMove(0, 0)}
            className="flex items-center justify-center rounded-xl border border-white/20 bg-slate-950/60 text-white active:bg-amber-500/40 backdrop-blur-sm cursor-pointer"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Move Left"
            onPointerDown={() => onTouchMove(-1, 0)}
            onPointerUp={() => onTouchMove(0, 0)}
            onPointerLeave={() => onTouchMove(0, 0)}
            className="flex items-center justify-center rounded-xl border border-white/20 bg-slate-950/60 text-white active:bg-amber-500/40 backdrop-blur-sm cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="rounded-xl border border-white/10 bg-slate-950/35" />
          <button
            type="button"
            aria-label="Move Right"
            onPointerDown={() => onTouchMove(1, 0)}
            onPointerUp={() => onTouchMove(0, 0)}
            onPointerLeave={() => onTouchMove(0, 0)}
            className="flex items-center justify-center rounded-xl border border-white/20 bg-slate-950/60 text-white active:bg-amber-500/40 backdrop-blur-sm cursor-pointer"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div />
          <button
            type="button"
            aria-label="Move Backward"
            onPointerDown={() => onTouchMove(0, -1)}
            onPointerUp={() => onTouchMove(0, 0)}
            onPointerLeave={() => onTouchMove(0, 0)}
            className="flex items-center justify-center rounded-xl border border-white/20 bg-slate-950/60 text-white active:bg-amber-500/40 backdrop-blur-sm cursor-pointer"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <div />
        </div>

        {/* Bottom-Center: Interact Prompt + Step Dots + Held Item */}
        <div className="flex flex-col items-center gap-2 pointer-events-auto">
          {heldItemText && (
            <div className="rounded-xl border border-amber-400/45 bg-slate-950/82 px-3 py-1 text-[11px] font-bold text-amber-300 backdrop-blur-md shadow-lg">
              {t.carryingLabel}: <span className="text-white">{heldItemText}</span>
            </div>
          )}

          {promptText && (
            <button
              type="button"
              onClick={onInteract}
              className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs sm:text-sm font-black shadow-2xl backdrop-blur-md transition cursor-pointer ${
                hud.nearbyPromptIsTrap
                  ? 'border-rose-400/75 bg-rose-950/88 text-rose-100 hover:bg-rose-900'
                  : 'border-amber-400/75 bg-slate-950/88 text-white hover:bg-slate-900'
              }`}
            >
              <span
                className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-md px-1.5 text-xs font-black ${
                  hud.nearbyPromptIsTrap
                    ? 'bg-rose-500 text-white'
                    : 'bg-amber-400 text-slate-950'
                }`}
              >
                {t.interactKey}
              </span>
              <span>{promptText}</span>
            </button>
          )}

          {/* Step Progress Dots */}
          <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/70 px-3 py-1 backdrop-blur-md">
            {Array.from({ length: hud.totalSteps }).map((_, idx) => {
              const stepNum = idx + 1;
              const done = stepNum < hud.stepIndex;
              const current = stepNum === hud.stepIndex;
              return (
                <span
                  key={stepNum}
                  className={`h-2 rounded-full transition-all ${
                    done
                      ? 'w-2 bg-emerald-400'
                      : current
                      ? 'w-5 bg-amber-400'
                      : 'w-2 bg-white/25'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Bottom-Right: Circular Action Buttons (Interact, Inspect, Sprint) */}
        <div className="pointer-events-auto flex items-end gap-2">
          <button
            type="button"
            onClick={onInteract}
            title="Inspect / Action [E]"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-slate-950/70 text-white hover:bg-slate-900 active:scale-95 backdrop-blur-md shadow-xl transition cursor-pointer"
          >
            <Eye className="w-5 h-5 text-sky-300" />
          </button>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onInteract}
              title="Interact [E]"
              className="flex h-13 w-13 items-center justify-center rounded-full border-2 border-amber-400/75 bg-slate-950/80 text-amber-300 hover:bg-amber-500/20 active:scale-95 backdrop-blur-md shadow-xl transition cursor-pointer"
            >
              <Hand className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={handleSprintToggle}
              title="Toggle Sprint [Shift]"
              className={`flex h-12 w-12 items-center justify-center rounded-full border backdrop-blur-md shadow-xl transition cursor-pointer ${
                sprintLocked
                  ? 'border-emerald-400 bg-emerald-500/35 text-emerald-200'
                  : 'border-white/25 bg-slate-950/70 text-white hover:bg-slate-900'
              }`}
            >
              <Footprints className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
