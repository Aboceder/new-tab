export type SplashCursorSettings = {
  enabled: boolean;
  SIM_RESOLUTION: number;
  DYE_RESOLUTION: number;
  DENSITY_DISSIPATION: number;
  VELOCITY_DISSIPATION: number;
  PRESSURE: number;
  PRESSURE_ITERATIONS: number;
  CURL: number;
  SPLAT_RADIUS: number;
  SPLAT_FORCE: number;
  SHADING: boolean;
  COLOR_UPDATE_SPEED: number;
  RAINBOW_MODE: boolean;
  COLOR: string;
};

export const DEFAULT_SPLASH_SETTINGS: SplashCursorSettings = {
  enabled: true,
  SIM_RESOLUTION: 128,
  DYE_RESOLUTION: 1440,
  DENSITY_DISSIPATION: 3.5,
  VELOCITY_DISSIPATION: 2,
  PRESSURE: 0.1,
  PRESSURE_ITERATIONS: 20,
  CURL: 3,
  SPLAT_RADIUS: 0.2,
  SPLAT_FORCE: 6000,
  SHADING: true,
  COLOR_UPDATE_SPEED: 10,
  RAINBOW_MODE: false,
  COLOR: '#A855F7',
};

const STORAGE_KEY = 'splash-cursor-settings';
export const SPLASH_CURSOR_CHANGE_EVENT = 'splash-cursor-settings-change';

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalize(raw: Partial<SplashCursorSettings> | null | undefined): SplashCursorSettings {
  const merged = { ...DEFAULT_SPLASH_SETTINGS, ...(raw ?? {}) };

  return {
    enabled: Boolean(merged.enabled),
    SIM_RESOLUTION: clamp(Number(merged.SIM_RESOLUTION) || DEFAULT_SPLASH_SETTINGS.SIM_RESOLUTION, 32, 256),
    DYE_RESOLUTION: clamp(Number(merged.DYE_RESOLUTION) || DEFAULT_SPLASH_SETTINGS.DYE_RESOLUTION, 128, 1440),
    DENSITY_DISSIPATION: clamp(Number(merged.DENSITY_DISSIPATION) || 0, 0.1, 10),
    VELOCITY_DISSIPATION: clamp(Number(merged.VELOCITY_DISSIPATION) || 0, 0.1, 10),
    PRESSURE: clamp(Number(merged.PRESSURE) || 0, 0, 1),
    PRESSURE_ITERATIONS: clamp(Math.round(Number(merged.PRESSURE_ITERATIONS) || 20), 1, 40),
    CURL: clamp(Number(merged.CURL) || 0, 0, 50),
    SPLAT_RADIUS: clamp(Number(merged.SPLAT_RADIUS) || 0.01, 0.01, 1),
    SPLAT_FORCE: clamp(Number(merged.SPLAT_FORCE) || 100, 100, 15000),
    SHADING: Boolean(merged.SHADING),
    COLOR_UPDATE_SPEED: clamp(Number(merged.COLOR_UPDATE_SPEED) || 0, 0, 30),
    RAINBOW_MODE: Boolean(merged.RAINBOW_MODE),
    COLOR: typeof merged.COLOR === 'string' && merged.COLOR.startsWith('#')
      ? merged.COLOR
      : DEFAULT_SPLASH_SETTINGS.COLOR,
  };
}

export function getSplashCursorSettings(): SplashCursorSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SPLASH_SETTINGS };
    return normalize(JSON.parse(raw) as Partial<SplashCursorSettings>);
  } catch {
    return { ...DEFAULT_SPLASH_SETTINGS };
  }
}

export function saveSplashCursorSettings(settings: SplashCursorSettings) {
  const next = normalize(settings);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(SPLASH_CURSOR_CHANGE_EVENT, { detail: next }));
  return next;
}

export function resetSplashCursorSettings() {
  return saveSplashCursorSettings({ ...DEFAULT_SPLASH_SETTINGS });
}

export function subscribeSplashCursorSettings(
  listener: (settings: SplashCursorSettings) => void
) {
  const onChange = (event: Event) => {
    const custom = event as CustomEvent<SplashCursorSettings>;
    listener(custom.detail ?? getSplashCursorSettings());
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      listener(getSplashCursorSettings());
    }
  };

  window.addEventListener(SPLASH_CURSOR_CHANGE_EVENT, onChange);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(SPLASH_CURSOR_CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onStorage);
  };
}
