export type StageId =
  | 'nodes'
  | 'edges'
  | 'coordination'
  | 'hierarchy'
  | 'civilisation'
  | 'distributed_intelligence';

export type SimulatorParameters = {
  nodeCount: number;
  connectivity: number;
  trust: number;
  centralisation: number;
  communicationSpeed: number;
  failurePressure: number;
};

export type SimNode = {
  id: string;
  x: number;
  y: number;
  role: string;
  energy: number;
  failed: boolean;
  centrality: number;
};

export type SimEdge = {
  id: string;
  source: string;
  target: string;
  strength: number;
  disrupted: boolean;
};

export type CoordinationGroup = {
  id: string;
  nodeIds: string[];
  cohesion: number;
};

export type SimulatorState = {
  seed: string;
  version: string;
  stage: StageId;
  step: number;
  parameters: SimulatorParameters;
  nodes: SimNode[];
  edges: SimEdge[];
  groups: CoordinationGroup[];
  hierarchyRootId: string | null;
  institutions: string[];
  inversionProgress: number;
  metrics: SimulatorMetrics;
};

export type SimulatorMetrics = {
  nodeCount: number;
  edgeCount: number;
  density: number;
  clusterCohesion: number;
  centrality: number;
  coordinationSpeed: number;
  resilience: number;
  disruptedPaths: number;
  hierarchyDependency: number;
  inversionProgress: number;
};

export const simulatorVersion = 'first-coordination-v1-local';

export const stageOrder: StageId[] = [
  'nodes',
  'edges',
  'coordination',
  'hierarchy',
  'civilisation',
  'distributed_intelligence',
];

export const stageLabels: Record<StageId, string> = {
  nodes: '1. Node formation',
  edges: '2. Edge creation',
  coordination: '3. Coordination emergence',
  hierarchy: '4. Hierarchy formation',
  civilisation: '5. Civilisational scaling',
  distributed_intelligence: '6. Distributed intelligence',
};

export const stageRecaps: Record<StageId, string> = {
  nodes: 'Primitive agents appear as separate survival units. Nothing has coordinated yet.',
  edges: 'Nodes begin to sense each other. Communication creates edges: the first social infrastructure.',
  coordination: 'Repeated edges become clusters, flows, shared memory, and synchronised movement.',
  hierarchy: 'A node with routing advantage becomes central. Hierarchy appears when information control concentrates.',
  civilisation: 'Durable coordination hardens into institutions, norms, infrastructure, and inherited roles.',
  distributed_intelligence: 'The inversion begins: intelligence spreads through many sensing nodes, redundant paths, tools, and local feedback loops.',
};

export const defaultParameters: SimulatorParameters = {
  nodeCount: 18,
  connectivity: 54,
  trust: 62,
  centralisation: 42,
  communicationSpeed: 55,
  failurePressure: 25,
};

export const parameterBounds: Record<keyof SimulatorParameters, { min: number; max: number; step: number }> = {
  nodeCount: { min: 3, max: 50, step: 1 },
  connectivity: { min: 0, max: 100, step: 1 },
  trust: { min: 0, max: 100, step: 1 },
  centralisation: { min: 0, max: 100, step: 1 },
  communicationSpeed: { min: 0, max: 100, step: 1 },
  failurePressure: { min: 0, max: 100, step: 1 },
};

