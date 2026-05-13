'use client';

export interface CoordinationKpis {
  nodeCount: number;
  edgeCount: number;
  networkDensity: number;
  clusterCohesion: number;
  centralization: number;
  coordinationSpeed: number;
  stability: number;
  resilience: number;
  disruptedPaths: number;
  hierarchyDependency: number;
  inversionProgress: number;
}

function boundedPercent(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0;
}

function boundedRatio(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

const cards: Array<{ key: keyof CoordinationKpis; label: string; help: string; unit: 'count' | 'ratio' | 'percent' | 'ticks' }> = [
  { key: 'nodeCount', label: 'Nodes', help: 'Living agents or institutions participating in the visible network.', unit: 'count' },
  { key: 'edgeCount', label: 'Edges', help: 'Communication links currently carrying information.', unit: 'count' },
  { key: 'networkDensity', label: 'Edge density', help: 'Actual edges divided by possible edges. Safe at zero when fewer than two nodes live.', unit: 'ratio' },
  { key: 'clusterCohesion', label: 'Cluster cohesion', help: 'How strongly local groups hold together.', unit: 'percent' },
  { key: 'centralization', label: 'Centralization', help: 'How much the network depends on a dominant center.', unit: 'percent' },
  { key: 'coordinationSpeed', label: 'Coordination speed', help: 'Ticks needed for useful information to spread.', unit: 'ticks' },
  { key: 'stability', label: 'Stability', help: 'Bounded teaching score for survival, trust, energy, and institutions.', unit: 'percent' },
  { key: 'resilience', label: 'Resilience', help: 'Ability to keep routing around danger or failed links.', unit: 'percent' },
  { key: 'disruptedPaths', label: 'Disrupted paths', help: 'Routes broken by danger, death, scarcity, or trust collapse.', unit: 'count' },
  { key: 'hierarchyDependency', label: 'Hierarchy dependency', help: 'How much survival relies on concentrated intelligence.', unit: 'percent' },
  { key: 'inversionProgress', label: 'Inversion progress', help: 'Shift from pyramid control toward distributed cognition.', unit: 'percent' },
];

function formatValue(value: number, unit: 'count' | 'ratio' | 'percent' | 'ticks'): string {
  if (!Number.isFinite(value)) return unit === 'ratio' ? '0.00' : unit === 'percent' ? '0%' : '0';
  if (unit === 'count') return String(Math.max(0, Math.round(value)));
  if (unit === 'ticks') return `${Math.max(0, Math.round(value))} ticks`;
  if (unit === 'ratio') return boundedRatio(value).toFixed(2);
  return `${boundedPercent(value)}%`;
}

export function KpiStrip({ metrics }: { metrics: CoordinationKpis }) {
  return (
    <section className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6" aria-label="Educational network metrics">
      {cards.map((card) => {
        const value = metrics[card.key] ?? 0;
        return (
          <article key={card.key} className="rounded-2xl border border-cyan-200/15 bg-slate-950/80 p-3 shadow-lg shadow-cyan-950/20">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-medium text-slate-100">{card.label}</h3>
              <span className="rounded-full bg-amber-300/10 px-2 py-0.5 text-[0.65rem] uppercase tracking-wide text-amber-100">{card.unit}</span>
            </div>
            <p className="mt-2 font-mono text-2xl text-cyan-100">{formatValue(value, card.unit)}</p>
            <p className="mt-2 text-xs leading-5 text-slate-400">{card.help}</p>
          </article>
        );
      })}
    </section>
  );
}
