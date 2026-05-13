export type CoordinationMode = "centralized" | "hierarchical" | "distributed";

export type ComparisonSettings = {
  mode: CoordinationMode;
  seed: string;
  failurePressure: number;
  communicationDelay: number;
  edgeDisruption: number;
  nodeLoss: number;
};

export type ComparisonNode = {
  id: number;
  x: number;
  y: number;
  alive: boolean;
  load: number;
  influence: number;
  label: string;
};

export type ComparisonEdge = {
  from: number;
  to: number;
  strength: number;
  disrupted: boolean;
};

export type ComparisonMetrics = {
  speed: number;
  resilience: number;
  control: number;
  adaptability: number;
  stability: number;
  survivingNodes: number;
  activeEdges: number;
};

export type ComparisonState = {
  mode: CoordinationMode;
  label: string;
  description: string;
  tradeoff: string;
  nodes: ComparisonNode[];
  edges: ComparisonEdge[];
  metrics: ComparisonMetrics;
};

const MODE_LABELS: Record<CoordinationMode, string> = {
  centralized: "Centralized",
  hierarchical: "Hierarchical",
  distributed: "Distributed",
};

const MODE_DESCRIPTIONS: Record<CoordinationMode, string> = {
  centralized:
    "One high-control hub routes most decisions. It is fast while the hub survives, but fragile when pressure reaches the center.",
  hierarchical:
    "Several layers relay information through coordinators. It balances efficiency and scale, but delay and control accumulate upward.",
  distributed:
    "Many peers share information across a mesh. It is less commanding, but adapts when individual nodes or edges fail.",
};

const MODE_TRADEOFFS: Record<CoordinationMode, string> = {
  centralized:
    "Speed and efficiency are purchased with dependency. Remove the hub and the system loses orientation quickly.",
  hierarchical:
    "Control improves coordination at scale, yet each layer introduces communication delay and political bottlenecks.",
  distributed:
    "Local intelligence reduces single points of failure. Consensus may be slower, but resilience and adaptability rise under disruption.",
};

function clamp(value: number, min = 0, max = 100): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRandom(seed: string): () => number {
  let state = hashSeed(seed) || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 1000000) / 1000000;
  };
}

function makeNode(id: number, x: number, y: number, label: string, influence: number): ComparisonNode {
  return { id, x, y, alive: true, load: 0, influence, label };
}

function applyFailure(nodes: ComparisonNode[], edges: ComparisonEdge[], settings: ComparisonSettings): void {
  const rand = createRandom(`${settings.seed}:${settings.mode}:failure`);
  const pressure = clamp(settings.failurePressure) / 100;
  const requestedNodeLoss = Math.round((clamp(settings.nodeLoss) / 100) * nodes.length);
  const vulnerable = [...nodes].sort((a, b) => {
    if (settings.mode === "centralized") return b.influence - a.influence || a.id - b.id;
    if (settings.mode === "hierarchical") return b.influence - a.influence || rand() - 0.5;
    return rand() - 0.5;
  });

  const pressureLoss = Math.floor(pressure * (settings.mode === "distributed" ? 2 : 4));
  const totalLoss = Math.min(nodes.length - 1, Math.max(requestedNodeLoss, pressureLoss));
  const lost = new Set(vulnerable.slice(0, totalLoss).map((node) => node.id));

  for (const node of nodes) {
    if (lost.has(node.id)) node.alive = false;
    node.load = node.alive ? clamp(node.influence * 35 + pressure * 65, 0, 100) : 0;
  }

  const disruption = clamp(settings.edgeDisruption) / 100;
  const modeFragility = settings.mode === "centralized" ? 0.35 : settings.mode === "hierarchical" ? 0.22 : 0.1;
  for (const edge of edges) {
    const endpointLost = lost.has(edge.from) || lost.has(edge.to);
    const disruptedByPressure = rand() < disruption + pressure * modeFragility;
    edge.disrupted = endpointLost || disruptedByPressure;
    if (edge.disrupted) edge.strength = Math.max(0, edge.strength * 0.18);
  }
}

function buildCentralized(): { nodes: ComparisonNode[]; edges: ComparisonEdge[] } {
  const nodes = [makeNode(0, 50, 50, "hub", 1)];
  const radius = 34;
  for (let i = 1; i <= 10; i += 1) {
    const angle = (Math.PI * 2 * (i - 1)) / 10;
    nodes.push(makeNode(i, 50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius, "spoke", 0.25));
  }
  const edges = nodes.slice(1).map((node) => ({ from: 0, to: node.id, strength: 0.92, disrupted: false }));
  return { nodes, edges };
}

