import { BadgeId, MissionId, SaveData } from './types';

const STORAGE_KEY = 'city_pulse_nyc311_save_v3';

const DEFAULT_SAVE: SaveData = {
  unlockedLevel: 1,
  completedLevels: [],
  highScores: {},
  stars: {},
  totalScore: 0,
  badges: [],
};

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const unlockedLevel = Math.min(12, Math.max(1, Number(parsed.unlockedLevel) || 1)) as MissionId;
    const completedLevels = Array.isArray(parsed.completedLevels)
      ? (parsed.completedLevels.filter((n) => n >= 1 && n <= 12) as MissionId[])
      : [];
    const badges = Array.isArray(parsed.badges) ? (parsed.badges as BadgeId[]) : [];
    const highScores = parsed.highScores && typeof parsed.highScores === 'object' ? parsed.highScores : {};
    const stars = parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {};
    const totalScore = Object.values(highScores).reduce<number>((sum, val) => sum + (Number(val) || 0), 0);

    return {
      unlockedLevel,
      completedLevels,
      highScores,
      stars,
      totalScore,
      badges,
    };
  } catch {
    return { ...DEFAULT_SAVE };
  }
}

export function saveLevelCompletion(
  missionId: MissionId,
  badgeId: BadgeId,
  missionScore: number,
  starsEarned: 1 | 2 | 3,
): SaveData {
  const current = loadSaveData();
  const completedSet = new Set<MissionId>(current.completedLevels);
  completedSet.add(missionId);

  const badgeSet = new Set<BadgeId>(current.badges);
  badgeSet.add(badgeId);

  const prevBest = current.highScores[missionId] ?? 0;
  const highScores = {
    ...current.highScores,
    [missionId]: Math.max(prevBest, missionScore),
  };

  const prevStars = current.stars[missionId] ?? 0;
  const stars = {
    ...current.stars,
    [missionId]: Math.max(prevStars, starsEarned) as 1 | 2 | 3,
  };

  const nextUnlocked = Math.min(12, Math.max(current.unlockedLevel, missionId + 1)) as MissionId;
  const totalScore = Object.values(highScores).reduce<number>((sum, val) => sum + (Number(val) || 0), 0);

  const updated: SaveData = {
    unlockedLevel: nextUnlocked,
    completedLevels: Array.from(completedSet).sort((a, b) => a - b),
    highScores,
    stars,
    totalScore,
    badges: Array.from(badgeSet),
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }

  return updated;
}

export function resetSaveData(): SaveData {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return { ...DEFAULT_SAVE };
}
