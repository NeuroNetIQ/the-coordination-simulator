export type AgentRole =
  | 'isolated'
  | 'forager'
  | 'follower'
  | 'coordinator'
  | 'elder'
  | 'scout'
  | 'builder'
  | 'institutional_node';

export type StageId =
  | 'nodes'
  | 'edges'
  | 'coordination'
  | 'hierarchy'
  | 'civilisation'
  | 'distributed_intelligence';

export type Vec2 = { x: number; y: number };

export type Agent = {
  id: number;
  position: Vec2;
  velocity: Vec2;
  hunger: number;
  energy: number;
  alive: boolean;
  memory: number;
  trust: number;
  intelligence: number;
  cooperation: number;
  leadership: number;
  knownFood: Vec2[];
  knownDanger: Vec2[];
  connections: number[];
  role: AgentRole;
  centrality: number;
  age: number;
  deathCause?: 'hunger' | 'danger';
};

export type Edge = {
  a: number;
  b: number;
  strength: number;
  age: number;
  disrupted: boolean;
};

export type Food = { id: number; position: Vec2; amount: number };
export type Danger = { id: number; position: Vec2; radius: number; intensity: number };
export type Shelter = { position: Vec2; radius: number };

export type SimSettings = {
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
  communicationSpeed: number;
  failurePressure: number;
  centralisation: number;
};

export type SimWorld = {
  width: number;
  height: number;
  agents: Agent[];
  edges: Edge[];
  food: Food[];
  danger: Danger[];
  shelter?: Shelter;
  seed: string;
  tick: number;
  stage: StageId;
  settings: SimSettings;
};

export type MetricsSnapshot = {
  tick: number;
  stage: StageId;
  nodeCount: number;
  livingNodes: number;
  edgeCount: number;
  edgeDensity: number;
  cohesion: number;
  clusterFormation: number;
  centralityConcentration: number;
  coordinationSpeed: number;
  hierarchyDepth: number;
  stability: number;
  disruptedPaths: number;
  resilience: number;
  hierarchyDependency: number;
  inversionProgress: number;
  survivalRate: number;
  averageHunger: number;
  averageTrust: number;
  communicationEdges: number;
  networkDensity: number;
  hierarchyIndex: number;
  distributionIndex: number;
  coordinatorCentrality: number;
  collectiveIntelligence: number;
  institutionCount: number;
  civilisationStability: number;
  explanations: Record<string, string>;
};

export type ScenarioPreset = {
  id: string;
  label: string;
  seed: string;
  settings: SimSettings;
  summary: string;
};

export const DEFAULT_SETTINGS: SimSettings = {
  population: 3,
  resourceAbundance: 52,
  dangerLevel: 24,
  communicationRange: 120,
  trust: 48,
  memoryDepth: 8,
  intelligenceVariance: 35,
  leadershipBias: 35,
  cooperationBias: 45,
  decentralisationPressure: 25,
  aiToolAccess: 0,
  communicationSpeed: 55,
  failurePressure: 20,
  centralisation: 35,
};

export const SETTING_BOUNDS: Record<keyof SimSettings, [number, number]> = {
  population: [3, 50],
  resourceAbundance: [0, 100],
  dangerLevel: [0, 100],
  communicationRange: [35, 260],
  trust: [0, 100],
  memoryDepth: [1, 24],
  intelligenceVariance: [0, 100],
  leadershipBias: [0, 100],
  cooperationBias: [0, 100],
  decentralisationPressure: [0, 100],
  aiToolAccess: [0, 100],
  communicationSpeed: [1, 100],
  failurePressure: [0, 100],
  centralisation: [0, 100],
};

export const STAGE_ORDER: StageId[] = [
  'nodes',
  'edges',
  'coordination',
  'hierarchy',
  'civilisation',
  'distributed_intelligence',
];

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampSettings(input: Partial<SimSettings>): SimSettings {
  const next = { ...DEFAULT_SETTINGS, ...input };
  const result = {} as SimSettings;
  (Object.keys(SETTING_BOUNDS) as (keyof SimSettings)[]).forEach((key) => {
    const [min, max] = SETTING_BOUNDS[key];
    result[key] = Math.round(clamp(Number(next[key]), min, max)) as never;
  });
  return result;
}
