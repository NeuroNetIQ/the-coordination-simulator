export const FIRST_COORDINATION_ROUTE = "/simulator/first-coordination" as const;
export const FIRST_COORDINATION_STAGES_ROUTE = "/simulator/first-coordination/stages" as const;

export const STAGE_ORDER = [
  "nodes",
  "edges",
  "coordination",
  "hierarchy",
  "civilisation",
  "distributed_intelligence",
] as const;

export type CoordinationStage = (typeof STAGE_ORDER)[number];

export const MODE_NAMES = ["centralized", "hierarchical", "distributed"] as const;
export type CoordinationMode = (typeof MODE_NAMES)[number];

export const MODE_LABELS: Record<CoordinationMode, string> = {
  centralized: "Centralized coordination",
  hierarchical: "Hierarchical coordination",
  distributed: "Distributed coordination",
};

export type SimulatorParameterKey =
  | "nodeCount"
  | "connectivity"
  | "trust"
  | "centralisation"
  | "communicationSpeed"
  | "failurePressure"
  | "resourceAbundance"
  | "dangerLevel"
  | "communicationRange"
  | "memoryDepth"
  | "intelligenceVariance"
  | "leadershipBias"
  | "cooperationBias"
  | "decentralisationPressure"
  | "aiToolAccess"
  | "animationWorkload";

export type SimulatorParameters = Record<SimulatorParameterKey, number> & {
  comparisonMode: CoordinationMode;
  seed: string;
};

export type ParameterBound = {
  min: number;
  max: number;
  step: number;
  label: string;
  helper: string;
};

export const PARAMETER_BOUNDS: Record<SimulatorParameterKey, ParameterBound> = {
  nodeCount: {
    min: 3,
    max: 50,
    step: 1,
    label: "Population",
    helper: "Population changes are applied on reset so the run stays deterministic.",
  },
  connectivity: {
    min: 0,
    max: 100,
    step: 1,
    label: "Connectivity",
    helper: "Baseline tendency for nodes to form and keep edges.",
  },
  trust: {
    min: 0,
    max: 100,
    step: 1,
    label: "Trust",
    helper: "Higher trust increases memory exchange and edge persistence.",
  },
  centralisation: {
    min: 0,
    max: 100,
    step: 1,
    label: "Centralisation",
    helper: "Higher values make a single coordinator more likely to dominate information.",
  },
  communicationSpeed: {
    min: 1,
    max: 100,
    step: 1,
    label: "Communication speed",
    helper: "How quickly discoveries spread through nearby edges.",
  },
  failurePressure: {
    min: 0,
    max: 100,
    step: 1,
    label: "Failure pressure",
    helper: "Scarcity and danger pressure applied to the group.",
  },
  resourceAbundance: {
    min: 0,
    max: 100,
    step: 1,
    label: "Resource abundance",
    helper: "More resources make survival easier and reveal cooperation effects faster.",
  },
  dangerLevel: {
    min: 0,
    max: 100,
    step: 1,
    label: "Danger level",
    helper: "Higher danger punishes isolated nodes and weak memory sharing.",
  },
  communicationRange: {
    min: 20,
    max: 260,
    step: 1,
    label: "Communication range",
    helper: "Distance within which living agents can exchange information.",
  },
  memoryDepth: {
    min: 1,
    max: 30,
    step: 1,
    label: "Memory depth",
    helper: "How many discoveries each node can remember before old memories expire.",
  },
  intelligenceVariance: {
    min: 0,
    max: 100,
    step: 1,
    label: "Intelligence variance",
    helper: "How uneven individual discovery and planning ability becomes.",
  },
  leadershipBias: {
    min: 0,
    max: 100,
    step: 1,
    label: "Leadership bias",
    helper: "How strongly useful information concentrates into coordinator roles.",
  },
  cooperationBias: {
    min: 0,
    max: 100,
    step: 1,
    label: "Cooperation bias",
    helper: "How often agents share discoveries instead of hoarding them.",
  },
  decentralisationPressure: {
    min: 0,
    max: 100,
    step: 1,
    label: "Decentralisation pressure",
    helper: "Pushes intelligence from pyramid dependency toward a mesh.",
  },
  aiToolAccess: {
    min: 0,
    max: 100,
    step: 1,
    label: "AI / tool access",
    helper: "Represents external cognitive tools that let more nodes solve problems.",
  },
  animationWorkload: {
    min: 15,
    max: 60,
    step: 5,
    label: "Animation workload",
    helper: "Target visual frames per second; simulation ticks remain deterministic.",
  },
};

