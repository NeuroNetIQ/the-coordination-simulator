import { sanitizePlainText, type StageId } from './validation';

export type EntityKind = 'node' | 'edge' | 'group' | 'hierarchy' | 'civilisation' | 'inversion' | 'stage';

export interface SelectedEntity {
  kind: EntityKind;
  id: string;
  label: string;
  stage?: StageId;
  metrics?: Record<string, number | string | boolean | null | undefined>;
}

export interface EvidenceEvent {
  tick: number;
  stage: StageId;
  label: string;
  detail: string;
  threshold?: string;
}

export interface EvidenceContext {
  seed: string;
  simulatorVersion: string;
  privacyFilter: 'local-only' | 'aggregate-only' | 'unknown';
  selected?: SelectedEntity | null;
  events: EvidenceEvent[];
  formulas: FormulaReference[];
}

export interface FormulaReference {
  id: string;
  label: string;
  plainLanguage: string;
  expression: string;
  range: string;
}

export const FORMULA_REFERENCES: FormulaReference[] = [
  {
    id: 'network-density',
    label: 'Network Density',
    plainLanguage: 'How much of the possible living-agent network is actually connected.',
    expression: 'actual_edges / (living_nodes * (living_nodes - 1) / 2); returns 0 below two living nodes',
    range: '0–1',
  },
  {
    id: 'hierarchy-index',
    label: 'Hierarchy Index',
    plainLanguage: 'How much coordination depends on the most connected node.',
    expression: '(max_node_degree / total_edges) * 100; returns 0 when total_edges is 0',
    range: '0–100',
  },
  {
    id: 'distribution-index',
    label: 'Distribution Index',
    plainLanguage: 'How strongly the mesh shares information without a dominant bottleneck.',
    expression: 'network_density * average_trust * (1 - hierarchy_index / 100) * 100',
    range: '0–100',
  },
  {
    id: 'stability-score',
    label: 'Civilisation Stability',
    plainLanguage: 'A bounded teaching score combining survival, trust, energy, institutions, danger losses, fragmentation, and excess hierarchy.',
    expression: 'weighted survival + trust + energy + institutions - hunger - danger_deaths - fragmentation - excess_hierarchy',
    range: '0–100',
  },
];

export function safeEntity(entity: SelectedEntity | null | undefined): SelectedEntity | null {
  if (!entity) return null;
  const metrics: SelectedEntity['metrics'] = {};
  for (const [key, value] of Object.entries(entity.metrics ?? {})) {
    metrics[sanitizePlainText(key, 40)] = typeof value === 'string' ? sanitizePlainText(value, 160) : value;
  }
  return {
    kind: entity.kind,
    id: sanitizePlainText(entity.id, 80),
    label: sanitizePlainText(entity.label, 120),
    stage: entity.stage,
    metrics,
  };
}

export function safeEvidenceEvents(events: EvidenceEvent[], limit = 12): EvidenceEvent[] {
  return events.slice(-limit).map((event) => ({
    tick: Number.isFinite(event.tick) ? Math.max(0, Math.round(event.tick)) : 0,
    stage: event.stage,
    label: sanitizePlainText(event.label, 120),
    detail: sanitizePlainText(event.detail, 240),
    threshold: event.threshold ? sanitizePlainText(event.threshold, 160) : undefined,
  }));
}

export function stageEvidenceCopy(stage: StageId): string {
  switch (stage) {
    case 'nodes':
      return 'The smallest meaningful units are isolated agents. Survival depends on what each node can sense alone.';
    case 'edges':
      return 'Communication creates edges. Edges move information about food, danger, and shelter.';
    case 'coordination':
      return 'Repeated useful edges become coordination. The group starts acting faster than isolated agents.';
    case 'hierarchy':
      return 'Hierarchy appears when one node controls a large share of the useful information paths.';
    case 'civilisation':
      return 'Civilisation forms when coordination is stabilized by institutions, memory, norms, and infrastructure.';
    case 'distributed_intelligence':
      return 'The inversion begins when sensing and decision-making spread across the mesh instead of depending on one center.';
  }
}
