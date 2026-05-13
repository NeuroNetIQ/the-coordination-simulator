import { clampNumber, clampParameters, STAGE_ORDER, type CoordinationStage, type SimulatorParameters } from "./constants";
import { createSeededRandom } from "./random";
import type { Agent, AgentMemory, DangerZone, Edge, Resource, Shelter, SimulationMetrics, SimulationState, Vec2 } from "./types";

const distance = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const norm = (v: Vec2): Vec2 => {
  const d = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / d, y: v.y / d };
};
const clamp01 = (v: number) => clampNumber(v, 0, 1);
const clamp100 = (v: number) => clampNumber(v, 0, 100);

export const createInitialState = (seed: string, settings: Partial<SimulatorParameters>, width = 960, height = 560): SimulationState => {
  const params = clampParameters({ ...settings, seed });
  const rng = createSeededRandom(`${params.seed}:${JSON.stringify(params)}`);
  const agents: Agent[] = Array.from({ length: params.nodeCount }, (_, i) => {
    const intelligence = clamp01(0.5 + rng.range(-0.35, 0.35) * (params.intelligenceVariance / 100));
    const leadership = clamp01(params.leadershipBias / 100 + rng.range(-0.18, 0.18));
    return {
      id: `N${i + 1}`,
      position: { x: rng.range(70, width - 70), y: rng.range(70, height - 70) },
      velocity: { x: rng.range(-0.8, 0.8), y: rng.range(-0.8, 0.8) },
      hunger: rng.range(12, 28),
      energy: rng.range(70, 100),
      alive: true,
      memory: [],
      trust: params.trust / 100,
      intelligence,
      cooperation: clamp01(params.cooperationBias / 100 + rng.range(-0.16, 0.16)),
      leadership,
      knownFood: [],
      knownDanger: [],
      connections: [],
      role: i < 3 && params.nodeCount === 3 ? "isolated" : rng.pick(["isolated", "forager", "scout"] as const),
      centrality: 0,
      dangerDeaths: 0,
    };
  });

  const resourceCount = Math.max(4, Math.round(6 + params.resourceAbundance / 5));
  const dangerCount = Math.round(params.dangerLevel / 18);
  const resources: Resource[] = Array.from({ length: resourceCount }, (_, i) => ({
    id: `F${i + 1}`,
    position: { x: rng.range(40, width - 40), y: rng.range(40, height - 40) },
    amount: rng.range(35, 85),
  }));
  const dangerZones: DangerZone[] = Array.from({ length: dangerCount }, (_, i) => ({
    id: `D${i + 1}`,
    position: { x: rng.range(80, width - 80), y: rng.range(80, height - 80) },
    radius: rng.range(28, 72),
    pressure: clamp01(0.2 + params.dangerLevel / 130),
  }));
  const shelters: Shelter[] = params.resourceAbundance > 35 ? [{ id: "S1", position: { x: width * 0.52, y: height * 0.52 }, radius: 58, strength: 0.6 }] : [];

  const state: SimulationState = { seed: params.seed, settings: params, width, height, tick: 0, agents, resources, dangerZones, shelters, edges: [], metrics: emptyMetrics() };
  state.metrics = computeMetrics(state);
  return state;
};