export function clamp(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function clampParameters(parameters: Partial<SimulatorParameters>): SimulatorParameters {
  const merged = { ...defaultParameters, ...parameters };
  return {
    nodeCount: Math.round(clamp(merged.nodeCount, parameterBounds.nodeCount.min, parameterBounds.nodeCount.max)),
    connectivity: clamp(merged.connectivity, 0, 100),
    trust: clamp(merged.trust, 0, 100),
    centralisation: clamp(merged.centralisation, 0, 100),
    communicationSpeed: clamp(merged.communicationSpeed, 0, 100),
    failurePressure: clamp(merged.failurePressure, 0, 100),
  };
}

function hashSeed(seed: string) {
  let h = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    h ^= seed.charCodeAt(index);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: string) {
  let state = hashSeed(seed) || 1;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normaliseSeed(seed?: string | null) {
  const clean = String(seed || '').replace(/[^a-zA-Z0-9-_]/g, '').slice(0, 48);
  return clean || 'first-coordination';
}

function stageIndex(stage: StageId) {
  return Math.max(0, stageOrder.indexOf(stage));
}

export function deriveSimulation(stage: StageId, parametersInput: Partial<SimulatorParameters> = defaultParameters, seedInput = 'first-coordination', step = 0): SimulatorState {
  const parameters = clampParameters(parametersInput);
  const seed = normaliseSeed(seedInput);
  const random = rng(`${seed}:${stage}:${step}:${parameters.nodeCount}:${parameters.connectivity}:${parameters.trust}:${parameters.centralisation}`);
  const index = stageIndex(stage);
  const nodeCount = parameters.nodeCount;
  const nodes: SimNode[] = [];
  const centreX = 50;
  const centreY = 50;
  const ring = index < 2 ? 34 : 24;
  const hierarchyPull = index >= 3 ? parameters.centralisation / 100 : 0;
  const inversionPush = index >= 5 ? (100 - parameters.centralisation + parameters.trust) / 220 : 0;

  for (let i = 0; i < nodeCount; i += 1) {
    const angle = (Math.PI * 2 * i) / nodeCount + random() * 0.18;
    const localRing = ring + (random() - 0.5) * 16;
    const clusterOffset = index >= 2 ? Math.floor(i / Math.max(3, Math.ceil(nodeCount / 4))) * 0.45 : 0;
    const hierarchyX = centreX + Math.cos(angle + clusterOffset) * localRing * (1 - hierarchyPull * 0.45) + (random() - 0.5) * 4;
    const hierarchyY = centreY + Math.sin(angle + clusterOffset) * localRing * (1 - hierarchyPull * 0.45) + (random() - 0.5) * 4;
    const meshX = centreX + Math.cos(angle) * (24 + random() * 18);
    const meshY = centreY + Math.sin(angle) * (18 + random() * 20);
    const x = index >= 5 ? hierarchyX * (1 - inversionPush) + meshX * inversionPush : hierarchyX;
    const y = index >= 5 ? hierarchyY * (1 - inversionPush) + meshY * inversionPush : hierarchyY;
    const isRoot = i === 0 && index >= 3;
    const failed = parameters.failurePressure > 55 && random() < (parameters.failurePressure - 48) / 190;
    nodes.push({
      id: `n${i + 1}`,
      x: clamp(x, 6, 94),
      y: clamp(y, 8, 92),
      role: isRoot ? 'coordinator' : index >= 4 && i % 7 === 0 ? 'institutional_node' : index >= 5 ? 'peer-sensor' : index >= 2 ? 'forager' : 'isolated',
      energy: failed ? 12 : Math.round(55 + random() * 40 - parameters.failurePressure * 0.22),
      failed,
      centrality: 0,
    });
  }

  const edges: SimEdge[] = [];
  if (index >= 1) {
    const baseProbability = (parameters.connectivity / 100) * (parameters.trust / 100) * (0.3 + index * 0.14);
    const hierarchyBoost = index >= 3 ? parameters.centralisation / 100 : 0;
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const distanceScore = clamp(1 - distance / 62, 0, 1);
        const rootLink = index >= 3 && (i === 0 || j === 0);
        const meshLink = index >= 5 && (Math.abs(i - j) <= 2 || (i + j + step) % 9 === 0);
        const chance = baseProbability * distanceScore + (rootLink ? hierarchyBoost * 0.72 : 0) + (meshLink ? 0.35 : 0);
        if (!a.failed && !b.failed && random() < clamp(chance, 0, 0.95)) {
          const disrupted = parameters.failurePressure > 40 && random() < parameters.failurePressure / 310;
          edges.push({
            id: `e-${a.id}-${b.id}`,
            source: a.id,
            target: b.id,
            strength: clamp((parameters.trust + parameters.communicationSpeed) / 200 + random() * 0.25 - (disrupted ? 0.3 : 0), 0.05, 1),
            disrupted,
          });
        }
      }
    }
  }

  for (const edge of edges) {
    const source = nodes.find((node) => node.id === edge.source);
    const target = nodes.find((node) => node.id === edge.target);
    if (source) source.centrality += 1;
    if (target) target.centrality += 1;
  }

  const groups: CoordinationGroup[] = [];
  if (index >= 2) {
    const groupCount = Math.max(1, Math.min(5, Math.ceil(nodeCount / 8)));
    for (let groupIndex = 0; groupIndex < groupCount; groupIndex += 1) {
      const nodeIds = nodes.filter((_, nodeIndex) => nodeIndex % groupCount === groupIndex && !nodes[nodeIndex].failed).map((node) => node.id);
      groups.push({ id: `g${groupIndex + 1}`, nodeIds, cohesion: clamp((parameters.trust + parameters.connectivity + parameters.communicationSpeed) / 300, 0, 1) });
    }
  }

  const hierarchyRootId = index >= 3 ? 'n1' : null;
  const institutions = index >= 4 ? ['shared memory', 'routing norm', 'resource store'].slice(0, Math.max(1, Math.round((parameters.trust + parameters.centralisation) / 70))) : [];
  const inversionProgress = index >= 5 ? clamp((parameters.trust + parameters.connectivity + parameters.communicationSpeed + (100 - parameters.centralisation) - parameters.failurePressure * 0.35) / 3.4, 0, 100) : 0;
  const stateWithoutMetrics = { seed, version: simulatorVersion, stage, step, parameters, nodes, edges, groups, hierarchyRootId, institutions, inversionProgress };
  return { ...stateWithoutMetrics, metrics: calculateMetrics(stateWithoutMetrics) };
}

