export type BrowserClass = 'mobile' | 'tablet' | 'desktop';

export interface SimulatorWorkloadSettings {
  population: number;
  communicationRange: number;
  trust: number;
  leadershipBias: number;
  cooperationBias: number;
  decentralisationPressure: number;
  aiToolAccess: number;
  showLabels?: boolean;
  showEdges?: boolean;
  showMemory?: boolean;
  showRoles?: boolean;
  showHierarchy?: boolean;
  showDistributionMesh?: boolean;
}

export interface SimulatorRenderBudget {
  browserClass: BrowserClass;
  maxAgents: number;
  maxRenderedEdges: number;
  maxComputedEdges: number;
  maxFood: number;
  maxDangerZones: number;
  maxMemoryItemsPerAgent: number;
  maxCanvasDpr: number;
  targetFps: number;
  reactMetricsHz: number;
  maxLabels: number;
  maxTrailPoints: number;
  maxPointerHitTests: number;
}

export interface WorkloadClampResult<T extends SimulatorWorkloadSettings = SimulatorWorkloadSettings> {
  settings: T;
  budget: SimulatorRenderBudget;
  warnings: string[];
  estimatedPossibleEdges: number;
  estimatedRenderedEdges: number;
  denseGraphMode: boolean;
}

export const SIMULATOR_SAFE_BOUNDS = {
  population: { min: 3, max: 50 },
  communicationRange: { min: 24, max: 240 },
  trust: { min: 0, max: 1 },
  leadershipBias: { min: 0, max: 1 },
  cooperationBias: { min: 0, max: 1 },
  decentralisationPressure: { min: 0, max: 1 },
  aiToolAccess: { min: 0, max: 1 },
  denseGraphEdgeThreshold: 220,
  labelDensityThreshold: 32,
} as const;

const DESKTOP_BUDGET: SimulatorRenderBudget = {
  browserClass: 'desktop',
  maxAgents: 50,
  maxRenderedEdges: 260,
  maxComputedEdges: 420,
  maxFood: 140,
  maxDangerZones: 18,
  maxMemoryItemsPerAgent: 26,
  maxCanvasDpr: 2,
  targetFps: 60,
  reactMetricsHz: 6,
  maxLabels: 32,
  maxTrailPoints: 500,
  maxPointerHitTests: 120,
};

const TABLET_BUDGET: SimulatorRenderBudget = {
  browserClass: 'tablet',
  maxAgents: 42,
  maxRenderedEdges: 190,
  maxComputedEdges: 320,
  maxFood: 110,
  maxDangerZones: 14,
  maxMemoryItemsPerAgent: 22,
  maxCanvasDpr: 1.75,
  targetFps: 45,
  reactMetricsHz: 5,
  maxLabels: 24,
  maxTrailPoints: 360,
  maxPointerHitTests: 96,
};

const MOBILE_BUDGET: SimulatorRenderBudget = {
  browserClass: 'mobile',
  maxAgents: 34,
  maxRenderedEdges: 130,
  maxComputedEdges: 220,
  maxFood: 80,
  maxDangerZones: 10,
  maxMemoryItemsPerAgent: 18,
  maxCanvasDpr: 1.5,
  targetFps: 30,
  reactMetricsHz: 4,
  maxLabels: 14,
  maxTrailPoints: 220,
  maxPointerHitTests: 72,
};

export function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(max, Math.max(min, numeric));
}

export function possibleUndirectedEdges(nodeCount: number): number {
  if (!Number.isFinite(nodeCount) || nodeCount < 2) return 0;
  const n = Math.floor(nodeCount);
  return (n * (n - 1)) / 2;
}

export function detectBrowserClass(width?: number, coarsePointer?: boolean): BrowserClass {
  const safeWidth = Number.isFinite(width) && width ? width : 1280;
  if (safeWidth < 720 || coarsePointer) return 'mobile';
  if (safeWidth < 1080) return 'tablet';
  return 'desktop';
}

export function getRenderBudget(browserClass: BrowserClass): SimulatorRenderBudget {
  if (browserClass === 'mobile') return { ...MOBILE_BUDGET };
  if (browserClass === 'tablet') return { ...TABLET_BUDGET };
  return { ...DESKTOP_BUDGET };
}

function clamp01(value: unknown, fallback: number): number {
  return clampNumber(value, 0, 1, fallback);
}

