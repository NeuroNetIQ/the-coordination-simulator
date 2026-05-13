import type { CoordinationMode, SimulationMetrics, SimulationState } from './types';
import { clamp } from './random';

function possibleEdges(n: number): number {
  return n < 2 ? 0 : (n * (n - 1)) / 2;
}

function average(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function modeResilienceModifier(mode: CoordinationMode, centralization: number): number {
  if (mode === 'centralized') return 0.42 - centralization * 0.24;
  if (mode === 'hierarchical') return 0.58 - Math.abs(centralization - 0.55) * 0.18;
  return 0.82 - centralization * 0.18;
}

export function calculateMetrics(state: Omit<SimulationState, 'metrics'>): SimulationMetrics {
  const living = state.agents.filter((agent) => agent.alive);
  const livingIds = new Set(living.map((agent) => agent.id));
  const activeEdges = state.edges.filter((edge) => livingIds.has(edge.from) && livingIds.has(edge.to) && edge.strength > 0.08);
  const edgeCount = activeEdges.length;
  // Edge density is the documented undirected graph formula: 2E / (N(N-1)). It returns 0 for N < 2.
  const edgeDensity = possibleEdges(living.length) === 0 ? 0 : clamp((2 * edgeCount) / (living.length * (living.length - 1)), 0, 1);
  const degrees = living.map((agent) => activeEdges.filter((edge) => edge.from === agent.id || edge.to === agent.id).length);
  const maxDegree = degrees.length ? Math.max(...degrees) : 0;
  // Centralization approximates dominance by comparing the largest degree with all active routing paths.
  const centralization = edgeCount === 0 ? 0 : clamp(maxDegree / Math.max(1, edgeCount), 0, 1);
  const averageTrust = clamp(average(living.map((agent) => agent.trust)), 0, 1);
  const averageEnergy = clamp(average(living.map((agent) => agent.energy)), 0, 1);
  const averageHunger = clamp(average(living.map((agent) => agent.hunger)), 0, 1);
  const sharedMemory = clamp(average(living.map((agent) => agent.memory.length / Math.max(1, state.settings.memoryDepth))), 0, 1);
  const disruptedPaths = clamp((state.settings.failurePressure * (state.mode === 'distributed' ? 0.55 : state.mode === 'hierarchical' ? 0.8 : 1.08)) + state.settings.edgeDisruption * 0.45, 0, 1);
  const cohesion = clamp(edgeDensity * 0.55 + averageTrust * 0.35 + state.groups.length / Math.max(1, living.length) * 0.1, 0, 1);
  const hierarchyDependency = clamp(centralization * 0.65 + state.hierarchy.dependency * 0.35, 0, 1);
  const resilience = clamp(edgeDensity * 0.25 + averageTrust * 0.2 + averageEnergy * 0.15 + modeResilienceModifier(state.mode, centralization) * 0.3 + state.inversion.redundantPaths * 0.1 - disruptedPaths * 0.35, 0, 1);
  const stability = clamp((living.length / Math.max(1, state.agents.length)) * 0.25 + cohesion * 0.25 + resilience * 0.25 + state.civilisation.stability * 0.25 - averageHunger * 0.15, 0, 1);
  const inversionProgress = clamp(state.inversion.decentralizedSensing * 0.25 + state.inversion.feedbackLoops * 0.25 + state.inversion.redundantPaths * 0.25 + (1 - hierarchyDependency) * 0.25, 0, 1);
  // Distribution index intentionally rewards dense trusted mesh communication and penalizes pyramid dominance.
  const distributionIndex = clamp(edgeDensity * averageTrust * (1 - centralization), 0, 1) * 100;
  // Collective intelligence is an educational composite: survival + memory sharing + connectivity + low fragmentation.
  const collectiveIntelligence = clamp((living.length / Math.max(1, state.agents.length)) * 0.22 + sharedMemory * 0.22 + edgeDensity * 0.18 + averageEnergy * 0.14 + inversionProgress * 0.16 - disruptedPaths * 0.08, 0, 1) * 100;

  return {
    nodeCount: state.agents.length,
    livingNodes: living.length,
    edgeCount,
    edgeDensity,
    clusterFormation: clamp(state.groups.length / Math.max(1, Math.ceil(living.length / 4)), 0, 1),
    cohesion,
    centralization,
    coordinationSpeed: clamp(state.settings.communicationRange * 0.4 + averageTrust * 0.25 + state.settings.aiToolAccess * 0.25 - state.settings.communicationDelay * 0.25, 0, 1),
    hierarchyDependency,
    resilience,
    disruptedPaths,
    stability,
    inversionProgress,
    survivalRate: clamp(living.length / Math.max(1, state.agents.length), 0, 1) * 100,
    averageHunger: averageHunger * 100,
    averageTrust: averageTrust * 100,
    hierarchyIndex: centralization * 100,
    distributionIndex,
    coordinatorCentrality: centralization * 100,
    collectiveIntelligence,
    institutionCount: state.civilisation.institutionCount,
    civilisationStability: stability * 100,
  };
}
