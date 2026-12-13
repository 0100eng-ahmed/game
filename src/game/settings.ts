export interface GameSettings {
  muted: boolean;
  screenShake: boolean;
  atmosphericFx: boolean;
}

const SETTINGS_KEY = 'lantern_keeper_settings_v1';

export function loadSettings(): GameSettings {
  const defaults: GameSettings = {
    muted: false,
    screenShake: true,
    atmosphericFx: true,
  };
  try {
    if (typeof window === 'undefined' || !window.localStorage) return defaults;
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      muted: Boolean(parsed.muted),
      screenShake: parsed.screenShake !== false,
      atmosphericFx: parsed.atmosphericFx !== false,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(s: GameSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
  }
}