export function calculateMetrics(state: Omit<SimulatorState, 'metrics'>): SimulatorMetrics {
  const living = state.nodes.filter((node) => !node.failed);
  const n = living.length;
  const possibleEdges = n < 2 ? 0 : (n * (n - 1)) / 2;
  const activeEdges = state.edges.filter((edge) => !edge.disrupted);
  const edgeCount = activeEdges.length;
  const density = possibleEdges === 0 ? 0 : edgeCount / possibleEdges;
  const maxDegree = living.reduce((max, node) => Math.max(max, node.centrality), 0);
  // Educational approximation: hierarchy is dominance of the most connected route over all active routes.
  const hierarchyDependency = edgeCount === 0 ? 0 : clamp((maxDegree / Math.max(1, edgeCount)) * 100, 0, 100);
  const clusterCohesion = state.groups.length === 0 ? 0 : state.groups.reduce((sum, group) => sum + group.cohesion, 0) / state.groups.length;
  const disruptedPaths = state.edges.filter((edge) => edge.disrupted).length;
  const coordinationSpeed = clamp((state.parameters.communicationSpeed / 100) * density * (state.parameters.trust / 100) * 100, 0, 100);
  const resilience = clamp((density * 45 + state.parameters.trust * 0.28 + state.inversionProgress * 0.35 - state.parameters.failurePressure * 0.38 - hierarchyDependency * 0.12), 0, 100);
  return {
    nodeCount: n,
    edgeCount,
    density: Math.round(density * 100),
    clusterCohesion: Math.round(clusterCohesion * 100),
    centrality: Math.round(hierarchyDependency),
    coordinationSpeed: Math.round(coordinationSpeed),
    resilience: Math.round(resilience),
    disruptedPaths,
    hierarchyDependency: Math.round(hierarchyDependency),
    inversionProgress: Math.round(state.inversionProgress),
  };
}

export function nextStage(stage: StageId) {
  return stageOrder[Math.min(stageOrder.length - 1, stageIndex(stage) + 1)];
}

export function previousStage(stage: StageId) {
  return stageOrder[Math.max(0, stageIndex(stage) - 1)];
}

export function encodeReplayRun(state: SimulatorState) {
  const payload = {
    seed: state.seed,
    version: state.version,
    stage: state.stage,
    step: state.step,
    parameters: state.parameters,
    metrics: state.metrics,
  };
  if (typeof Buffer !== 'undefined') return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return btoa(JSON.stringify(payload)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export function decodeReplayRun(runId: string) {
  try {
    const normalised = String(runId || '').replace(/-/g, '+').replace(/_/g, '/');
    const json = typeof Buffer !== 'undefined' ? Buffer.from(normalised, 'base64').toString('utf8') : atob(normalised);
    const parsed = JSON.parse(json) as { seed?: string; stage?: StageId; step?: number; parameters?: Partial<SimulatorParameters> };
    const stage = stageOrder.includes(parsed.stage as StageId) ? (parsed.stage as StageId) : 'nodes';
    return deriveSimulation(stage, parsed.parameters || defaultParameters, normaliseSeed(parsed.seed), clamp(Number(parsed.step || 0), 0, 100000));
  } catch {
    return null;
  }
}
