export type PublicApiResult<T> =
  | { ok: true; data: T; degraded?: false }
  | { ok: false; data?: T; degraded: true; message: string; status?: number };

export interface PublicSimulatorConfig {
  enabled: boolean;
  defaultSeed: string;
  maxPopulation: number;
  telemetryEnabled: boolean;
  snapshotsEnabled: boolean;
  eventsEnabled: boolean;
}

export interface PublicRunCreateRequest {
  seed: string;
  scenario: string;
  settings: Record<string, number | string | boolean>;
}

export interface PublicRunCreateResponse {
  runId: string;
  createdAt: string;
  accepted: boolean;
}

export interface PublicRunResponse {
  runId: string;
  seed: string;
  scenario: string;
  createdAt: string;
  summary?: PublicRunSummary;
}

export interface PublicSnapshotRequest {
  runId?: string;
  tick: number;
  elapsedMs: number;
  metrics: PublicMetricsSnapshot;
  final?: boolean;
}

export interface PublicSnapshotResponse {
  accepted: boolean;
  snapshotId?: string;
}

export interface PublicEventRequest {
  runId?: string;
  type: "start" | "pause" | "reset" | "preset" | "share" | "download" | "error";
  scenario?: string;
  tick?: number;
  metrics?: Partial<PublicMetricsSnapshot>;
}

export interface PublicEventResponse {
  accepted: boolean;
}

export interface PublicStatsResponse {
  totalRuns: number;
  popularScenario?: string;
  medianSurvivalRate?: number;
  medianDistributionIndex?: number;
}

export interface PublicRunSummary {
  survivalRate: number;
  hierarchyIndex: number;
  distributionIndex: number;
  civilisationStability: number;
  interpretation: string;
}

export interface PublicMetricsSnapshot {
  survivalRate: number;
  averageHunger: number;
  averageTrust: number;
  communicationEdges: number;
  networkDensity: number;
  hierarchyIndex: number;
  distributionIndex: number;
  collectiveIntelligenceScore: number;
  institutionCount: number;
  civilisationStabilityScore: number;
}

const DEFAULT_CONFIG: PublicSimulatorConfig = {
  enabled: true,
  defaultSeed: "first-coordination",
  maxPopulation: 50,
  telemetryEnabled: false,
  snapshotsEnabled: false,
  eventsEnabled: false,
};

const DEFAULT_STATS: PublicStatsResponse = {
  totalRuns: 0,
  popularScenario: "Local deterministic run",
  medianSurvivalRate: undefined,
  medianDistributionIndex: undefined,
};

export class PublicSimulatorApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "PublicSimulatorApiError";
    this.status = status;
  }
}

function userSafeMessage(status?: number): string {
  if (status === 404) return "The public simulator service is not available, so the local simulation will continue.";
  if (status === 429) return "Public simulator telemetry is busy. Local controls remain available.";
  if (status && status >= 500) return "The public simulator service is temporarily unavailable. Local simulation is unaffected.";
  return "Optional public simulator data could not be loaded. The local simulation will continue.";
}

function privacyFilterEvent(payload: PublicEventRequest): PublicEventRequest {
  return {
    runId: payload.runId,
    type: payload.type,
    scenario: payload.scenario,
    tick: payload.tick,
    metrics: payload.metrics
      ? {
          survivalRate: payload.metrics.survivalRate,
          hierarchyIndex: payload.metrics.hierarchyIndex,
          distributionIndex: payload.metrics.distributionIndex,
          civilisationStabilityScore: payload.metrics.civilisationStabilityScore,
        }
      : undefined,
  };
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  if (typeof fetch !== "function") {
    throw new PublicSimulatorApiError("Fetch is unavailable");
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });
  } catch {
    throw new PublicSimulatorApiError("Network unavailable");
  }

  if (!response.ok) {
    throw new PublicSimulatorApiError(userSafeMessage(response.status), response.status);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new PublicSimulatorApiError("The public simulator service returned unreadable data", response.status);
  }
}

async function safeRequest<T>(request: () => Promise<T>, fallback?: T): Promise<PublicApiResult<T>> {
  try {
    return { ok: true, data: await request() };
  } catch (error) {
    const status = error instanceof PublicSimulatorApiError ? error.status : undefined;
    const message = error instanceof PublicSimulatorApiError ? userSafeMessage(status) : userSafeMessage(status);
    return fallback === undefined
      ? { ok: false, degraded: true, message, status }
      : { ok: false, degraded: true, data: fallback, message, status };
  }
}

/** Approved endpoint 1: public simulator configuration. */
export function getPublicSimulatorConfig(): Promise<PublicApiResult<PublicSimulatorConfig>> {
  return safeRequest(() => requestJson<PublicSimulatorConfig>("/api/public/coordination-simulator/config"), DEFAULT_CONFIG);
}

/** Approved endpoint 2: create a privacy-safe public run shell. */
export function createPublicSimulatorRun(payload: PublicRunCreateRequest): Promise<PublicApiResult<PublicRunCreateResponse>> {
  const body: PublicRunCreateRequest = {
    seed: String(payload.seed || "first-coordination"),
    scenario: String(payload.scenario || "Custom"),
    settings: payload.settings ?? {},
  };

  return safeRequest(() =>
    requestJson<PublicRunCreateResponse>("/api/public/coordination-simulator/runs", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );
}

/** Approved endpoint 3: retrieve a public run summary. */
export function getPublicSimulatorRun(runId: string): Promise<PublicApiResult<PublicRunResponse>> {
  const safeRunId = encodeURIComponent(String(runId || ""));
  if (!safeRunId) {
    return Promise.resolve({ ok: false, degraded: true, message: "No public run was selected." });
  }
  return safeRequest(() => requestJson<PublicRunResponse>(`/api/public/coordination-simulator/runs/${safeRunId}`));
}

/** Approved endpoint 4: write a coarse metrics snapshot. No individual agent state is sent. */
export function sendPublicSimulatorSnapshot(payload: PublicSnapshotRequest): Promise<PublicApiResult<PublicSnapshotResponse>> {
  const body: PublicSnapshotRequest = {
    runId: payload.runId,
    tick: Math.max(0, Math.floor(Number(payload.tick) || 0)),
    elapsedMs: Math.max(0, Math.floor(Number(payload.elapsedMs) || 0)),
    metrics: payload.metrics,
    final: Boolean(payload.final),
  };

  return safeRequest(() =>
    requestJson<PublicSnapshotResponse>("/api/public/coordination-simulator/snapshots", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  );
}

/** Approved endpoint 5: write a privacy-filtered event. Detailed node state is deliberately excluded. */
export function sendPublicSimulatorEvent(payload: PublicEventRequest): Promise<PublicApiResult<PublicEventResponse>> {
  return safeRequest(() =>
    requestJson<PublicEventResponse>("/api/public/coordination-simulator/events", {
      method: "POST",
      body: JSON.stringify(privacyFilterEvent(payload)),
    }),
  );
}

/** Approved endpoint 6: public aggregate stats. */
export function getPublicSimulatorStats(): Promise<PublicApiResult<PublicStatsResponse>> {
  return safeRequest(() => requestJson<PublicStatsResponse>("/api/public/coordination-simulator/stats"), DEFAULT_STATS);
}