export const tickSimulation = (state: SimulationState, incomingSettings?: Partial<SimulatorParameters>): SimulationState => {
  const settings = incomingSettings ? clampParameters({ ...state.settings, ...incomingSettings, nodeCount: state.settings.nodeCount, seed: state.seed }) : state.settings;
  const agents = state.agents.map((agent) => ({ ...agent, memory: agent.memory.map((m) => ({ ...m })), connections: [] as string[], knownFood: [...agent.knownFood], knownDanger: [...agent.knownDanger] }));
  const resources = state.resources.map((r) => ({ ...r }));
  let edges = state.edges.map((e) => ({ ...e, strength: e.strength * 0.988, age: e.age + 1 })).filter((e) => e.strength > 0.05);
  const dangerDeathsBefore = agents.reduce((sum, a) => sum + a.dangerDeaths, 0);

  for (const agent of agents) {
    if (!agent.alive) continue;
    agent.hunger = clamp100(agent.hunger + 0.045 + settings.failurePressure / 5200);
    agent.energy = clamp100(agent.energy - 0.018 - settings.failurePressure / 9000);
    agent.memory = ageMemory(agent.memory, settings.memoryDepth);

    for (const resource of resources) {
      if (resource.amount > 0 && distance(agent.position, resource.position) < 84 + agent.intelligence * 38) remember(agent, "food", resource.position, settings.memoryDepth);
    }
    for (const danger of state.dangerZones) {
      if (distance(agent.position, danger.position) < danger.radius + 60 + agent.intelligence * 34) remember(agent, "danger", danger.position, settings.memoryDepth);
    }

    const targetFood = nearest(agent.position, agent.memory.filter((m) => m.kind === "food").map((m) => m.position));
    const dangerPush = agent.memory.filter((m) => m.kind === "danger").reduce<Vec2>((acc, m) => {
      const d = distance(agent.position, m.position);
      if (d < 140) {
        acc.x += (agent.position.x - m.position.x) / Math.max(20, d);
        acc.y += (agent.position.y - m.position.y) / Math.max(20, d);
      }
      return acc;
    }, { x: 0, y: 0 });
    const seek = targetFood ? norm({ x: targetFood.x - agent.position.x, y: targetFood.y - agent.position.y }) : { x: Math.sin((state.tick + Number(agent.id.slice(1))) / 23), y: Math.cos((state.tick + Number(agent.id.slice(1))) / 29) };
    agent.velocity = norm({ x: seek.x * 0.7 + dangerPush.x * 2.4 + agent.velocity.x * 0.45, y: seek.y * 0.7 + dangerPush.y * 2.4 + agent.velocity.y * 0.45 });
    const speed = 0.45 + agent.energy / 180 + settings.communicationSpeed / 240;
    agent.position = { x: clampNumber(agent.position.x + agent.velocity.x * speed, 12, state.width - 12), y: clampNumber(agent.position.y + agent.velocity.y * speed, 12, state.height - 12) };

    for (const resource of resources) {
      if (resource.amount > 0 && distance(agent.position, resource.position) < 14) {
        const bite = Math.min(resource.amount, 0.9 + agent.cooperation);
        resource.amount -= bite;
        agent.hunger = clamp100(agent.hunger - bite * 2.5);
        agent.energy = clamp100(agent.energy + bite * 0.9);
        remember(agent, "food", resource.position, settings.memoryDepth);
      }
    }
    for (const danger of state.dangerZones) {
      if (distance(agent.position, danger.position) < danger.radius) {
        agent.energy = clamp100(agent.energy - danger.pressure * (0.55 + settings.dangerLevel / 120));
        agent.hunger = clamp100(agent.hunger + danger.pressure * 0.2);
        remember(agent, "danger", danger.position, settings.memoryDepth);
        if (agent.energy <= 0.5) agent.dangerDeaths += 1;
      }
    }
    for (const shelter of state.shelters) {
      if (distance(agent.position, shelter.position) < shelter.radius) agent.energy = clamp100(agent.energy + shelter.strength * 0.08);
    }
    if (agent.hunger >= 100 || agent.energy <= 0) agent.alive = false;
  }

  const living = agents.filter((a) => a.alive);
  for (let i = 0; i < living.length; i += 1) {
    for (let j = i + 1; j < living.length; j += 1) {
      const a = living[i];
      const b = living[j];
      const d = distance(a.position, b.position);
      if (d <= settings.communicationRange) {
        const willingness = (a.trust + b.trust + a.cooperation + b.cooperation) / 4;
        if (willingness * 100 + settings.connectivity + settings.aiToolAccess * 0.35 > 72) {
          shareMemory(a, b, settings.memoryDepth, settings.decentralisationPressure);
          const existing = edges.find((e) => (e.a === a.id && e.b === b.id) || (e.a === b.id && e.b === a.id));
          if (existing) existing.strength = clamp01(existing.strength + 0.035 + willingness * 0.025);
          else edges.push({ a: a.id, b: b.id, strength: clamp01(0.22 + willingness * 0.38), age: 0 });
          a.trust = clamp01(a.trust + 0.0018 + settings.trust / 100000);
          b.trust = clamp01(b.trust + 0.0018 + settings.trust / 100000);
        }
      }
    }
  }

  for (const edge of edges) {
    const a = agents.find((node) => node.id === edge.a);
    const b = agents.find((node) => node.id === edge.b);
    if (a?.alive && b?.alive) {
      a.connections.push(b.id);
      b.connections.push(a.id);
    }
  }

  const totalEdges = edges.length || 1;
  for (const agent of agents) {
    agent.centrality = agent.alive ? agent.connections.length / totalEdges : 0;
    const institutional = agent.connections.length >= 4 && agent.memory.length >= Math.max(3, settings.memoryDepth * 0.45);
    if (!agent.alive) agent.role = "isolated";
    else if (institutional && settings.centralisation > 55) agent.role = "institutional_node";
    else if (agent.centrality * 100 > 35 + settings.decentralisationPressure * 0.2) agent.role = "coordinator";
    else if (agent.memory.some((m) => m.kind === "danger")) agent.role = "scout";
    else if (agent.memory.length > settings.memoryDepth * 0.65) agent.role = "elder";
    else if (agent.connections.length > 0) agent.role = "follower";
  }

  const next: SimulationState = { ...state, tick: state.tick + 1, settings, agents, resources, edges, metrics: state.metrics };
  next.metrics = computeMetrics(next, dangerDeathsBefore);
  return next;
};

