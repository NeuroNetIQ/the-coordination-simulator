import { calculateMetrics } from './metrics';
import { clamp, createRng, lerp } from './random';
import type { Agent, CoordinationGroup, CoordinationMode, DangerZone, Edge, ResourcePoint, SimulationSettings, SimulationStage, SimulationState } from './types';

export const defaultSettings: SimulationSettings = {
  population: 18,
  resourceAbundance: 0.62,
  dangerLevel: 0.35,
  communicationRange: 0.45,
  trust: 0.48,
  memoryDepth: 10,
  intelligenceVariance: 0.35,
  leadershipBias: 0.42,
  cooperationBias: 0.55,
  decentralisationPressure: 0.38,
  aiToolAccess: 0.1,
  centralisation: 0.48,
  failurePressure: 0.15,
  communicationDelay: 0.2,
  edgeDisruption: 0.08,
  nodeLoss: 0.02,
};

const world = { width: 1000, height: 620 };

export function normalizeSettings(input: Partial<SimulationSettings> = {}): SimulationSettings {
  return {
    population: Math.round(clamp(input.population ?? defaultSettings.population, 3, 50)),
    resourceAbundance: clamp(input.resourceAbundance ?? defaultSettings.resourceAbundance, 0, 1),
    dangerLevel: clamp(input.dangerLevel ?? defaultSettings.dangerLevel, 0, 1),
    communicationRange: clamp(input.communicationRange ?? defaultSettings.communicationRange, 0, 1),
    trust: clamp(input.trust ?? defaultSettings.trust, 0, 1),
    memoryDepth: Math.round(clamp(input.memoryDepth ?? defaultSettings.memoryDepth, 1, 30)),
    intelligenceVariance: clamp(input.intelligenceVariance ?? defaultSettings.intelligenceVariance, 0, 1),
    leadershipBias: clamp(input.leadershipBias ?? defaultSettings.leadershipBias, 0, 1),
    cooperationBias: clamp(input.cooperationBias ?? defaultSettings.cooperationBias, 0, 1),
    decentralisationPressure: clamp(input.decentralisationPressure ?? defaultSettings.decentralisationPressure, 0, 1),
    aiToolAccess: clamp(input.aiToolAccess ?? defaultSettings.aiToolAccess, 0, 1),
    centralisation: clamp(input.centralisation ?? defaultSettings.centralisation, 0, 1),
    failurePressure: clamp(input.failurePressure ?? defaultSettings.failurePressure, 0, 1),
    communicationDelay: clamp(input.communicationDelay ?? defaultSettings.communicationDelay, 0, 1),
    edgeDisruption: clamp(input.edgeDisruption ?? defaultSettings.edgeDisruption, 0, 1),
    nodeLoss: clamp(input.nodeLoss ?? defaultSettings.nodeLoss, 0, 1),
  };
}

