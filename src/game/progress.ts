import { LEVEL_COUNT, STAR2_OIL, STAR3_OIL } from './config';
import type { ProgressData } from './types';

const STORAGE_KEY = 'lantern_keeper_progress_v1';

export function createDefaultProgress(): ProgressData {
  return {
    unlocked: 1,
    done: Array.from({ length: LEVEL_COUNT + 1 }, () => false),
    stars: Array.from({ length: LEVEL_COUNT + 1 }, () => 0),
    bestSurvival: 0,
  };
}

export function starsForOil(oilFraction: number): number {
  if (oilFraction >= STAR3_OIL) return 3;
  if (oilFraction >= STAR2_OIL) return 2;
  return 1;
}

export function loadProgress(): ProgressData {
  const def = createDefaultProgress();
  try {
    if (typeof window === 'undefined' || !window.localStorage) return def;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<ProgressData>;
    if (typeof parsed.unlocked === 'number') {
      def.unlocked = Math.max(1, Math.min(LEVEL_COUNT, Math.floor(parsed.unlocked)));
    }
    if (Array.isArray(parsed.done)) {
      for (let i = 1; i <= LEVEL_COUNT; i++) {
        def.done[i] = Boolean(parsed.done[i]);
      }
    }
    if (Array.isArray(parsed.stars)) {
      for (let i = 1; i <= LEVEL_COUNT; i++) {
        const s = Number(parsed.stars[i] ?? 0);
        def.stars[i] = Number.isFinite(s) ? Math.max(0, Math.min(3, Math.floor(s))) : 0;
      }
    }
    if (typeof parsed.bestSurvival === 'number' && parsed.bestSurvival > 0) {
      def.bestSurvival = Math.floor(parsed.bestSurvival);
    }
  } catch {
    return def;
  }
  return def;
}

export function saveProgress(p: ProgressData): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage quota / private mode errors
  }
}

export function completeLevelProgress(
  p: ProgressData,
  level: number,
  starsEarned: number
): ProgressData {
  if (level < 1 || level > LEVEL_COUNT) return p;
  const next: ProgressData = {
    unlocked: p.unlocked,
    done: [...p.done],
    stars: [...p.stars],
    bestSurvival: p.bestSurvival,
  };
  next.done[level] = true;
  if (starsEarned > next.stars[level]) next.stars[level] = starsEarned;
  if (level < LEVEL_COUNT && level + 1 > next.unlocked) {
    next.unlocked = level + 1;
  }
  saveProgress(next);
  return next;
}

export function unlockAllProgress(p: ProgressData): ProgressData {
  const next: ProgressData = {
    unlocked: LEVEL_COUNT,
    done: [...p.done],
    stars: [...p.stars],
    bestSurvival: p.bestSurvival,
  };
  saveProgress(next);
  return next;
}

export function updateBestSurvivalProgress(
  p: ProgressData,
  seconds: number
): { progress: ProgressData; newBest: boolean } {
  if (seconds <= p.bestSurvival) {
    return { progress: p, newBest: false };
  }
  const next: ProgressData = {
    unlocked: p.unlocked,
    done: [...p.done],
    stars: [...p.stars],
    bestSurvival: seconds,
  };
  saveProgress(next);
  return { progress: next, newBest: true };
}