const remember = (agent: Agent, kind: AgentMemory["kind"], position: Vec2, depth: number) => {
  if (!agent.memory.some((m) => m.kind === kind && distance(m.position, position) < 8)) agent.memory.unshift({ kind, position, strength: 1, age: 0 });
  agent.knownFood = agent.memory.filter((m) => m.kind === "food").map((m) => m.position);
  agent.knownDanger = agent.memory.filter((m) => m.kind === "danger").map((m) => m.position);
  agent.memory = agent.memory.slice(0, depth);
};

const ageMemory = (memory: AgentMemory[], depth: number) => memory.map((m) => ({ ...m, age: m.age + 1, strength: m.strength * 0.997 })).filter((m) => m.strength > 0.18 && m.age < depth * 520).slice(0, depth);
const nearest = (origin: Vec2, points: Vec2[]) => points.reduce<Vec2 | undefined>((best, point) => (!best || distance(origin, point) < distance(origin, best) ? point : best), undefined);

const shareMemory = (a: Agent, b: Agent, depth: number, decentralisation: number) => {
  const limit = 1 + Math.round(decentralisation / 35);
  [...a.memory.slice(0, limit)].forEach((m) => remember(b, m.kind, m.position, depth));
  [...b.memory.slice(0, limit)].forEach((m) => remember(a, m.kind, m.position, depth));
};

