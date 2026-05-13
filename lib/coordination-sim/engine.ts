import { computeMetrics } from './metrics';
import { createSeededRandom } from './random';
import { Agent, Danger, Edge, Food, MetricsSnapshot, SimSettings, SimWorld, Vec2, clamp, clampSettings } from './types';

const WORLD_WIDTH = 1100;
const WORLD_HEIGHT = 680;
const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const norm = (v: Vec2): Vec2 => {
  const d = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / d, y: v.y / d };
};
const edgeKey = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);

export function createWorld(seed: string, rawSettings: Partial<SimSettings> = {}): SimWorld {
  const settings = clampSettings(rawSettings);
  const rng = createSeededRandom(seed);
  const agents: Agent[] = Array.from({ length: settings.population }, (_, id) => {
    const angle = (Math.PI * 2 * id) / settings.population + rng.between(-0.28, 0.28);
    const radius = 80 + rng.between(0, 220);
    const intelligence = clamp(52 + rng.between(-settings.intelligenceVariance / 2, settings.intelligenceVariance / 2) + settings.aiToolAccess * 0.18, 1, 100);
    return {
      id,
      position: { x: WORLD_WIDTH / 2 + Math.cos(angle) * radius, y: WORLD_HEIGHT / 2 + Math.sin(angle) * radius },
      velocity: { x: rng.between(-0.4, 0.4), y: rng.between(-0.4, 0.4) },
      hunger: rng.between(10, 35),
      energy: rng.between(64, 100),
      alive: true,
      memory: settings.memoryDepth,
      trust: clamp(settings.trust + rng.between(-12, 12), 0, 100),
      intelligence,
      cooperation: clamp(settings.cooperationBias + rng.between(-12, 12), 0, 100),
      leadership: clamp(settings.leadershipBias + rng.between(-15, 15), 0, 100),
      knownFood: [],
      knownDanger: [],
      connections: [],
      role: id < 3 ? 'isolated' : rng.next() > 0.5 ? 'forager' : 'scout',
      centrality: 0,
      age: 0,
    };
  });
  const foodCount = Math.round(8 + settings.resourceAbundance / 4);
  const dangerCount = Math.round(settings.dangerLevel / 18 + settings.failurePressure / 28);
  const food: Food[] = Array.from({ length: foodCount }, (_, id) => ({
    id,
    position: { x: rng.between(70, WORLD_WIDTH - 70), y: rng.between(70, WORLD_HEIGHT - 70) },
    amount: rng.between(35, 100),
  }));
  const danger: Danger[] = Array.from({ length: dangerCount }, (_, id) => ({
    id,
    position: { x: rng.between(90, WORLD_WIDTH - 90), y: rng.between(90, WORLD_HEIGHT - 90) },
    radius: rng.between(42, 90),
    intensity: clamp(settings.dangerLevel / 100 + rng.between(0.05, 0.4), 0, 1.2),
  }));
  return { width: WORLD_WIDTH, height: WORLD_HEIGHT, agents, edges: [], food, danger, shelter: { position: { x: WORLD_WIDTH * 0.5, y: WORLD_HEIGHT * 0.82 }, radius: 58 }, seed, tick: 0, stage: 'nodes', settings };
}

function nearestFood(agent: Agent, food: Food[]): Food | undefined {
  const known = food.filter((item) => item.amount > 0 && agent.knownFood.some((p) => dist(p, item.position) < 4));
  const candidates = known.length ? known : food.filter((item) => item.amount > 0);
  return candidates.sort((a, b) => dist(agent.position, a.position) - dist(agent.position, b.position))[0];
}

