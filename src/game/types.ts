export type Language = 'en' | 'ar';

export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'dialogue'
  | 'mission_complete'
  | 'game_over';

export type MissionId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type BoroughId = 'manhattan' | 'brooklyn' | 'queens' | 'bronx';

export type BadgeId =
  | 'peacekeeper'
  | 'sanitation_watch'
  | 'parking_enforcer'
  | 'dot_road_crew'
  | 'housing_advocate'
  | 'gas_guardian'
  | 'grid_guardian'
  | 'park_steward'
  | 'tlc_inspector'
  | 'dep_sentinel'
  | 'dob_watchdog'
  | 'master_responder';

export interface SaveData {
  unlockedLevel: MissionId;
  completedLevels: MissionId[];
  highScores: Partial<Record<MissionId, number>>;
  stars: Partial<Record<MissionId, 1 | 2 | 3>>;
  totalScore: number;
  badges: BadgeId[];
}

export interface DialogueChoice {
  id: string;
  labelKey: string;
  polite: boolean;
}

export interface DialogueState {
  active: boolean;
  step: number;
  speakerKey: string;
  promptKey: string;
  choices: DialogueChoice[];
}

export interface HazardAlert {
  id: number;
  titleKey: string;
  bodyKey: string;
  severity: 'danger' | 'warning' | 'info' | 'success';
}

export type MinimapMarkerType = 'hazard' | 'tool' | 'step' | 'goal' | 'npc';

export interface MinimapMarker {
  id: string;
  x: number;
  z: number;
  type: MinimapMarkerType;
}

export interface MinimapSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  camYaw: number;
  isOutdoor: boolean;
  markers: MinimapMarker[];
}

export interface HudSnapshot {
  phase: GamePhase;
  missionId: MissionId;
  score: number;
  safetyIntegrity: number;
  maxSafetyIntegrity: number;
  objectiveKey: string;
  stepIndex: number;
  totalSteps: number;
  heldItemKey: string | null;
  nearbyPromptKey: string | null;
  nearbyPromptIsTrap: boolean;
  hazardAlert: HazardAlert | null;
  dialogue: DialogueState | null;
  earnedBadges: BadgeId[];
  missionScore: number;
  missionBonus: number;
  photoFlash: number;
  noiseLevel: number;
  gasDensity: number;
  thermostatTempF: number;
  characterLoaded: boolean;
  minimap: MinimapSnapshot;
}

export interface MissionResult {
  missionId: MissionId;
  badgeId: BadgeId;
  missionScore: number;
  safetyBonus: number;
  totalScore: number;
  starsEarned: 1 | 2 | 3;
}
