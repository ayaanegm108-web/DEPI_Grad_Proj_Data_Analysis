import { useCallback, useEffect, useRef, useState } from 'react';
import { GameEngine } from './GameEngine';
import { HudSnapshot, Language, MissionId, MissionResult, SaveData } from './types';
import { soundEngine } from './soundEngine';
import { loadSaveData, resetSaveData, saveLevelCompletion } from './saveSystem';
import { TitleScreen } from './TitleScreen';
import { GameHUD } from './GameHUD';
import { Modals } from './Modals';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  missionId: 1,
  score: 0,
  safetyIntegrity: 100,
  maxSafetyIntegrity: 100,
  objectiveKey: 'm1_approach_4b',
  stepIndex: 1,
  totalSteps: 4,
  heldItemKey: null,
  nearbyPromptKey: null,
  nearbyPromptIsTrap: false,
  hazardAlert: null,
  dialogue: null,
  earnedBadges: [],
  missionScore: 0,
  missionBonus: 150,
  photoFlash: 0,
  noiseLevel: 88,
  gasDensity: 1.0,
  thermostatTempF: 48,
  characterLoaded: false,
  minimap: {
    playerX: 0,
    playerZ: 8,
    playerYaw: Math.PI,
    camYaw: 0.08,
    isOutdoor: true,
    markers: [],
  },
};

export interface GameAppProps {
  initialLanguage?: Language;
  onCompleteMission?: (missionId: number, score: number) => void;
}

export function GameApp({ initialLanguage = 'en', onCompleteMission }: GameAppProps = {}) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const onCompleteMissionRef = useRef(onCompleteMission);
  onCompleteMissionRef.current = onCompleteMission;

  const [lang, setLang] = useState<Language>(initialLanguage);
  const [muted, setMuted] = useState<boolean>(false);
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    earnedBadges: loadSaveData().badges,
  }));
  const [lastResult, setLastResult] = useState<MissionResult | null>(null);

  useEffect(() => {
    setLang(initialLanguage);
  }, [initialLanguage]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initialSave = loadSaveData();
    const engine = new GameEngine(
      mount,
      (snapshot) => setHud(snapshot),
      (result) => {
        setLastResult(result);
        const updatedSave = saveLevelCompletion(
          result.missionId,
          result.badgeId,
          result.missionScore,
          result.starsEarned,
        );
        setSaveData(updatedSave);
        engine.syncEarnedBadges(updatedSave.badges);
        onCompleteMissionRef.current?.(result.missionId, result.missionScore);
      },
    );
    engine.syncEarnedBadges(initialSave.badges);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleToggleLang = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  }, []);

  const handleToggleMute = useCallback(() => {
    const nowMuted = soundEngine.toggleMute();
    setMuted(nowMuted);
  }, []);

  const handleStartMission = useCallback((missionId: MissionId) => {
    setLastResult(null);
    engineRef.current?.startGame(missionId, missionId === 1);
  }, []);

  const handleResetSave = useCallback(() => {
    const fresh = resetSaveData();
    setSaveData(fresh);
    engineRef.current?.syncEarnedBadges(fresh.badges);
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.setPhase('paused');
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.setPhase('playing');
  }, []);

  const handleRestart = useCallback(() => {
    setLastResult(null);
    engineRef.current?.startGame(hud.missionId, false);
  }, [hud.missionId]);

  const handleNextMission = useCallback(() => {
    setLastResult(null);
    const next = Math.min(12, hud.missionId + 1) as MissionId;
    engineRef.current?.startGame(next, false);
  }, [hud.missionId]);

  const handleReturnTitle = useCallback(() => {
    setLastResult(null);
    engineRef.current?.startGame(4, true);
    engineRef.current?.setPhase('title');
  }, []);

  const handleInteract = useCallback(() => {
    engineRef.current?.triggerInteract();
  }, []);

  const handleSelectDialogue = useCallback((choiceId: string) => {
    engineRef.current?.selectDialogueChoice(choiceId);
  }, []);

  const handleTouchMove = useCallback((x: number, y: number) => {
    engineRef.current?.setTouchMove(x, y);
  }, []);

  const handleTouchSprint = useCallback((active: boolean) => {
    engineRef.current?.setTouchSprint(active);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#cfdae3]">
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {hud.phase === 'title' && (
        <TitleScreen
          lang={lang}
          muted={muted}
          saveData={saveData}
          onToggleLang={handleToggleLang}
          onToggleMute={handleToggleMute}
          onStartMission={handleStartMission}
          onResetSave={handleResetSave}
        />
      )}

      {hud.phase !== 'title' && (
        <GameHUD
          hud={hud}
          lang={lang}
          muted={muted}
          onToggleLang={handleToggleLang}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onInteract={handleInteract}
          onSelectDialogue={handleSelectDialogue}
          onTouchMove={handleTouchMove}
          onTouchSprint={handleTouchSprint}
        />
      )}

      <Modals
        phase={hud.phase}
        missionId={hud.missionId}
        lang={lang}
        result={lastResult}
        earnedBadges={saveData.badges}
        onResume={handleResume}
        onRestart={handleRestart}
        onNextMission={handleNextMission}
        onReturnTitle={handleReturnTitle}
      />
    </div>
  );
}

export default GameApp;
