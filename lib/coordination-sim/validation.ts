export type NumericBounds = {
  min: number;
  max: number;
  integer?: boolean;
  fallback: number;
};

export type SafeSimulatorSettings = {
  population: number;
  resourceAbundance: number;
  dangerLevel: number;
  communicationRange: number;
  trust: number;
  memoryDepth: number;
  intelligenceVariance: number;
  leadershipBias: number;
  cooperationBias: number;
  decentralisationPressure: number;
  aiToolAccess: number;
};

export type SafeUrlState = {
  seed: string;
  preset: string;
  settings: SafeSimulatorSettings;
};

export const SIMULATOR_SETTING_BOUNDS: Record<keyof SafeSimulatorSettings, NumericBounds> = {
  population: { min: 3, max: 50, integer: true, fallback: 12 },
  resourceAbundance: { min: 0, max: 100, fallback: 55 },
  dangerLevel: { min: 0, max: 100, fallback: 35 },
  communicationRange: { min: 40, max: 260, fallback: 120 },
  trust: { min: 0, max: 100, fallback: 55 },
  memoryDepth: { min: 1, max: 120, integer: true, fallback: 35 },
  intelligenceVariance: { min: 0, max: 100, fallback: 45 },
  leadershipBias: { min: 0, max: 100, fallback: 35 },
  cooperationBias: { min: 0, max: 100, fallback: 55 },
  decentralisationPressure: { min: 0, max: 100, fallback: 40 },
  aiToolAccess: { min: 0, max: 100, fallback: 0 },
};

export const DEFAULT_SAFE_SIMULATOR_SETTINGS: SafeSimulatorSettings = Object.freeze({
  population: SIMULATOR_SETTING_BOUNDS.population.fallback,
  resourceAbundance: SIMULATOR_SETTING_BOUNDS.resourceAbundance.fallback,
  dangerLevel: SIMULATOR_SETTING_BOUNDS.dangerLevel.fallback,
  communicationRange: SIMULATOR_SETTING_BOUNDS.communicationRange.fallback,
  trust: SIMULATOR_SETTING_BOUNDS.trust.fallback,
  memoryDepth: SIMULATOR_SETTING_BOUNDS.memoryDepth.fallback,
  intelligenceVariance: SIMULATOR_SETTING_BOUNDS.intelligenceVariance.fallback,
  leadershipBias: SIMULATOR_SETTING_BOUNDS.leadershipBias.fallback,
  cooperationBias: SIMULATOR_SETTING_BOUNDS.cooperationBias.fallback,
  decentralisationPressure: SIMULATOR_SETTING_BOUNDS.decentralisationPressure.fallback,
  aiToolAccess: SIMULATOR_SETTING_BOUNDS.aiToolAccess.fallback,
});

const SAFE_TEXT_MAX_LENGTH = 80;
const SAFE_SEED_MAX_LENGTH = 48;
const SAFE_PRESET_MAX_LENGTH = 64;
const ALLOWED_TEXT_PATTERN = /[^\p{L}\p{N}\s._:;,+\-()[\]/#&]/gu;
const ALLOWED_SEED_PATTERN = /[^a-zA-Z0-9._:-]/g;

export function clampNumber(value: unknown, bounds: NumericBounds): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value.trim()) : Number.NaN;
  if (!Number.isFinite(parsed)) {
    return bounds.fallback;
  }

  const clamped = Math.min(bounds.max, Math.max(bounds.min, parsed));
  return bounds.integer ? Math.round(clamped) : clamped;
}

export function clampUnitInterval(value: unknown, fallback = 0): number {
  return clampNumber(value, { min: 0, max: 1, fallback });
}

export function clampPercentage(value: unknown, fallback = 0): number {
  return clampNumber(value, { min: 0, max: 100, fallback });
}

export function sanitizePlainText(value: unknown, maxLength = SAFE_TEXT_MAX_LENGTH): string {
  if (typeof value !== 'string') {
    return '';
  }

  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(ALLOWED_TEXT_PATTERN, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, Math.max(0, maxLength));
}

export function sanitizeSeed(value: unknown, fallback = 'first-coordination'): string {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return fallback;
  }

  const normalized = String(value)
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(ALLOWED_SEED_PATTERN, '')
    .slice(0, SAFE_SEED_MAX_LENGTH);

  return normalized.length > 0 ? normalized : fallback;
}

export function sanitizePresetName(value: unknown, fallback = 'Three Isolated Nodes'): string {
  const sanitized = sanitizePlainText(value, SAFE_PRESET_MAX_LENGTH);
  return sanitized.length > 0 ? sanitized : fallback;
}

