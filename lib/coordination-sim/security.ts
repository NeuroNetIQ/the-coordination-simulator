export type ValueSource = "query" | "typed" | "pasted" | "storage" | "dom";

export interface NumericParameterSpec {
  key: string;
  min: number;
  max: number;
  defaultValue: number;
  integer?: boolean;
}

export interface CoercedNumericParameter {
  key: string;
  value: number;
  source: ValueSource;
  clamped: boolean;
  valid: boolean;
}

export const SIMULATION_NUMERIC_SPECS = {
  population: { key: "population", min: 3, max: 50, defaultValue: 3, integer: true },
  resourceAbundance: { key: "resourceAbundance", min: 0, max: 100, defaultValue: 55, integer: true },
  dangerLevel: { key: "dangerLevel", min: 0, max: 100, defaultValue: 25, integer: true },
  communicationRange: { key: "communicationRange", min: 40, max: 320, defaultValue: 140, integer: true },
  trust: { key: "trust", min: 0, max: 100, defaultValue: 55, integer: true },
  memoryDepth: { key: "memoryDepth", min: 1, max: 60, defaultValue: 18, integer: true },
  intelligenceVariance: { key: "intelligenceVariance", min: 0, max: 100, defaultValue: 35, integer: true },
  leadershipBias: { key: "leadershipBias", min: 0, max: 100, defaultValue: 35, integer: true },
  cooperationBias: { key: "cooperationBias", min: 0, max: 100, defaultValue: 55, integer: true },
  decentralisationPressure: { key: "decentralisationPressure", min: 0, max: 100, defaultValue: 35, integer: true },
  aiToolAccess: { key: "aiToolAccess", min: 0, max: 100, defaultValue: 10, integer: true },
} as const satisfies Record<string, NumericParameterSpec>;

export const SAFE_STAGES = ["nodes", "edges", "coordination", "hierarchy", "civilisation", "inversion"] as const;
export const SAFE_MODES = ["guided", "sandbox", "replay"] as const;

export type SafeStage = (typeof SAFE_STAGES)[number];
export type SafeMode = (typeof SAFE_MODES)[number];

const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f-\u009f]/g;
const TAG_OR_ENTITY_DANGER = /[<>&"'`]/g;

export function clampNumber(value: unknown, spec: NumericParameterSpec): { value: number; clamped: boolean; valid: boolean } {
  const numericValue = typeof value === "number" ? value : typeof value === "string" ? Number(value.trim()) : Number.NaN;

  if (!Number.isFinite(numericValue)) {
    return { value: spec.defaultValue, clamped: true, valid: false };
  }

  const rounded = spec.integer ? Math.round(numericValue) : numericValue;
  const clampedValue = Math.min(spec.max, Math.max(spec.min, rounded));

  return {
    value: clampedValue,
    clamped: clampedValue !== numericValue || rounded !== numericValue,
    valid: true,
  };
}

export function coerceNumericParameter(
  key: keyof typeof SIMULATION_NUMERIC_SPECS,
  rawValue: unknown,
  source: ValueSource,
): CoercedNumericParameter {
  const spec = SIMULATION_NUMERIC_SPECS[key];
  const result = clampNumber(rawValue, spec);

  return {
    key: spec.key,
    source,
    ...result,
  };
}

export function coerceNumericSettings(
  raw: Partial<Record<keyof typeof SIMULATION_NUMERIC_SPECS, unknown>>,
  source: ValueSource,
): Record<keyof typeof SIMULATION_NUMERIC_SPECS, number> {
  return Object.fromEntries(
    Object.keys(SIMULATION_NUMERIC_SPECS).map((key) => {
      const typedKey = key as keyof typeof SIMULATION_NUMERIC_SPECS;
      return [typedKey, coerceNumericParameter(typedKey, raw[typedKey], source).value];
    }),
  ) as Record<keyof typeof SIMULATION_NUMERIC_SPECS, number>;
}

export function sanitizeReflectedText(value: unknown, maxLength = 120): string {
  const raw = String(value ?? "");
  return raw
    .replace(CONTROL_CHARACTERS, "")
    .replace(TAG_OR_ENTITY_DANGER, "")
    .slice(0, Math.max(0, maxLength));
}

export function validateStage(rawStage: unknown): SafeStage {
  return SAFE_STAGES.includes(rawStage as SafeStage) ? (rawStage as SafeStage) : "nodes";
}

export function validateMode(rawMode: unknown): SafeMode {
  return SAFE_MODES.includes(rawMode as SafeMode) ? (rawMode as SafeMode) : "guided";
}

export type TelemetryPayload = Record<string, unknown>;

export interface TelemetryEvent {
  name: string;
  payload: TelemetryPayload;
}

const PRIVATE_TELEMETRY_KEYS = new Set([
  "email",
  "name",
  "fullName",
  "userId",
  "sessionId",
  "ip",
  "token",
  "authorization",
  "cookie",
  "runState",
  "agentMemory",
]);

export function privacyFilterTelemetry(event: TelemetryEvent): TelemetryEvent {
  const safePayload: TelemetryPayload = {};

  for (const [key, value] of Object.entries(event.payload ?? {})) {
    if (PRIVATE_TELEMETRY_KEYS.has(key) || key.toLowerCase().includes("email") || key.toLowerCase().includes("token")) {
      continue;
    }

    if (typeof value === "string") {
      safePayload[key] = sanitizeReflectedText(value, 160);
    } else if (typeof value === "number") {
      safePayload[key] = Number.isFinite(value) ? value : null;
    } else if (typeof value === "boolean" || value === null) {
      safePayload[key] = value;
    }
  }

  return {
    name: sanitizeReflectedText(event.name, 80) || "coordination_sim_event",
    payload: safePayload,
  };
}

export async function sendTelemetrySafely(
  event: TelemetryEvent,
  sender?: (event: TelemetryEvent) => Promise<void> | void,
): Promise<{ ok: boolean; filtered: TelemetryEvent }> {
  const filtered = privacyFilterTelemetry(event);

  try {
    await sender?.(filtered);
    return { ok: true, filtered };
  } catch {
    return { ok: false, filtered };
  }
}

export function validateReplayRunId(rawRunId: unknown): { ok: true; runId: string } | { ok: false; message: string } {
  const runId = String(rawRunId ?? "").trim();
  const isSafeRunId = /^[a-zA-Z0-9_-]{8,64}$/.test(runId);

  if (!isSafeRunId) {
    return { ok: false, message: "Replay unavailable. Check the shared link or start a new seeded run." };
  }

  return { ok: true, runId };
}