function buildHierarchical(): { nodes: ComparisonNode[]; edges: ComparisonEdge[] } {
  const nodes = [makeNode(0, 50, 14, "council", 0.95)];
  for (let i = 0; i < 3; i += 1) nodes.push(makeNode(i + 1, 24 + i * 26, 42, "coordinator", 0.68));
  for (let i = 0; i < 9; i += 1) nodes.push(makeNode(i + 4, 14 + (i % 9) * 9, 74, "worker", 0.28));
  const edges: ComparisonEdge[] = [];
  for (let i = 1; i <= 3; i += 1) edges.push({ from: 0, to: i, strength: 0.86, disrupted: false });
  for (let i = 4; i < nodes.length; i += 1) edges.push({ from: 1 + ((i - 4) % 3), to: i, strength: 0.72, disrupted: false });
  edges.push({ from: 1, to: 2, strength: 0.42, disrupted: false }, { from: 2, to: 3, strength: 0.42, disrupted: false });
  return { nodes, edges };
}

function buildDistributed(): { nodes: ComparisonNode[]; edges: ComparisonEdge[] } {
  const nodes: ComparisonNode[] = [];
  const radius = 33;
  for (let i = 0; i < 12; i += 1) {
    const angle = (Math.PI * 2 * i) / 12;
    nodes.push(makeNode(i, 50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius, "peer", 0.46));
  }
  nodes.push(makeNode(12, 50, 50, "shared memory", 0.52));
  const edges: ComparisonEdge[] = [];
  for (let i = 0; i < 12; i += 1) {
    edges.push({ from: i, to: (i + 1) % 12, strength: 0.72, disrupted: false });
    edges.push({ from: i, to: 12, strength: 0.48, disrupted: false });
    if (i % 2 === 0) edges.push({ from: i, to: (i + 3) % 12, strength: 0.46, disrupted: false });
  }
  return { nodes, edges };
}

function calculateMetrics(mode: CoordinationMode, nodes: ComparisonNode[], edges: ComparisonEdge[], settings: ComparisonSettings): ComparisonMetrics {
  const survivingNodes = nodes.filter((node) => node.alive).length;
  const activeEdges = edges.filter((edge) => !edge.disrupted && edge.strength > 0.2).length;
  const survival = nodes.length === 0 ? 0 : survivingNodes / nodes.length;
  const edgeRatio = edges.length === 0 ? 0 : activeEdges / edges.length;
  const delay = clamp(settings.communicationDelay) / 100;
  const pressure = clamp(settings.failurePressure) / 100;

  const base =
    mode === "centralized"
      ? { speed: 88, resilience: 35, control: 94, adaptability: 32, stability: 56 }
      : mode === "hierarchical"
        ? { speed: 68, resilience: 58, control: 76, adaptability: 55, stability: 66 }
        : { speed: 54, resilience: 86, control: 46, adaptability: 88, stability: 78 };

  const hubAlive = mode !== "centralized" || nodes[0]?.alive;
  const topAlive = mode !== "hierarchical" || nodes.slice(0, 4).some((node) => node.alive);
  const centralFailurePenalty = hubAlive ? 0 : 38;
  const hierarchyPenalty = topAlive ? 0 : 20;

  return {
    speed: clamp(base.speed * edgeRatio - delay * 34 - centralFailurePenalty * 0.4),
    resilience: clamp(base.resilience * survival * (0.45 + edgeRatio * 0.55) - pressure * (mode === "distributed" ? 12 : 34) - centralFailurePenalty - hierarchyPenalty),
    control: clamp(base.control * survival - pressure * (mode === "distributed" ? 10 : 22)),
    adaptability: clamp(base.adaptability * (0.35 + edgeRatio * 0.65) - delay * 18 - centralFailurePenalty * 0.7),
    stability: clamp(base.stability * survival * (0.55 + edgeRatio * 0.45) - pressure * 20 - centralFailurePenalty * 0.6),
    survivingNodes,
    activeEdges,
  };
}

export function sanitizeComparisonSettings(input: Partial<ComparisonSettings>): ComparisonSettings {
  const mode: CoordinationMode = input.mode === "centralized" || input.mode === "hierarchical" || input.mode === "distributed" ? input.mode : "distributed";
  const seed = typeof input.seed === "string" && input.seed.trim().length > 0 ? input.seed.trim().slice(0, 64) : "first-coordination";
  return {
    mode,
    seed,
    failurePressure: clamp(Number(input.failurePressure ?? 35)),
    communicationDelay: clamp(Number(input.communicationDelay ?? 20)),
    edgeDisruption: clamp(Number(input.edgeDisruption ?? 15)),
    nodeLoss: clamp(Number(input.nodeLoss ?? 10)),
  };
}

export function createComparisonState(input: Partial<ComparisonSettings>): ComparisonState {
  const settings = sanitizeComparisonSettings(input);
  const graph = settings.mode === "centralized" ? buildCentralized() : settings.mode === "hierarchical" ? buildHierarchical() : buildDistributed();
  applyFailure(graph.nodes, graph.edges, settings);
  return {
    mode: settings.mode,
    label: MODE_LABELS[settings.mode],
    description: MODE_DESCRIPTIONS[settings.mode],
    tradeoff: MODE_TRADEOFFS[settings.mode],
    nodes: graph.nodes,
    edges: graph.edges,
    metrics: calculateMetrics(settings.mode, graph.nodes, graph.edges, settings),
  };
}

export const comparisonModes: CoordinationMode[] = ["centralized", "hierarchical", "distributed"];
