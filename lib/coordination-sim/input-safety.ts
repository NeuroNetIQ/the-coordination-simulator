export type SafeNumberSpec = {
  min: number;
  max: number;
  fallback: number;
  integer?: boolean;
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
  toolAccess: number;
};

export type SafeShareState = {
  seed: string;
  preset: string;
  settings: SafeSimulatorSettings;
};

export const SETTING_LIMITS: Record<keyof SafeSimulatorSettings, SafeNumberSpec> = {
  population: { min: 3, max: 50, fallback: 12, integer: true },
  resourceAbundance: { min: 0, max: 100, fallback: 55 },
  dangerLevel: { min: 0, max: 100, fallback: 35 },
  communicationRange: { min: 20, max: 280, fallback: 120 },
  trust: { min: 0, max: 100, fallback: 55 },
  memoryDepth: { min: 1, max: 80, fallback: 18, integer: true },
  intelligenceVariance: { min: 0, max: 100, fallback: 35 },
  leadershipBias: { min: 0, max: 100, fallback: 35 },
  cooperationBias: { min: 0, max: 100, fallback: 55 },
  decentralisationPressure: { min: 0, max: 100, fallback: 35 },
  toolAccess: { min: 0, max: 100, fallback: 15 },
};

const DEFAULT_SETTINGS: SafeSimulatorSettings = Object.freeze({
  population: SETTING_LIMITS.population.fallback,
  resourceAbundance: SETTING_LIMITS.resourceAbundance.fallback,
  dangerLevel: SETTING_LIMITS.dangerLevel.fallback,
  communicationRange: SETTING_LIMITS.communicationRange.fallback,
  trust: SETTING_LIMITS.trust.fallback,
  memoryDepth: SETTING_LIMITS.memoryDepth.fallback,
  intelligenceVariance: SETTING_LIMITS.intelligenceVariance.fallback,
  leadershipBias: SETTING_LIMITS.leadershipBias.fallback,
  cooperationBias: SETTING_LIMITS.cooperationBias.fallback,
  decentralisationPressure: SETTING_LIMITS.decentralisationPressure.fallback,
  toolAccess: SETTING_LIMITS.toolAccess.fallback,
});

export const SAFE_PRESET_NAMES = Object.freeze([
  'Three Isolated Nodes',
  'The First Leader',
  'The Pyramid Rises',
  'Trust Collapse',
  'Distributed Tribe',
  'The Great Inversion',
]);

const SAFE_PRESET_SET = new Set<string>(SAFE_PRESET_NAMES);
const MAX_LABEL_LENGTH = 80;
const MAX_SEED_LENGTH = 48;
const SAFE_SEED_PATTERN = /^[a-zA-Z0-9._:-]+$/;

export function clampNumber(value: unknown, spec: SafeNumberSpec): number {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value.trim()) : Number.NaN;
  if (!Number.isFinite(parsed)) return spec.fallback;
  const clamped = Math.min(spec.max, Math.max(spec.min, parsed));
  return spec.integer ? Math.round(clamped) : clamped;
}

export function clampPercent(value: unknown, fallback = 0): number {
  return clampNumber(value, { min: 0, max: 100, fallback });
}

export function clampUnit(value: unknown, fallback = 0): number {
  return clampNumber(value, { min: 0, max: 1, fallback });
}

export function sanitizePlainText(value: unknown, fallback = '', maxLength = MAX_LABEL_LENGTH): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function sanitizeSeed(value: unknown, fallback = 'first-coordination'): string {
  const seed = sanitizePlainText(value, fallback, MAX_SEED_LENGTH);
  return SAFE_SEED_PATTERN.test(seed) ? seed : fallback;
}

export function sanitizePresetName(value: unknown, fallback = 'Three Isolated Nodes'): string {
  const preset = sanitizePlainText(value, fallback, MAX_LABEL_LENGTH);
  return SAFE_PRESET_SET.has(preset) ? preset : fallback;
}