export function clampSimulatorWorkload<T extends SimulatorWorkloadSettings>(
  rawSettings: T,
  browserClass: BrowserClass = 'desktop',
): WorkloadClampResult<T> {
  const budget = getRenderBudget(browserClass);
  const warnings: string[] = [];

  const requestedPopulation = clampNumber(
    rawSettings.population,
    SIMULATOR_SAFE_BOUNDS.population.min,
    SIMULATOR_SAFE_BOUNDS.population.max,
    SIMULATOR_SAFE_BOUNDS.population.min,
  );
  const population = Math.min(Math.floor(requestedPopulation), budget.maxAgents);
  if (population !== requestedPopulation) {
    warnings.push(`Population capped at ${population} for ${browserClass} responsiveness.`);
  }

  const communicationRange = clampNumber(
    rawSettings.communicationRange,
    SIMULATOR_SAFE_BOUNDS.communicationRange.min,
    SIMULATOR_SAFE_BOUNDS.communicationRange.max,
    120,
  );
  if (communicationRange !== rawSettings.communicationRange) {
    warnings.push('Communication range was clamped to the safe visual range.');
  }

  const trust = clamp01(rawSettings.trust, 0.5);
  const leadershipBias = clamp01(rawSettings.leadershipBias, 0.45);
  const cooperationBias = clamp01(rawSettings.cooperationBias, 0.55);
  const decentralisationPressure = clamp01(rawSettings.decentralisationPressure, 0.35);
  const aiToolAccess = clamp01(rawSettings.aiToolAccess, 0.15);

  const estimatedPossibleEdges = possibleUndirectedEdges(population);
  const connectivityPressure = Math.min(
    1,
    0.22 + communicationRange / SIMULATOR_SAFE_BOUNDS.communicationRange.max * 0.35 + trust * 0.25 + cooperationBias * 0.18,
  );
  const estimatedComputedEdges = Math.ceil(estimatedPossibleEdges * connectivityPressure);
  const estimatedRenderedEdges = Math.min(estimatedComputedEdges, budget.maxRenderedEdges);
  const denseGraphMode = estimatedComputedEdges > SIMULATOR_SAFE_BOUNDS.denseGraphEdgeThreshold || population > SIMULATOR_SAFE_BOUNDS.labelDensityThreshold;

  if (estimatedComputedEdges > budget.maxComputedEdges) {
    warnings.push(`Network work capped at ${budget.maxComputedEdges} candidate edges to avoid browser stalls.`);
  }
  if (denseGraphMode) {
    warnings.push('Dense graph mode reduces labels and fades weaker links so the mesh remains readable.');
  }

  const settings = {
    ...rawSettings,
    population,
    communicationRange,
    trust,
    leadershipBias,
    cooperationBias,
    decentralisationPressure,
    aiToolAccess,
    showLabels: rawSettings.showLabels === false ? false : !denseGraphMode,
    showEdges: rawSettings.showEdges !== false,
    showMemory: rawSettings.showMemory === true && !denseGraphMode,
    showRoles: rawSettings.showRoles === true && population <= budget.maxLabels,
    showHierarchy: rawSettings.showHierarchy !== false,
    showDistributionMesh: rawSettings.showDistributionMesh === true && estimatedRenderedEdges <= budget.maxRenderedEdges,
  } as T;

  return {
    settings,
    budget,
    warnings,
    estimatedPossibleEdges,
    estimatedRenderedEdges,
    denseGraphMode,
  };
}

export function shouldRenderEdge(edgeStrength: number, edgeIndex: number, totalEdges: number, budget: SimulatorRenderBudget): boolean {
  if (totalEdges <= budget.maxRenderedEdges) return true;
  if (!Number.isFinite(edgeStrength)) return false;
  const normalizedStrength = Math.max(0, Math.min(1, edgeStrength));
  const strongEnough = normalizedStrength >= 0.42;
  if (strongEnough && edgeIndex < budget.maxComputedEdges) return true;
  const stride = Math.max(2, Math.ceil(totalEdges / budget.maxRenderedEdges));
  return edgeIndex % stride === 0 && edgeIndex / stride < budget.maxRenderedEdges;
}

export function capArrayForBudget<T>(items: readonly T[], maxItems: number): T[] {
  if (!Array.isArray(items)) return [];
  if (items.length <= maxItems) return items.slice();
  return items.slice(0, Math.max(0, maxItems));
}