export const computeMetrics = (state: SimulationState, previousDangerDeaths = 0): SimulationMetrics => {
  const living = state.agents.filter((a) => a.alive);
  const n = living.length;
  const possibleEdges = n * (n - 1) / 2;
  const actualEdges = state.edges.filter((e) => living.some((a) => a.id === e.a) && living.some((a) => a.id === e.b)).length;
  const density = possibleEdges > 0 ? actualEdges / possibleEdges : 0;
  const averageTrust = n ? living.reduce((s, a) => s + a.trust, 0) / n : 0;
  const averageHunger = n ? living.reduce((s, a) => s + a.hunger, 0) / n : 100;
  const averageEnergy = n ? living.reduce((s, a) => s + a.energy, 0) / n : 0;
  const maxDegree = n ? Math.max(...living.map((a) => a.connections.length)) : 0;
  // Hierarchy Index approximates centrality dominance. Safe zero when no edges exist.
  const hierarchyIndex = actualEdges > 0 ? clamp100((maxDegree / actualEdges) * 100) : 0;
  // Distribution Index rewards dense trusted communication and penalizes central dominance.
  const distributionIndex = clamp100(density * averageTrust * (1 - hierarchyIndex / 100) * 100);
  const survivalRate = state.agents.length ? clamp100((n / state.agents.length) * 100) : 0;
  const sharedMemory = n ? living.reduce((s, a) => s + a.memory.length, 0) / (n * Math.max(1, state.settings.memoryDepth)) : 0;
  const institutionCount = living.filter((a) => a.role === "institutional_node" || a.role === "builder" || a.role === "elder").length;
  const dangerDeaths = state.agents.reduce((sum, a) => sum + a.dangerDeaths, 0) - previousDangerDeaths;
  const fragmentation = density < 0.08 && n > 2 ? 25 : 0;
  // Approximate bounded educational formulas, not academic measures.
  const collectiveIntelligenceScore = clamp100(survivalRate * 0.22 + sharedMemory * 28 + density * 22 + averageEnergy * 0.12 + averageTrust * 18 + state.settings.aiToolAccess * 0.12 - fragmentation);
  const civilisationStabilityScore = clamp100(survivalRate * 0.28 + averageTrust * 18 + density * 18 + institutionCount * 5 + averageEnergy * 0.12 - averageHunger * 0.12 - dangerDeaths * 5 - Math.max(0, hierarchyIndex - 72) * 0.25);
  const resilience = clamp100(civilisationStabilityScore * 0.55 + distributionIndex * 0.35 + state.settings.decentralisationPressure * 0.1);
  const inversionProgress = clamp100(distributionIndex - hierarchyIndex * 0.55 + state.settings.aiToolAccess * 0.45 + state.settings.decentralisationPressure * 0.25);
  const stage = inferStage({ density, hierarchyIndex, distributionIndex, civilisationStabilityScore, institutionCount, actualEdges });

  return {
    tick: state.tick,
    stage,
    survivalRate,
    averageHunger: clamp100(averageHunger),
    averageTrust: clamp100(averageTrust * 100),
    communicationEdges: actualEdges,
    networkDensity: clamp100(density * 100),
    hierarchyIndex,
    distributionIndex,
    coordinatorCentrality: clamp100(maxDegree / Math.max(1, n - 1) * 100),
    collectiveIntelligenceScore,
    institutionCount,
    civilisationStabilityScore,
    resilience,
    inversionProgress,
    cohesion: clamp100(density * averageTrust * 100),
    centralization: hierarchyIndex,
    edgeDensity: clamp100(density * 100),
    hierarchyDependency: hierarchyIndex,
  };
};

const inferStage = (v: { density: number; hierarchyIndex: number; distributionIndex: number; civilisationStabilityScore: number; institutionCount: number; actualEdges: number }): CoordinationStage => {
  if (v.distributionIndex > v.hierarchyIndex && v.distributionIndex > 35) return "distributed_intelligence";
  if (v.civilisationStabilityScore > 55 && v.institutionCount > 0) return "civilisation";
  if (v.hierarchyIndex > 45) return "hierarchy";
  if (v.density > 0.12) return "coordination";
  if (v.actualEdges > 0) return "edges";
  return STAGE_ORDER[0];
};

const emptyMetrics = (): SimulationMetrics => ({
  tick: 0,
  stage: "nodes",
  survivalRate: 0,
  averageHunger: 0,
  averageTrust: 0,
  communicationEdges: 0,
  networkDensity: 0,
  hierarchyIndex: 0,
  distributionIndex: 0,
  coordinatorCentrality: 0,
  collectiveIntelligenceScore: 0,
  institutionCount: 0,
  civilisationStabilityScore: 0,
  resilience: 0,
  inversionProgress: 0,
  cohesion: 0,
  centralization: 0,
  edgeDensity: 0,
  hierarchyDependency: 0,
});
