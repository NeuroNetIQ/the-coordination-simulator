import type { CoordinationStage, SimulatorParameters } from "./constants";

export type Vec2 = { x: number; y: number };

export type AgentRole =
  | "isolated"
  | "forager"
  | "follower"
  | "coordinator"
  | "elder"
  | "scout"
  | "builder"
  | "institutional_node";

export type MemoryKind = "food" | "danger" | "shelter";

export type AgentMemory = {
  kind: MemoryKind;
  position: Vec2;
  strength: number;
  age: number;
};

export type Agent = {
  id: string;
  position: Vec2;
  velocity: Vec2;
  hunger: number;
  energy: number;
  alive: boolean;
  memory: AgentMemory[];
  trust: number;
  intelligence: number;
  cooperation: number;
  leadership: number;
  knownFood: Vec2[];
  knownDanger: Vec2[];
  connections: string[];
  role: AgentRole;
  centrality: number;
  dangerDeaths: number;
};

export type Resource = { id: string; position: Vec2; amount: number };
export type DangerZone = { id: string; position: Vec2; radius: number; pressure: number };
export type Shelter = { id: string; position: Vec2; radius: number; strength: number };
export type Edge = { a: string; b: string; strength: number; age: number };

export type SimulationMetrics = {
  tick: number;
  stage: CoordinationStage;
  survivalRate: number;
  averageHunger: number;
  averageTrust: number;
  communicationEdges: number;
  networkDensity: number;
  hierarchyIndex: number;
  distributionIndex: number;
  coordinatorCentrality: number;
  collectiveIntelligenceScore: number;
  institutionCount: number;
  civilisationStabilityScore: number;
  resilience: number;
  inversionProgress: number;
  cohesion: number;
  centralization: number;
  edgeDensity: number;
  hierarchyDependency: number;
};

export type SimulationState = {
  seed: string;
  settings: SimulatorParameters;
  width: number;
  height: number;
  tick: number;
  agents: Agent[];
  resources: Resource[];
  dangerZones: DangerZone[];
  shelters: Shelter[];
  edges: Edge[];
  metrics: SimulationMetrics;
};

export type Preset = {
  id: string;
  label: string;
  description: string;
  parameters: SimulatorParameters;
};
