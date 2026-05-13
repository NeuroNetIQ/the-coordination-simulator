export type StageId = 'nodes' | 'edges' | 'coordination' | 'hierarchy' | 'civilisation' | 'distributed_intelligence';

export type SimulatorMode = 'guided' | 'free' | 'compare';

export type NumericParamKey =
  | 'population'
  | 'resourceAbundance'
  | 'dangerLevel'
  | 'communicationRange'
  | 'trust'
  | 'memoryDepth'
  | 'intelligenceVariance'
  | 'leadershipBias'
  | 'cooperationBias'
  | 'decentralisationPressure'
  | 'aiToolAccess'
  | 'failurePressure'
  | 'communicationSpeed'
  | 'centralisation';

export interface NumericBound {
  min: number;
  max: number;
  defaultValue: number;
  integer?: boolean;
  unit: 'count' | 'ratio' | 'percent' | 'ticks' | 'pixels';
  label: string;
}

export type SimulatorParams = Record<NumericParamKey, number>;

export const STAGE_ORDER: StageId[] = [
  'nodes',
  'edges',
  'coordination',
  'hierarchy',
  'civilisation',
  'distributed_intelligence',
];

export const STAGE_LABELS: Record<StageId, string> = {
  nodes: 'Nodes',
  edges: 'Edges',
  coordination: 'Coordination',
  hierarchy: 'Hierarchy',
  civilisation: 'Civilisation',
  distributed_intelligence: 'Distributed Intelligence',
};

export const MODE_LABELS: Record<SimulatorMode, string> = {
  guided: 'Guided journey',
  free: 'Free exploration',
  compare: 'Comparison mode',
};

export const PARAM_BOUNDS: Record<NumericParamKey, NumericBound> = {
  population: { min: 3, max: 50, defaultValue: 3, integer: true, unit: 'count', label: 'Population' },
  resourceAbundance: { min: 0, max: 100, defaultValue: 55, unit: 'percent', label: 'Resource abundance' },
  dangerLevel: { min: 0, max: 100, defaultValue: 25, unit: 'percent', label: 'Danger level' },
  communicationRange: { min: 40, max: 360, defaultValue: 150, unit: 'pixels', label: 'Communication range' },
  trust: { min: 0, max: 1, defaultValue: 0.55, unit: 'ratio', label: 'Trust' },
  memoryDepth: { min: 1, max: 60, defaultValue: 18, integer: true, unit: 'ticks', label: 'Memory depth' },
  intelligenceVariance: { min: 0, max: 1, defaultValue: 0.3, unit: 'ratio', label: 'Intelligence variance' },
  leadershipBias: { min: 0, max: 1, defaultValue: 0.35, unit: 'ratio', label: 'Leadership bias' },
  cooperationBias: { min: 0, max: 1, defaultValue: 0.55, unit: 'ratio', label: 'Cooperation bias' },
  decentralisationPressure: { min: 0, max: 1, defaultValue: 0.25, unit: 'ratio', label: 'Decentralisation pressure' },
  aiToolAccess: { min: 0, max: 1, defaultValue: 0, unit: 'ratio', label: 'AI/tool access' },
  failurePressure: { min: 0, max: 1, defaultValue: 0.2, unit: 'ratio', label: 'Failure pressure' },
  communicationSpeed: { min: 1, max: 20, defaultValue: 6, unit: 'ticks', label: 'Communication speed' },
  centralisation: { min: 0, max: 1, defaultValue: 0.35, unit: 'ratio', label: 'Centralisation' },
};

export const DEFAULT_PARAMS: SimulatorParams = Object.freeze(
  Object.fromEntries(Object.entries(PARAM_BOUNDS).map(([key, bound]) => [key, bound.defaultValue])) as SimulatorParams,
);

const MAX_SAFE_SEED_LENGTH = 80;
const SAFE_LABEL_MAX_LENGTH = 120;

export function clampNumber(value: unknown, bound: NumericBound): number {
  let parsed: number;

  if (typeof value === 'number') {
    parsed = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    parsed = trimmed === '' ? Number.NaN : Number(trimmed);
  } else if (typeof value === 'boolean') {
    parsed = value ? 1 : 0;
  } else {
    parsed = Number.NaN;
  }

  if (!Number.isFinite(parsed)) {
    parsed = bound.defaultValue;
  }

  const clamped = Math.min(bound.max, Math.max(bound.min, parsed));
  return bound.integer ? Math.round(clamped) : Number(clamped.toFixed(4));
}

export function clampParam(key: NumericParamKey, value: unknown): number {
  return clampNumber(value, PARAM_BOUNDS[key]);
}

export function sanitizeParams(input: Partial<Record<NumericParamKey, unknown>> | null | undefined): SimulatorParams {
  const source = input ?? {};
  const next = { ...DEFAULT_PARAMS } as SimulatorParams;

  for (const key of Object.keys(PARAM_BOUNDS) as NumericParamKey[]) {
    next[key] = clampParam(key, source[key]);
  }

  return next;
}

export function validateStage(value: unknown, fallback: StageId = 'nodes'): StageId {
  return typeof value === 'string' && (STAGE_ORDER as string[]).includes(value) ? (value as StageId) : fallback;
}

export function validateMode(value: unknown, fallback: SimulatorMode = 'guided'): SimulatorMode {
  return value === 'guided' || value === 'free' || value === 'compare' ? value : fallback;
}

export function sanitizePlainText(value: unknown, maxLength = SAFE_LABEL_MAX_LENGTH): string {
  if (value === null || value === undefined) return '';
  const normalized = String(value).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return normalized.slice(0, Math.max(0, maxLength));
}

export function sanitizeSeed(value: unknown, fallback = 'first-coordination-default'): string {
  const text = sanitizePlainText(value, MAX_SAFE_SEED_LENGTH);
  if (!text) return fallback;
  return text.replace(/[^a-zA-Z0-9:_\-.]/g, '-').slice(0, MAX_SAFE_SEED_LENGTH) || fallback;
}

export function paramsFromSearchParams(searchParams: URLSearchParams): SimulatorParams {
  const raw: Partial<Record<NumericParamKey, unknown>> = {};
  for (const key of Object.keys(PARAM_BOUNDS) as NumericParamKey[]) {
    if (searchParams.has(key)) raw[key] = searchParams.get(key);
  }
  return sanitizeParams(raw);
}

export function encodeParamsForUrl(params: Partial<Record<NumericParamKey, unknown>>, seed: unknown, stage: unknown): string {
  const safeParams = sanitizeParams(params);
  const query = new URLSearchParams();
  for (const key of Object.keys(PARAM_BOUNDS) as NumericParamKey[]) {
    query.set(key, String(safeParams[key]));
  }
  query.set('seed', sanitizeSeed(seed));
  query.set('stage', validateStage(stage));
  return query.toString();
}