export function createInitialState(seed = 'first-coordination', settingsInput: Partial<SimulationSettings> = {}, mode: CoordinationMode = 'hierarchical'): SimulationState {
  const settings = normalizeSettings(settingsInput);
  const rng = createRng(seed);
  const agents: Agent[] = Array.from({ length: settings.population }, (_, index) => ({
    id: `N${index + 1}`,
    position: { x: 120 + rng() * (world.width - 240), y: 90 + rng() * (world.height - 180) },
    velocity: { x: rng() * 2 - 1, y: rng() * 2 - 1 },
    hunger: 0.2 + rng() * 0.25,
    energy: 0.78 + rng() * 0.18,
    alive: true,
    memory: [],
    trust: clamp(settings.trust + (rng() - 0.5) * 0.18, 0, 1),
    intelligence: clamp(0.5 + (rng() - 0.5) * settings.intelligenceVariance, 0, 1),
    cooperation: clamp(settings.cooperationBias + (rng() - 0.5) * 0.25, 0, 1),
    leadership: clamp(settings.leadershipBias + (rng() - 0.5) * 0.35, 0, 1),
    knownFood: [],
    knownDanger: [],
    connections: [],
    role: 'isolated',
    centrality: 0,
  }));
  const resources: ResourcePoint[] = Array.from({ length: Math.max(4, Math.round(8 + settings.resourceAbundance * 18)) }, (_, index) => ({
    id: `F${index + 1}`,
    position: { x: 70 + rng() * (world.width - 140), y: 70 + rng() * (world.height - 140) },
    amount: 0.45 + rng() * 0.55,
  }));
  const dangerZones: DangerZone[] = Array.from({ length: Math.round(settings.dangerLevel * 7) }, (_, index) => ({
    id: `D${index + 1}`,
    position: { x: 90 + rng() * (world.width - 180), y: 90 + rng() * (world.height - 180) },
    radius: 38 + rng() * 58,
    intensity: 0.25 + settings.dangerLevel * 0.75,
  }));
  const partial = { seed, tick: 0, stage: 'nodes' as SimulationStage, mode, settings, agents, edges: [] as Edge[], groups: [] as CoordinationGroup[], hierarchy: { active: false, levels: 0, concentration: 0, dependency: 0 }, civilisation: { active: false, institutionCount: 0, infrastructure: 0, norms: 0, durableTicks: 0, stability: 0 }, inversion: { active: false, redundantPaths: 0, decentralizedSensing: 0, feedbackLoops: 0, resilience: 0 }, resources, dangerZones, annotations: ['Primitive nodes appear first. No edge or hierarchy exists until communication and trust make it real.'] };
  return { ...partial, metrics: calculateMetrics(partial) };
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function stageFor(tick: number, metrics: { edgeDensity: number; centralization: number; stability: number; inversionProgress: number }, settings: SimulationSettings): SimulationStage {
  if (tick < 180) return 'nodes';
  if (tick < 420 || metrics.edgeDensity < 0.04) return 'edges';
  if (tick < 780 || metrics.edgeDensity < 0.12) return 'coordination';
  if (metrics.centralization > 0.34 && tick > 780) return tick < 1200 ? 'hierarchy' : metrics.stability > 0.45 ? 'civilisation' : 'hierarchy';
  if (tick > 1320 && (settings.decentralisationPressure + settings.aiToolAccess) / 2 > 0.55) return 'distributed_intelligence';
  return tick > 1180 ? 'civilisation' : 'coordination';
}

export function tickSimulation(state: SimulationState): SimulationState {
  const rng = createRng(`${state.seed}:${state.tick}`);
  const settings = normalizeSettings(state.settings);
  const commPixels = 35 + settings.communicationRange * 230;
  const agents = state.agents.map((agent) => ({ ...agent, position: { ...agent.position }, velocity: { ...agent.velocity }, memory: agent.memory.map((m) => ({ ...m, position: { ...m.position } })), knownFood: [...agent.knownFood], knownDanger: [...agent.knownDanger], connections: [] as string[] }));

  for (const agent of agents) {
    if (!agent.alive) continue;
    agent.hunger = clamp(agent.hunger + 0.0028 + settings.dangerLevel * 0.001, 0, 1);
    agent.energy = clamp(agent.energy - 0.0015 - agent.hunger * 0.001, 0, 1);
    const nearestFood = state.resources.filter((r) => r.amount > 0.04).sort((a, b) => distance(agent.position, a.position) - distance(agent.position, b.position))[0];
    if (nearestFood && distance(agent.position, nearestFood.position) < 190 * agent.intelligence) {
      agent.knownFood = [nearestFood.position, ...agent.knownFood].slice(0, settings.memoryDepth);
      agent.memory.unshift({ kind: 'food', position: nearestFood.position, age: 0, strength: 1 });
    }
    const danger = state.dangerZones.find((zone) => distance(agent.position, zone.position) < zone.radius + 35);
    if (danger) {
      agent.knownDanger = [danger.position, ...agent.knownDanger].slice(0, settings.memoryDepth);
      agent.memory.unshift({ kind: 'danger', position: danger.position, age: 0, strength: danger.intensity });
      agent.energy = clamp(agent.energy - danger.intensity * 0.012, 0, 1);
    }
    const target = agent.knownFood[0] ?? nearestFood?.position;
    if (target) {
      agent.velocity.x = lerp(agent.velocity.x, Math.sign(target.x - agent.position.x), 0.035 + agent.intelligence * 0.05);
      agent.velocity.y = lerp(agent.velocity.y, Math.sign(target.y - agent.position.y), 0.035 + agent.intelligence * 0.05);
    }
    const avoid = agent.knownDanger[0];
    if (avoid && distance(agent.position, avoid) < 150) {
      agent.velocity.x = lerp(agent.velocity.x, Math.sign(agent.position.x - avoid.x), 0.18);
      agent.velocity.y = lerp(agent.velocity.y, Math.sign(agent.position.y - avoid.y), 0.18);
    }
    const speed = 0.45 + agent.energy * 1.35;
    agent.position.x = clamp(agent.position.x + agent.velocity.x * speed, 20, world.width - 20);
    agent.position.y = clamp(agent.position.y + agent.velocity.y * speed, 20, world.height - 20);
    agent.memory = agent.memory.map((m) => ({ ...m, age: m.age + 1, strength: clamp(m.strength - 1 / (settings.memoryDepth * 900), 0, 1) })).filter((m) => m.strength > 0.04).slice(0, settings.memoryDepth);
    if (agent.energy <= 0.01 || agent.hunger >= 0.995 || rng() < settings.nodeLoss * settings.failurePressure * 0.0008) agent.alive = false;
  }

  const edgeMap = new Map<string, Edge>();
  for (const edge of state.edges) edgeMap.set(edge.id, { ...edge, strength: clamp(edge.strength - 0.008 - settings.edgeDisruption * 0.018, 0, 1), disrupted: rng() < settings.edgeDisruption * settings.failurePressure });
  for (let i = 0; i < agents.length; i += 1) for (let j = i + 1; j < agents.length; j += 1) {
    const a = agents[i], b = agents[j];
    if (!a.alive || !b.alive) continue;
    const near = distance(a.position, b.position) <= commPixels;
    const relation = (a.trust + b.trust + a.cooperation + b.cooperation) / 4;
    if (near && relation > 0.18 && rng() < relation * (0.22 + settings.communicationRange * 0.28)) {
      const id = `${a.id}-${b.id}`;
      const prior = edgeMap.get(id);
      edgeMap.set(id, { id, from: a.id, to: b.id, strength: clamp((prior?.strength ?? 0) + relation * 0.18, 0, 1), trust: relation, disrupted: rng() < settings.edgeDisruption * 0.2, delay: settings.communicationDelay });
      a.connections.push(b.id); b.connections.push(a.id);
      if (a.memory.length && b.memory.length < settings.memoryDepth) b.memory.push({ ...a.memory[0] });
      if (b.memory.length && a.memory.length < settings.memoryDepth) a.memory.push({ ...b.memory[0] });
      a.trust = clamp(a.trust + 0.002 * b.cooperation, 0, 1); b.trust = clamp(b.trust + 0.002 * a.cooperation, 0, 1);
    }
  }
  const edges = [...edgeMap.values()].filter((edge) => edge.strength > 0.035);
  const totalEdges = Math.max(1, edges.length);
  agents.forEach((agent) => { agent.centrality = edges.filter((e) => e.from === agent.id || e.to === agent.id).length / totalEdges; });
  const leader = [...agents].filter((a) => a.alive).sort((a, b) => (b.centrality + b.leadership * settings.centralisation) - (a.centrality + a.leadership * settings.centralisation))[0];
  const groups: CoordinationGroup[] = agents.filter((a) => a.alive && a.connections.length >= 2).slice(0, 8).map((a, index) => ({ id: `G${index + 1}`, memberIds: [a.id, ...a.connections.slice(0, 5)], cohesion: clamp(a.connections.length / 8, 0, 1), repeatedInteractions: Math.round(a.centrality * 100) }));
  const hierarchyActive = Boolean(leader && leader.centrality > 0.22 && settings.centralisation > 0.28 && edges.length > 2);
  if (leader && hierarchyActive) leader.role = 'coordinator';
  agents.forEach((a) => { if (a.alive && a.role !== 'coordinator') a.role = a.connections.length > 4 ? 'forager' : a.connections.length ? 'follower' : 'isolated'; });
  const hierarchy = { active: hierarchyActive, leaderId: hierarchyActive ? leader?.id : undefined, levels: hierarchyActive ? 1 + Math.round(settings.centralisation * 3) : 0, concentration: hierarchyActive ? clamp(leader?.centrality ?? 0, 0, 1) : 0, dependency: hierarchyActive ? clamp(settings.centralisation * 0.55 + (leader?.centrality ?? 0) * 0.45, 0, 1) : 0 };
  const civilisationReady = hierarchy.active && state.tick > 1020 && groups.length > 1;
  const civilisation = { active: civilisationReady, institutionCount: civilisationReady ? Math.max(1, Math.round(groups.length * settings.cooperationBias + settings.centralisation * 2)) : 0, infrastructure: civilisationReady ? clamp((state.civilisation.infrastructure + 0.003 + settings.cooperationBias * 0.002), 0, 1) : 0, norms: civilisationReady ? clamp((state.civilisation.norms + 0.002 + settings.trust * 0.002), 0, 1) : 0, durableTicks: civilisationReady ? state.civilisation.durableTicks + 1 : 0, stability: civilisationReady ? clamp(state.civilisation.stability + 0.002 + settings.trust * 0.001 - settings.failurePressure * 0.001, 0, 1) : 0 };
  const inversionActive = civilisation.active && (settings.decentralisationPressure + settings.aiToolAccess) / 2 > 0.52;
  const inversion = { active: inversionActive, redundantPaths: inversionActive ? clamp((1 - hierarchy.dependency) * 0.35 + settings.decentralisationPressure * 0.4 + settings.aiToolAccess * 0.25, 0, 1) : 0, decentralizedSensing: inversionActive ? clamp(settings.aiToolAccess * 0.45 + settings.communicationRange * 0.25 + settings.decentralisationPressure * 0.3, 0, 1) : 0, feedbackLoops: inversionActive ? clamp(settings.trust * 0.35 + settings.cooperationBias * 0.35 + settings.aiToolAccess * 0.3, 0, 1) : 0, resilience: 0 };
  inversion.resilience = clamp(inversion.redundantPaths * 0.45 + inversion.decentralizedSensing * 0.25 + inversion.feedbackLoops * 0.3, 0, 1);
  const partial = { ...state, tick: state.tick + 1, settings, agents, edges, groups, hierarchy, civilisation, inversion };
  const metrics = calculateMetrics(partial);
  const stage = stageFor(partial.tick, metrics, settings);
  const annotations = annotationFor(stage, state.mode, metrics.hierarchyIndex, metrics.distributionIndex);
  return { ...partial, metrics, stage, annotations };
}

export function annotationFor(stage: SimulationStage, mode: CoordinationMode, hierarchyIndex: number, distributionIndex: number): string[] {
  const base: Record<SimulationStage, string> = {
    nodes: 'Nodes are visible as separate living units. They have needs, memory, and no guaranteed social structure.',
    edges: 'Communication creates edges. Edges move discoveries about food and danger faster than isolated search.',
    coordination: 'Repeated trusted edges form coordination groups: small clusters begin acting as more than individuals.',
    hierarchy: 'Hierarchy appears only after routing and authority concentrate around a coordinator node.',
    civilisation: 'Durable hierarchy and coordination accumulate institutions, infrastructure, and shared norms.',
    distributed_intelligence: 'The inversion begins when sensing, tools, feedback, and redundant paths reduce dependence on a single hub.',
  };
  const modeText = mode === 'centralized' ? 'Centralized mode is fast when the hub survives, but brittle under node loss.' : mode === 'hierarchical' ? 'Hierarchical mode balances speed and stability, but still concentrates control.' : 'Distributed mode is less singularly efficient, but adapts through redundant paths.';
  return [base[stage], modeText, `Pyramid ${Math.round(hierarchyIndex)} versus mesh ${Math.round(distributionIndex)}.`];
}