export function tickWorld(world: SimWorld, rawSettings: Partial<SimSettings> = world.settings): { world: SimWorld; metrics: MetricsSnapshot } {
  const settings = clampSettings(rawSettings);
  const next: SimWorld = { ...world, settings, tick: world.tick + 1, edges: world.edges.map((edge) => ({ ...edge, strength: edge.strength * 0.992, age: edge.age + 1, disrupted: edge.disrupted })) };
  const rng = createSeededRandom(`${world.seed}:${next.tick}`);

  next.agents = next.agents.map((agent) => {
    if (!agent.alive) return { ...agent, velocity: { x: 0, y: 0 }, connections: [] };
    const updated: Agent = { ...agent, age: agent.age + 1, knownFood: agent.knownFood.slice(-settings.memoryDepth), knownDanger: agent.knownDanger.slice(-settings.memoryDepth) };
    updated.hunger = clamp(updated.hunger + 0.045 + settings.dangerLevel * 0.0007, 0, 100);
    updated.energy = clamp(updated.energy - 0.025 - updated.hunger * 0.0005, 0, 100);

    next.food.forEach((item) => {
      if (item.amount > 0 && dist(updated.position, item.position) < 92 + updated.intelligence * 0.55) updated.knownFood.push(item.position);
    });
    next.danger.forEach((zone) => {
      if (dist(updated.position, zone.position) < zone.radius + 95) updated.knownDanger.push(zone.position);
    });

    const target = nearestFood(updated, next.food);
    let desired: Vec2 = target ? norm({ x: target.position.x - updated.position.x, y: target.position.y - updated.position.y }) : norm({ x: rng.between(-1, 1), y: rng.between(-1, 1) });
    updated.knownDanger.forEach((danger) => {
      const d = dist(updated.position, danger);
      if (d < 145) {
        const away = norm({ x: updated.position.x - danger.x, y: updated.position.y - danger.y });
        desired = { x: desired.x + away.x * (1.7 - d / 145), y: desired.y + away.y * (1.7 - d / 145) };
      }
    });
    const speed = 0.65 + updated.energy / 105 + settings.communicationSpeed / 220;
    const direction = norm(desired);
    updated.velocity = { x: updated.velocity.x * 0.66 + direction.x * speed * 0.34, y: updated.velocity.y * 0.66 + direction.y * speed * 0.34 };
    updated.position = { x: clamp(updated.position.x + updated.velocity.x, 18, next.width - 18), y: clamp(updated.position.y + updated.velocity.y, 18, next.height - 18) };

    next.food.forEach((item) => {
      if (item.amount > 0 && dist(updated.position, item.position) < 16) {
        const eaten = Math.min(1.4, item.amount);
        item.amount -= eaten;
        updated.hunger = clamp(updated.hunger - eaten * 9, 0, 100);
        updated.energy = clamp(updated.energy + eaten * 5, 0, 100);
      }
    });
    next.danger.forEach((zone) => {
      if (dist(updated.position, zone.position) < zone.radius) updated.energy = clamp(updated.energy - zone.intensity * (0.12 + settings.failurePressure / 900), 0, 100);
    });
    if (next.shelter && dist(updated.position, next.shelter.position) < next.shelter.radius) updated.energy = clamp(updated.energy + 0.05, 0, 100);
    if (updated.hunger >= 100 || updated.energy <= 0) {
      updated.alive = false;
      updated.deathCause = updated.hunger >= 100 ? 'hunger' : 'danger';
    }
    return updated;
  });

  const edgeMap = new Map(next.edges.map((edge) => [edgeKey(edge.a, edge.b), edge]));
  const alive = next.agents.filter((agent) => agent.alive);
  for (let i = 0; i < alive.length; i += 1) {
    for (let j = i + 1; j < alive.length; j += 1) {
      const a = alive[i];
      const b = alive[j];
      const d = dist(a.position, b.position);
      const communicationChance = (settings.trust + a.trust + b.trust + settings.cooperationBias + settings.aiToolAccess * 0.6) / 460;
      if (d < settings.communicationRange && rng.next() < communicationChance) {
        const key = edgeKey(a.id, b.id);
        const current = edgeMap.get(key) ?? { a: a.id, b: b.id, strength: 0, age: 0, disrupted: false };
        current.strength = clamp(current.strength + 0.045 + settings.communicationSpeed / 1500, 0, 1);
        current.disrupted = false;
        edgeMap.set(key, current);
        const foodMemory = [...a.knownFood, ...b.knownFood].slice(-settings.memoryDepth);
        const dangerMemory = [...a.knownDanger, ...b.knownDanger].slice(-settings.memoryDepth);
        a.knownFood = foodMemory;
        b.knownFood = foodMemory;
        a.knownDanger = dangerMemory;
        b.knownDanger = dangerMemory;
        a.trust = clamp(a.trust + 0.012 * settings.cooperationBias - settings.failurePressure * 0.0008, 0, 100);
        b.trust = clamp(b.trust + 0.012 * settings.cooperationBias - settings.failurePressure * 0.0008, 0, 100);
      }
    }
  }
  next.edges = Array.from(edgeMap.values()).map((edge) => ({ ...edge, disrupted: edge.disrupted || edge.strength < 0.035 || rng.next() < settings.failurePressure / 32000 })).filter((edge) => edge.strength > 0.02);

  const degree = new Map<number, number>();
  next.agents.forEach((agent) => degree.set(agent.id, 0));
  next.edges.forEach((edge) => {
    if (!edge.disrupted) {
      degree.set(edge.a, (degree.get(edge.a) ?? 0) + 1);
      degree.set(edge.b, (degree.get(edge.b) ?? 0) + 1);
    }
  });
  const maxDegree = Math.max(1, ...Array.from(degree.values()));
  next.agents = next.agents.map((agent) => {
    if (!agent.alive) return agent;
    const centrality = (degree.get(agent.id) ?? 0) / maxDegree;
    const role =
      centrality > 0.76 && settings.centralisation + settings.leadershipBias > settings.decentralisationPressure + 45
        ? 'coordinator'
        : settings.aiToolAccess + settings.decentralisationPressure > 145 && (degree.get(agent.id) ?? 0) > 2
          ? 'institutional_node'
          : agent.age > 1200 && agent.knownDanger.length + agent.knownFood.length > 8
            ? 'elder'
            : agent.knownDanger.length > agent.knownFood.length
              ? 'scout'
              : (degree.get(agent.id) ?? 0) > 2
                ? 'forager'
                : 'isolated';
    return { ...agent, centrality, role, connections: next.edges.filter((edge) => !edge.disrupted && (edge.a === agent.id || edge.b === agent.id)).map((edge) => (edge.a === agent.id ? edge.b : edge.a)) };
  });
  const metrics = computeMetrics(next);
  next.stage = metrics.stage;
  return { world: next, metrics };
}