export const DEFAULT_GUIDED_PARAMETERS: SimulatorParameters = {
  nodeCount: 18,
  connectivity: 42,
  trust: 58,
  centralisation: 36,
  communicationSpeed: 55,
  failurePressure: 36,
  resourceAbundance: 58,
  dangerLevel: 32,
  communicationRange: 118,
  memoryDepth: 10,
  intelligenceVariance: 32,
  leadershipBias: 38,
  cooperationBias: 58,
  decentralisationPressure: 35,
  aiToolAccess: 18,
  animationWorkload: 30,
  comparisonMode: "hierarchical",
  seed: "first-coordination",
};

export const METRIC_NAMES = [
  "survivalRate",
  "averageHunger",
  "averageTrust",
  "communicationEdges",
  "networkDensity",
  "hierarchyIndex",
  "distributionIndex",
  "coordinatorCentrality",
  "collectiveIntelligenceScore",
  "institutionCount",
  "civilisationStabilityScore",
  "resilience",
  "inversionProgress",
] as const;

export const REDUCED_MOTION_DEFAULTS = {
  pauseDecorativeMotion: true,
  reducePulseIntensity: true,
  keepCanvasSimulationAvailable: true,
} as const;

export const STAGE_LABELS: Record<CoordinationStage, { title: string; summary: string; threshold: string; formula: string }> = {
  nodes: {
    title: "Nodes",
    summary: "Agents begin as separate survival units with private hunger, energy, memory, and risk.",
    threshold: "Always present while at least one living node exists.",
    formula: "living_nodes > 0",
  },
  edges: {
    title: "Edges",
    summary: "Communication creates relationships that move discoveries between nodes.",
    threshold: "Visible once network density rises above 5%.",
    formula: "actual_edges / possible_edges",
  },
  coordination: {
    title: "Coordination",
    summary: "Shared information improves survival, food discovery, and danger avoidance.",
    threshold: "Cohesion and survival trend upward together.",
    formula: "density × trust × shared_memory",
  },
  hierarchy: {
    title: "Hierarchy",
    summary: "A coordinator emerges when one node controls a disproportionate share of information flow.",
    threshold: "Hierarchy Index above 45.",
    formula: "max_node_degree / total_edges × 100",
  },
  civilisation: {
    title: "Civilisation",
    summary: "Stable coordination forms institutions: repeated roles, shelters, builders, and durable routines.",
    threshold: "Stability above 55 with at least one institution.",
    formula: "survival + trust + density + institutions - danger_deaths",
  },
  distributed_intelligence: {
    title: "Distributed intelligence",
    summary: "The inversion begins when intelligence spreads through tools and peers instead of depending on one center.",
    threshold: "Distribution Index exceeds Hierarchy Index.",
    formula: "network_density × average_trust × (1 - hierarchy_normalized) × 100",
  },
};

export const clampNumber = (value: unknown, min: number, max: number): number => {
  let numeric: number;
  if (typeof value === "number") numeric = value;
  else if (typeof value === "string") numeric = Number(value.trim());
  else numeric = Number.NaN;

  if (!Number.isFinite(numeric)) return min;
  return Math.min(max, Math.max(min, numeric));
};

export const clampParameter = (key: SimulatorParameterKey, value: unknown): number => {
  const bound = PARAMETER_BOUNDS[key];
  const clamped = clampNumber(value, bound.min, bound.max);
  const stepped = Math.round(clamped / bound.step) * bound.step;
  return clampNumber(stepped, bound.min, bound.max);
};

export const clampMode = (value: unknown): CoordinationMode => {
  return MODE_NAMES.includes(value as CoordinationMode) ? (value as CoordinationMode) : DEFAULT_GUIDED_PARAMETERS.comparisonMode;
};

export const sanitizeSeed = (value: unknown): string => {
  const raw = typeof value === "string" ? value : DEFAULT_GUIDED_PARAMETERS.seed;
  const clean = raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
  return clean.length > 0 ? clean : DEFAULT_GUIDED_PARAMETERS.seed;
};

export const clampParameters = (input: Partial<Record<keyof SimulatorParameters, unknown>> = {}): SimulatorParameters => {
  const next = { ...DEFAULT_GUIDED_PARAMETERS };
  (Object.keys(PARAMETER_BOUNDS) as SimulatorParameterKey[]).forEach((key) => {
    next[key] = clampParameter(key, input[key] ?? next[key]);
  });
  next.comparisonMode = clampMode(input.comparisonMode ?? next.comparisonMode);
  next.seed = sanitizeSeed(input.seed ?? next.seed);
  return next;
};