export function sanitizeSimulatorSettings(input: unknown): SafeSimulatorSettings {
  const source = isRecord(input) ? input : {};

  return {
    population: clampNumber(source.population, SIMULATOR_SETTING_BOUNDS.population),
    resourceAbundance: clampNumber(source.resourceAbundance, SIMULATOR_SETTING_BOUNDS.resourceAbundance),
    dangerLevel: clampNumber(source.dangerLevel, SIMULATOR_SETTING_BOUNDS.dangerLevel),
    communicationRange: clampNumber(source.communicationRange, SIMULATOR_SETTING_BOUNDS.communicationRange),
    trust: clampNumber(source.trust, SIMULATOR_SETTING_BOUNDS.trust),
    memoryDepth: clampNumber(source.memoryDepth, SIMULATOR_SETTING_BOUNDS.memoryDepth),
    intelligenceVariance: clampNumber(source.intelligenceVariance, SIMULATOR_SETTING_BOUNDS.intelligenceVariance),
    leadershipBias: clampNumber(source.leadershipBias, SIMULATOR_SETTING_BOUNDS.leadershipBias),
    cooperationBias: clampNumber(source.cooperationBias, SIMULATOR_SETTING_BOUNDS.cooperationBias),
    decentralisationPressure: clampNumber(source.decentralisationPressure, SIMULATOR_SETTING_BOUNDS.decentralisationPressure),
    aiToolAccess: clampNumber(source.aiToolAccess, SIMULATOR_SETTING_BOUNDS.aiToolAccess),
  };
}

export function sanitizeUrlState(searchParams: URLSearchParams | Record<string, string | string[] | undefined> | null | undefined): SafeUrlState {
  const get = (key: string): string | undefined => {
    if (!searchParams) {
      return undefined;
    }

    if (searchParams instanceof URLSearchParams) {
      return searchParams.get(key) ?? undefined;
    }

    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const decodedSettings = parseSettingsPayload(get('settings'));

  return {
    seed: sanitizeSeed(get('seed')),
    preset: sanitizePresetName(get('preset')),
    settings: sanitizeSimulatorSettings({
      ...decodedSettings,
      population: get('population') ?? decodedSettings.population,
      resourceAbundance: get('resourceAbundance') ?? decodedSettings.resourceAbundance,
      dangerLevel: get('dangerLevel') ?? decodedSettings.dangerLevel,
      communicationRange: get('communicationRange') ?? decodedSettings.communicationRange,
      trust: get('trust') ?? decodedSettings.trust,
      memoryDepth: get('memoryDepth') ?? decodedSettings.memoryDepth,
      intelligenceVariance: get('intelligenceVariance') ?? decodedSettings.intelligenceVariance,
      leadershipBias: get('leadershipBias') ?? decodedSettings.leadershipBias,
      cooperationBias: get('cooperationBias') ?? decodedSettings.cooperationBias,
      decentralisationPressure: get('decentralisationPressure') ?? decodedSettings.decentralisationPressure,
      aiToolAccess: get('aiToolAccess') ?? decodedSettings.aiToolAccess,
    }),
  };
}

export function parseSettingsPayload(payload: unknown): Partial<SafeSimulatorSettings> {
  if (typeof payload !== 'string' || payload.length > 4096) {
    return {};
  }

  try {
    const decoded = decodeURIComponent(payload);
    const parsed = JSON.parse(decoded);
    return isRecord(parsed) ? sanitizeSimulatorSettings(parsed) : {};
  } catch {
    try {
      const decoded = atob(payload);
      const parsed = JSON.parse(decoded);
      return isRecord(parsed) ? sanitizeSimulatorSettings(parsed) : {};
    } catch {
      return {};
    }
  }
}

export function safeJsonForDownload(value: unknown): string {
  return JSON.stringify(stripUnsafeStrings(value), null, 2);
}

export function stripUnsafeStrings(value: unknown): unknown {
  if (typeof value === 'string') {
    return sanitizePlainText(value, 500);
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === 'boolean' || value === null) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.slice(0, 500).map(stripUnsafeStrings);
  }

  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value)
        .slice(0, 200)
        .map(([key, entry]) => [sanitizePlainText(key, 80), stripUnsafeStrings(entry)]),
    );
  }

  return null;
}

export function buildSafeShareUrl(baseUrl: string, state: SafeUrlState): string {
  const url = new URL(baseUrl);
  url.searchParams.set('seed', sanitizeSeed(state.seed));
  url.searchParams.set('preset', sanitizePresetName(state.preset));
  url.searchParams.set('settings', encodeURIComponent(JSON.stringify(sanitizeSimulatorSettings(state.settings))));
  return url.toString();
}

export function safeEventPayload(input: unknown): Record<string, string | number | boolean> {
  if (!isRecord(input)) {
    return {};
  }

  const payload: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(input).slice(0, 50)) {
    const safeKey = sanitizePlainText(key, 48);
    if (!safeKey || /email|name|phone|address|ip|user|visitor|session/i.test(safeKey)) {
      continue;
    }

    if (typeof value === 'number' && Number.isFinite(value)) {
      payload[safeKey] = value;
    } else if (typeof value === 'boolean') {
      payload[safeKey] = value;
    } else if (typeof value === 'string') {
      payload[safeKey] = sanitizePlainText(value, 80);
    }
  }

  return payload;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
