import { clamp, createSeededRandom, type SeedInput } from "./random";

export type CoordinationRole =
  | "isolated"
  | "forager"
  | "follower"
  | "coordinator"
  | "elder"
  | "scout"
  | "builder"
  | "institutional_node";

export type RelationshipType =
  | "proximity"
  | "trust"
  | "shared_memory"
  | "leadership"
  | "institutional";

export interface CoordinationNode {
  id: string;
  label: string;
  x: number;
  y: number;
  hunger: number;
  energy: number;
  trust: number;
  intelligence: number;
  cooperation: number;
  leadership: number;
  memoryDepth: number;
  alive: boolean;
  role: CoordinationRole;
  groupId?: string;
}

export interface CoordinationGroup {
  id: string;
  label: string;
  nodeIds: string[];
  purpose: "survival" | "coordination" | "institution" | "distributed_mesh";
}

export interface CoordinationEdge {
  id: string;
  sourceId: string;
  targetId: string;
  type: RelationshipType;
  strength: number;
  active: boolean;
  explanation: string;
}

export interface GraphGenerationSettings {
  population: number;
  width?: number;
  height?: number;
  communicationRange: number;
  trust: number;
  memoryDepth: number;
  intelligenceVariance: number;
  leadershipBias: number;
  cooperationBias: number;
  decentralisationPressure: number;
  aiToolAccess: number;
}

export interface CoordinationGraph {
  seed: string;
  settings: Required<GraphGenerationSettings>;
  nodes: CoordinationNode[];
  edges: CoordinationEdge[];
  groups: CoordinationGroup[];
}

const DEFAULT_SETTINGS: Required<GraphGenerationSettings> = {
  population: 3,
  width: 1200,
  height: 720,
  communicationRange: 42,
  trust: 35,
  memoryDepth: 4,
  intelligenceVariance: 35,
  leadershipBias: 25,
  cooperationBias: 30,
  decentralisationPressure: 20,
  aiToolAccess: 0,
};

export function normalizeGraphSettings(settings: Partial<GraphGenerationSettings>): Required<GraphGenerationSettings> {
  return {
    population: Math.round(clamp(settings.population ?? DEFAULT_SETTINGS.population, 3, 50)),
    width: Math.round(clamp(settings.width ?? DEFAULT_SETTINGS.width, 320, 4096)),
    height: Math.round(clamp(settings.height ?? DEFAULT_SETTINGS.height, 240, 4096)),
    communicationRange: clamp(settings.communicationRange ?? DEFAULT_SETTINGS.communicationRange, 0, 100),
    trust: clamp(settings.trust ?? DEFAULT_SETTINGS.trust, 0, 100),
    memoryDepth: Math.round(clamp(settings.memoryDepth ?? DEFAULT_SETTINGS.memoryDepth, 1, 20)),
    intelligenceVariance: clamp(settings.intelligenceVariance ?? DEFAULT_SETTINGS.intelligenceVariance, 0, 100),
    leadershipBias: clamp(settings.leadershipBias ?? DEFAULT_SETTINGS.leadershipBias, 0, 100),
    cooperationBias: clamp(settings.cooperationBias ?? DEFAULT_SETTINGS.cooperationBias, 0, 100),
    decentralisationPressure: clamp(settings.decentralisationPressure ?? DEFAULT_SETTINGS.decentralisationPressure, 0, 100),
    aiToolAccess: clamp(settings.aiToolAccess ?? DEFAULT_SETTINGS.aiToolAccess, 0, 100),
  };
}

function roleForNode(index: number, settings: Required<GraphGenerationSettings>, roll: number): CoordinationRole {
  if (settings.aiToolAccess > 72 && settings.decentralisationPressure > 65 && roll > 0.82) return "institutional_node";
  if (settings.leadershipBias > 62 && index === 0) return "coordinator";
  if (settings.memoryDepth > 10 && roll > 0.78) return "elder";
  if (settings.cooperationBias > 65 && roll > 0.58) return "builder";
  if (settings.communicationRange > 58 && roll > 0.45) return "scout";
  if (settings.trust > 52 && roll > 0.35) return "forager";
  if (settings.leadershipBias > 48 && roll < 0.22) return "follower";
  return "isolated";
}

function relationshipFor(strength: number, settings: Required<GraphGenerationSettings>, leaderInvolved: boolean): RelationshipType {
  if (leaderInvolved && settings.leadershipBias > settings.decentralisationPressure + 12) return "leadership";
  if (settings.aiToolAccess > 70 && settings.decentralisationPressure > 60) return "institutional";
  if (settings.memoryDepth >= 8 && strength > 0.52) return "shared_memory";
  if (settings.trust > 55 && strength > 0.42) return "trust";
  return "proximity";
}

function explainEdge(type: RelationshipType, strength: number): string {
  const percentage = Math.round(strength * 100);
  switch (type) {
    case "leadership":
      return `Information is concentrating through a coordinator; relationship strength ${percentage}%.`;
    case "institutional":
      return `A shared tool or norm carries coordination without one dominant node; relationship strength ${percentage}%.`;
    case "shared_memory":
      return `The nodes retain and exchange discoveries through memory; relationship strength ${percentage}%.`;
    case "trust":
      return `Trust is high enough for reliable food and danger signals; relationship strength ${percentage}%.`;
    case "proximity":
    default:
      return `The nodes are close enough to notice one another; relationship strength ${percentage}%.`;
  }
}

