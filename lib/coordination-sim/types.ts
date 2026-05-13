export type SimulationStage = 'nodes' | 'edges' | 'coordination' | 'hierarchy' | 'civilisation' | 'distributed_intelligence';

export type CoordinationMode = 'centralized' | 'hierarchical' | 'distributed';

export type AgentRole =
  | 'isolated'
  | 'forager'
  | 'follower'
  | 'coordinator'
  | 'elder'
  | 'scout'
  | 'builder'
  | 'institutional_node';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Agent {
  id: string;
  position: Vec2;
  velocity: Vec2;
  hunger: number;
  energy: number;
  alive: boolean;
  memory: MemoryItem[];
  trust: number;
  intelligence: number;
  cooperation: number;
  leadership: number;
  knownFood: Vec2[];
  knownDanger: Vec2[];
  connections: string[];
  role: AgentRole;
  centrality: number;
}

export interface MemoryItem {
  kind: 'food' | 'danger' | 'shelter' | 'institution' | 'route';
  position: Vec2;
  age: number;
  strength: number;
}

export interface Edge {
  id: string;
  from: string;
  to: string;
  strength: number;
  trust: number;
  disrupted: boolean;
  delay: number;
}

export interface CoordinationGroup {
  id: string;
  memberIds: string[];
  cohesion: number;
  repeatedInteractions: number;
}

export interface HierarchyState {
  active: boolean;
  leaderId?: string;
  levels: number;
  concentration: number;
  dependency: number;
}

export interface CivilisationState {
  active: boolean;
  institutionCount: number;
  infrastructure: number;
  norms: number;
  durableTicks: number;
  stability: number;
}

export interface IntelligenceInversionState {
  active: boolean;
  redundantPaths: number;
  decentralizedSensing: number;
  feedbackLoops: number;
  resilience: number;
}

export interface ResourcePoint {
  id: string;
  position: Vec2;
  amount: number;
}

export interface DangerZone {
  id: string;
  position: Vec2;
  radius: number;
  intensity: number;
}

export interface SimulationSettings {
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
  centralisation: number;
  failurePressure: number;
  communicationDelay: number;
  edgeDisruption: number;
  nodeLoss: number;
}

export interface SimulationMetrics {
  nodeCount: number;
  livingNodes: number;
  edgeCount: number;
  edgeDensity: number;
  clusterFormation: number;
  cohesion: number;
  centralization: number;
  coordinationSpeed: number;
  hierarchyDependency: number;
  resilience: number;
  disruptedPaths: number;
  stability: number;
  inversionProgress: number;
  survivalRate: number;
  averageHunger: number;
  averageTrust: number;
  hierarchyIndex: number;
  distributionIndex: number;
  coordinatorCentrality: number;
  collectiveIntelligence: number;
  institutionCount: number;
  civilisationStability: number;
}

export interface SimulationState {
  seed: string;
  tick: number;
  stage: SimulationStage;
  mode: CoordinationMode;
  settings: SimulationSettings;
  agents: Agent[];
  edges: Edge[];
  groups: CoordinationGroup[];
  hierarchy: HierarchyState;
  civilisation: CivilisationState;
  inversion: IntelligenceInversionState;
  resources: ResourcePoint[];
  dangerZones: DangerZone[];
  metrics: SimulationMetrics;
  annotations: string[];
}

export const stageOrder: SimulationStage[] = [
  'nodes',
  'edges',
  'coordination',
  'hierarchy',
  'civilisation',
  'distributed_intelligence',
];
