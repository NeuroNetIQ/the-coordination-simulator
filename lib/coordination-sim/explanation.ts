import { MetricsSnapshot, StageId } from './types';

export const STAGE_COPY: Record<StageId, { label: string; annotation: string; tradeoff: string }> = {
  nodes: {
    label: 'Isolated nodes',
    annotation: 'Agents begin as separate points of survival. They can discover food or danger, but their knowledge is local.',
    tradeoff: 'Isolation is simple and robust against betrayal, but it wastes discoveries and reacts slowly.',
  },
  edges: {
    label: 'Edges appear',
    annotation: 'Communication creates relationships. An edge means information can move from one life to another.',
    tradeoff: 'Edges improve learning, but every relationship can decay under hunger, fear, or distance.',
  },
  coordination: {
    label: 'Coordination forms',
    annotation: 'Clusters begin to act on shared memory. The group can avoid danger and find resources faster than isolated agents.',
    tradeoff: 'Coordination increases capability, but it also introduces dependency on trust and communication channels.',
  },
  hierarchy: {
    label: 'A hierarchy rises',
    annotation: 'When one node holds or routes much of the information, followers gather around it. This is the first pyramid.',
    tradeoff: 'Hierarchy can coordinate quickly at scale, but over-concentration makes the network brittle if the hub fails.',
  },
  civilisation: {
    label: 'Institutions stabilise memory',
    annotation: 'Repeated roles and durable relationships become institutions: builders, elders, coordinators, and shared routines.',
    tradeoff: 'Institutions preserve knowledge, but they can harden into bottlenecks if intelligence stays concentrated.',
  },
  distributed_intelligence: {
    label: 'The inversion begins',
    annotation: 'Tool access and peer-to-peer trust spread cognition through the mesh. The group needs less concentrated intelligence.',
    tradeoff: 'Distributed intelligence can be resilient and adaptive, but it requires reliable shared protocols and high trust.',
  },
};

export const GLOSSARY = [
  ['Centrality', 'How much a single node sits on the paths between others. High centrality often signals leadership or bottleneck power.'],
  ['Hierarchy', 'A coordination pattern where information and decisions concentrate through a smaller number of nodes.'],
  ['Resilience', 'The ability to keep coordinating after danger, scarcity, or node loss disrupts paths.'],
  ['Distributed intelligence', 'A mesh condition where useful memory and problem-solving are spread broadly instead of held by one centre.'],
  ['Inversion', 'The shift from dependence on concentrated intelligence toward shared cognition supported by tools and trust.'],
] as const;

export function interpretationFor(metrics: MetricsSnapshot): string {
  if (metrics.livingNodes === 0) return 'The network has collapsed. Without living nodes, no information can move.';
  if (metrics.inversionProgress > 60 && metrics.distributionIndex > metrics.hierarchyIndex) {
    return 'The mesh is outperforming the pyramid: shared memory, trust, and tool access are reducing dependency on a single coordinator.';
  }
  if (metrics.hierarchyIndex > 45) {
    return 'A coordinator is becoming central. This can accelerate decisions, but resilience now depends on whether knowledge spreads beyond the hub.';
  }
  if (metrics.disruptedPaths > metrics.edgeCount && metrics.resilience < 35) {
    return 'Failure pressure is disrupting paths faster than agents can rebuild trust. Fragmentation is replacing coordination.';
  }
  if (metrics.networkDensity > 28) {
    return 'Edges are becoming a coordination fabric. Information is moving through multiple paths rather than remaining isolated.';
  }
  return 'Watch for the first durable edges: communication creates relationship, relationship moves information, and information changes survival.';
}