export function generateCoordinationGraph(seed: SeedInput, rawSettings: Partial<GraphGenerationSettings>): CoordinationGraph {
  const settings = normalizeGraphSettings(rawSettings);
  const rng = createSeededRandom(seed);
  const nodeIds = new Set<string>();
  const nodes: CoordinationNode[] = [];
  const margin = 48;

  for (let index = 0; index < settings.population; index += 1) {
    const id = `node-${index + 1}`;
    nodeIds.add(id);
    const traitRoll = rng.next();
    const intelligenceSwing = (rng.next() - 0.5) * settings.intelligenceVariance;
    const leadershipSwing = (rng.next() - 0.5) * 24;
    const cooperationSwing = (rng.next() - 0.5) * 24;

    nodes.push({
      id,
      label: `Node ${index + 1}`,
      x: Math.round(rng.nextRange(margin, settings.width - margin) * 100) / 100,
      y: Math.round(rng.nextRange(margin, settings.height - margin) * 100) / 100,
      hunger: Math.round(clamp(20 + rng.nextRange(0, 24), 0, 100) * 100) / 100,
      energy: Math.round(clamp(82 + rng.nextRange(-16, 12), 0, 100) * 100) / 100,
      trust: Math.round(clamp(settings.trust + rng.nextRange(-12, 12), 0, 100) * 100) / 100,
      intelligence: Math.round(clamp(50 + intelligenceSwing + settings.aiToolAccess * 0.18, 0, 100) * 100) / 100,
      cooperation: Math.round(clamp(settings.cooperationBias + cooperationSwing, 0, 100) * 100) / 100,
      leadership: Math.round(clamp(settings.leadershipBias + leadershipSwing, 0, 100) * 100) / 100,
      memoryDepth: settings.memoryDepth,
      alive: true,
      role: roleForNode(index, settings, traitRoll),
    });
  }

  const edges: CoordinationEdge[] = [];
  const maxDistance = Math.max(28, (settings.communicationRange / 100) * Math.min(settings.width, settings.height) * 0.55);
  const edgeThreshold = 0.18 + (100 - settings.trust) / 260 + (100 - settings.cooperationBias) / 360;

  for (let a = 0; a < nodes.length; a += 1) {
    for (let b = a + 1; b < nodes.length; b += 1) {
      const source = nodes[a];
      const target = nodes[b];
      const dx = source.x - target.x;
      const dy = source.y - target.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const proximity = clamp(1 - distance / maxDistance, 0, 1);
      const trustCompatibility = 1 - Math.abs(source.trust - target.trust) / 100;
      const cooperation = (source.cooperation + target.cooperation) / 200;
      const toolMesh = (settings.aiToolAccess / 100) * (settings.decentralisationPressure / 100) * 0.28;
      const leaderPull = (Math.max(source.leadership, target.leadership) / 100) * (settings.leadershipBias / 100) * 0.18;
      const strength = clamp(proximity * 0.5 + trustCompatibility * 0.2 + cooperation * 0.22 + toolMesh + leaderPull, 0, 1);

      if (strength <= edgeThreshold) continue;

      const type = relationshipFor(
        strength,
        settings,
        source.role === "coordinator" || target.role === "coordinator" || source.role === "elder" || target.role === "elder",
      );
      const sourceId = source.id;
      const targetId = target.id;

      if (sourceId === targetId || !nodeIds.has(sourceId) || !nodeIds.has(targetId)) continue;

      edges.push({
        id: `edge-${sourceId}-${targetId}`,
        sourceId,
        targetId,
        type,
        strength: Math.round(strength * 1000) / 1000,
        active: strength >= 0.24,
        explanation: explainEdge(type, strength),
      });
    }
  }

  const connectedIds = new Set(edges.flatMap((edge) => [edge.sourceId, edge.targetId]));
  const groups: CoordinationGroup[] = [];
  const survivalGroup = nodes.filter((node) => connectedIds.has(node.id)).map((node) => node.id);

  if (survivalGroup.length >= 2) {
    groups.push({
      id: "group-survival-band",
      label: "Survival band",
      nodeIds: survivalGroup,
      purpose: settings.decentralisationPressure > settings.leadershipBias ? "distributed_mesh" : "coordination",
    });
  }

  const institutionNodes = nodes.filter((node) => node.role === "institutional_node" || node.role === "builder").map((node) => node.id);
  if (institutionNodes.length >= 2) {
    groups.push({
      id: "group-first-institution",
      label: "First institution",
      nodeIds: institutionNodes,
      purpose: "institution",
    });
  }

  return {
    seed: String(seed ?? "coordination"),
    settings,
    nodes,
    edges,
    groups,
  };
}

export function validateGraphReferences(graph: CoordinationGraph): boolean {
  const nodeIds = new Set(graph.nodes.map((node) => node.id));
  const groupIds = new Set(graph.groups.map((group) => group.id));

  return graph.edges.every((edge) => {
    const sourceValid = nodeIds.has(edge.sourceId) || groupIds.has(edge.sourceId);
    const targetValid = nodeIds.has(edge.targetId) || groupIds.has(edge.targetId);
    return sourceValid && targetValid && edge.sourceId !== edge.targetId;
  });
}