export function sanitizeSettings(value: unknown): SafeSimulatorSettings {
  const input = isPlainObject(value) ? value : {};
  return {
    population: clampNumber(input.population, SETTING_LIMITS.population),
    resourceAbundance: clampNumber(input.resourceAbundance, SETTING_LIMITS.resourceAbundance),
    dangerLevel: clampNumber(input.dangerLevel, SETTING_LIMITS.dangerLevel),
    communicationRange: clampNumber(input.communicationRange, SETTING_LIMITS.communicationRange),
    trust: clampNumber(input.trust, SETTING_LIMITS.trust),
    memoryDepth: clampNumber(input.memoryDepth, SETTING_LIMITS.memoryDepth),
    intelligenceVariance: clampNumber(input.intelligenceVariance, SETTING_LIMITS.intelligenceVariance),
    leadershipBias: clampNumber(input.leadershipBias, SETTING_LIMITS.leadershipBias),
    cooperationBias: clampNumber(input.cooperationBias, SETTING_LIMITS.cooperationBias),
    decentralisationPressure: clampNumber(input.decentralisationPressure, SETTING_LIMITS.decentralisationPressure),
    toolAccess: clampNumber(input.toolAccess, SETTING_LIMITS.toolAccess),
  };
}

export function defaultSettings(): SafeSimulatorSettings {
  return { ...DEFAULT_SETTINGS };
}

export function parseShareStateFromSearch(search: string | URLSearchParams): SafeShareState {
  const params = typeof search === 'string' ? new URLSearchParams(search.startsWith('?') ? search.slice(1) : search) : search;
  const rawSettings = params.get('settings');
  let decodedSettings: unknown = {};

  if (rawSettings && rawSettings.length <= 4000) {
    try {
      decodedSettings = JSON.parse(decodeURIComponent(rawSettings));
    } catch {
      decodedSettings = {};
    }
  }

  return {
    seed: sanitizeSeed(params.get('seed')),
    preset: sanitizePresetName(params.get('preset')),
    settings: sanitizeSettings(decodedSettings),
  };
}

export function encodeShareState(state: SafeShareState): string {
  const safeState: SafeShareState = {
    seed: sanitizeSeed(state.seed),
    preset: sanitizePresetName(state.preset),
    settings: sanitizeSettings(state.settings),
  };
  const params = new URLSearchParams();
  params.set('seed', safeState.seed);
  params.set('preset', safeState.preset);
  params.set('settings', encodeURIComponent(JSON.stringify(safeState.settings)));
  return params.toString();
}

export function safeJsonForDownload(value: unknown): string {
  return JSON.stringify(redactUnsafePayload(value), null, 2);
}

export function redactUnsafePayload(value: unknown): unknown {
  if (Array.isArray(value)) return value.slice(0, 200).map(redactUnsafePayload);
  if (!isPlainObject(value)) {
    if (typeof value === 'string') return sanitizePlainText(value, '', 200);
    if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
    if (typeof value === 'boolean' || value === null) return value;
    return undefined;
  }

  const safe: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value).slice(0, 200)) {
    const safeKey = sanitizePlainText(key, 'field', 40);
    if (/email|name|phone|address|token|cookie|session|password|ip/i.test(safeKey)) continue;
    safe[safeKey] = redactUnsafePayload(entry);
  }
  return safe;
}

export function safeLocalRead<T>(key: string, fallback: T, validator: (value: unknown) => T): T {
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  const safeKey = sanitizePlainText(key, '', 80);
  if (!safeKey) return fallback;
  try {
    const raw = window.localStorage.getItem(safeKey);
    if (!raw || raw.length > 10000) return fallback;
    return validator(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

export function safeLocalWrite(key: string, value: unknown): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  const safeKey = sanitizePlainText(key, '', 80);
  if (!safeKey) return false;
  try {
    window.localStorage.setItem(safeKey, JSON.stringify(redactUnsafePayload(value)));
    return true;
  } catch {
    return false;
  }
}

export function safeTelemetryPayload(eventName: unknown, payload: unknown): { eventName: string; payload: unknown } {
  return {
    eventName: sanitizePlainText(eventName, 'coordination_sim_event', 60),
    payload: redactUnsafePayload(payload),
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
}
