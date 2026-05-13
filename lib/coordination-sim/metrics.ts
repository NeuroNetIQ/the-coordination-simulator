import { Agent, Edge, MetricsSnapshot, SimWorld, clamp } from './types';

const pct = (value: number) => Math.round(clamp(value, 0, 100) * 10) / 10;
const avg = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);

function livingAgents(world: SimWorld): Agent[] {
  return world.agents.filter((agent) => agent.alive);
}

function activeEdges(world: SimWorld): Edge[] {
  const alive = new Set(livingAgents(world).map((agent) => agent.id));
  return world.edges.filter((edge) => !edge.disrupted && edge.strength > 0.05 && alive.has(edge.a) && alive.has(edge.b));
}

function clusterCount(nodes: Agent[], edges: Edge[]): number {
  if (!nodes.length) return 0;
  const ids = new Set(nodes.map((node) => node.id));
  const parent = new Map<number, number>();
  nodes.forEach((node) => parent.set(node.id, node.id));
  const find = (id: number): number => {
    const p = parent.get(id) ?? id;
    if (p === id) return id;
    const root = find(p);
    parent.set(id, root);
    return root;
  };
  const union = (a: number, b: number) => {
    if (!ids.has(a) || !ids.has(b)) return;
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  edges.forEach((edge) => union(edge.a, edge.b));
  return new Set(nodes.map((node) => find(node.id))).size;
}

export function computeMetrics(world: SimWorld): MetricsSnapshot {
  const nodes = livingAgents(world);
  const edges = activeEdges(world);
  const n = nodes.length;
  const possibleEdges = n > 1 ? (n * (n - 1)) / 2 : 0;
  // Edge density is the standard undirected graph formula: 2E / (N(N-1)).
  const edgeDensity = possibleEdges ? edges.length / possibleEdges : 0;
  const degree = new Map<number, number>();
  nodes.forEach((node) => degree.set(node.id, 0));
  edges.forEach((edge) => {
    degree.set(edge.a, (degree.get(edge.a) ?? 0) + 1);
    degree.set(edge.b, (degree.get(edge.b) ?? 0) + 1);
  });
  const maxDegree = Math.max(0, ...Array.from(degree.values()));
  const totalDegree = edges.length * 2;
  // Centrality dominance approximates hierarchy: one node's degree share of all live relationships.
  const dominance = totalDegree ? maxDegree / totalDegree : 0;
  const hierarchyIndex = pct(dominance * 100 * 1.8);
  const averageTrust = avg(nodes.map((node) => node.trust));
  const averageEnergy = avg(nodes.map((node) => node.energy));
  const averageHunger = avg(nodes.map((node) => node.hunger));
  const averageCooperation = avg(nodes.map((node) => node.cooperation));
  const memoryItems = nodes.reduce((sum, node) => sum + node.knownFood.length + node.knownDanger.length, 0);
  const sharedMemory = n ? clamp(memoryItems / Math.max(1, n * 8), 0, 1) : 0;
  const clusters = clusterCount(nodes, edges);
  const clusterFormation = n ? 100 * (1 - clusters / n) : 0;
  const disruptedPaths = world.edges.filter((edge) => edge.disrupted).length + world.agents.filter((agent) => !agent.alive).length;
  const failureLoad = (world.settings.failurePressure + world.settings.dangerLevel) / 200;
  const survivalRate = world.agents.length ? n / world.agents.length : 0;
  const fragmentation = n ? clamp(clusters / Math.max(1, n), 0, 1) : 1;
  const hierarchyNorm = hierarchyIndex / 100;
  const distributionIndex = pct(edgeDensity * (averageTrust / 100) * (1 - hierarchyNorm) * 100);
  const coordinatorCentrality = pct(Math.max(0, ...nodes.map((node) => node.centrality)) * 100);
  const institutionCount = nodes.filter((node) => node.role === 'institutional_node' || node.role === 'elder' || node.role === 'builder').length;
  // Educational, bounded formulas: the goal is stable visual feedback, not academic measurement.
  const collectiveIntelligence = pct(
    survivalRate * 24 +
      sharedMemory * 22 +
      edgeDensity * 18 +
      (averageEnergy / 100) * 12 +
      (averageCooperation / 100) * 12 +
      (world.settings.aiToolAccess / 100) * 12 -
      hierarchyNorm * 8,
  );
  const stability = pct(
    survivalRate * 26 +
      (averageTrust / 100) * 16 +
      (averageEnergy / 100) * 16 +
      edgeDensity * 14 +
      institutionCount * 3 -
      failureLoad * 18 -
      fragmentation * 10,
  );
  const resilience = pct(stability * 0.45 + distributionIndex * 0.35 + survivalRate * 20 - disruptedPaths * 1.4);
  const hierarchyDependency = pct(hierarchyNorm * 70 + (1 - edgeDensity) * 15 + (world.settings.centralisation / 100) * 15);
  const inversionProgress = pct(distributionIndex * 0.45 + collectiveIntelligence * 0.35 + (world.settings.decentralisationPressure + world.settings.aiToolAccess) * 0.1 - hierarchyDependency * 0.18);
  const civilisationStability = pct(stability * 0.5 + collectiveIntelligence * 0.25 + institutionCount * 3 + distributionIndex * 0.15 - averageHunger * 0.08);
  const stage =
    inversionProgress > 56 && distributionIndex > hierarchyIndex
      ? 'distributed_intelligence'
      : institutionCount > 1 && stability > 45
        ? 'civilisation'
        : hierarchyIndex > 38
          ? 'hierarchy'
          : edgeDensity > 0.18
            ? 'coordination'
            : edges.length > 0
              ? 'edges'
              : 'nodes';

  return {
    tick: world.tick,
    stage,
    nodeCount: world.agents.length,
    livingNodes: n,
    edgeCount: edges.length,
    edgeDensity: pct(edgeDensity * 100),
    cohesion: pct(edgeDensity * 55 + (averageTrust / 100) * 45),
    clusterFormation: pct(clusterFormation),
    centralityConcentration: hierarchyIndex,
    coordinationSpeed: pct(world.settings.communicationSpeed * 0.65 + edgeDensity * 35),
    hierarchyDepth: pct(hierarchyIndex * 0.75 + institutionCount * 4),
    stability,
    disruptedPaths,
    resilience,
    hierarchyDependency,
    inversionProgress,
    survivalRate: pct(survivalRate * 100),
    averageHunger: pct(averageHunger),
    averageTrust: pct(averageTrust),
    communicationEdges: edges.length,
    networkDensity: pct(edgeDensity * 100),
    hierarchyIndex,
    distributionIndex,
    coordinatorCentrality,
    collectiveIntelligence,
    institutionCount,
    civilisationStability,
    explanations: {
      edgeDensity: '2E / (N × (N - 1)); safely returns 0 when fewer than two living nodes remain.',
      hierarchyIndex: 'A plain-language concentration score: how much the network depends on the most connected node.',
      distributionIndex: 'Density × average trust × low dominance; high values indicate a mesh rather than a pyramid.',
      resilience: 'Survival, trust, distribution, energy, and disruption combined into a bounded 0–100 score.',
      inversionProgress: 'How far coordination has moved from concentrated intelligence toward shared cognition.',
    },
  };
}
