'use client';

import { useMemo, useState } from 'react';
import { EntityEvidencePanel } from './components/EntityEvidencePanel';
import { KpiStrip, type CoordinationKpis } from './components/KpiStrip';
import { ReactFlowNetworkPanel, type NetworkEdge, type NetworkNode } from './components/ReactFlowNetworkPanel';
import { StageNavigation } from './components/StageNavigation';
import { FORMULA_REFERENCES, type EvidenceEvent, type SelectedEntity } from './simulation/evidence';
import { DEFAULT_PARAMS, PARAM_BOUNDS, STAGE_LABELS, sanitizeParams, sanitizeSeed, type NumericParamKey, type StageId } from './simulation/validation';

const VERSION = 'first-coordination-v1.0.0-local';

const stageNodes: Record<StageId, NetworkNode[]> = {
  nodes: [
    { id: 'a', label: 'Agent A', x: 260, y: 260, role: 'primitive', centrality: 0.05 },
    { id: 'b', label: 'Agent B', x: 450, y: 170, role: 'primitive', centrality: 0.05 },
    { id: 'c', label: 'Agent C', x: 640, y: 300, role: 'primitive', centrality: 0.05 },
  ],
  edges: [
    { id: 'a', label: 'Agent A', x: 260, y: 260, role: 'primitive', centrality: 0.18 },
    { id: 'b', label: 'Agent B', x: 450, y: 170, role: 'primitive', centrality: 0.2 },
    { id: 'c', label: 'Agent C', x: 640, y: 300, role: 'primitive', centrality: 0.18 },
  ],
  coordination: [
    { id: 'a', label: 'Scout', x: 245, y: 270, role: 'sensor', centrality: 0.28 },
    { id: 'b', label: 'Forager', x: 440, y: 175, role: 'primitive', centrality: 0.26 },
    { id: 'c', label: 'Builder', x: 645, y: 280, role: 'builder', centrality: 0.24 },
    { id: 'd', label: 'Elder', x: 455, y: 335, role: 'primitive', centrality: 0.22 },
  ],
  hierarchy: [
    { id: 'leader', label: 'Coordinator', x: 450, y: 120, role: 'coordinator', centrality: 0.9 },
    { id: 'a', label: 'Follower A', x: 250, y: 290, role: 'primitive', centrality: 0.2 },
    { id: 'b', label: 'Follower B', x: 450, y: 330, role: 'primitive', centrality: 0.18 },
    { id: 'c', label: 'Follower C', x: 650, y: 290, role: 'primitive', centrality: 0.2 },
  ],
  civilisation: [
    { id: 'leader', label: 'Council', x: 450, y: 115, role: 'coordinator', centrality: 0.72 },
    { id: 'store', label: 'Granary', x: 330, y: 392, role: 'institution', centrality: 0.5 },
    { id: 'norm', label: 'Norms', x: 570, y: 392, role: 'institution', centrality: 0.48 },
    { id: 'scout', label: 'Scouts', x: 230, y: 250, role: 'sensor', centrality: 0.32 },
    { id: 'builders', label: 'Builders', x: 670, y: 250, role: 'builder', centrality: 0.34 },
  ],
  distributed_intelligence: [
    { id: 'n1', label: 'Local Sensor', x: 180, y: 170, role: 'sensor', centrality: 0.34 },
    { id: 'n2', label: 'Tool Node', x: 330, y: 115, role: 'sensor', centrality: 0.36 },
    { id: 'n3', label: 'Peer Council', x: 500, y: 145, role: 'coordinator', centrality: 0.42 },
    { id: 'n4', label: 'Builder Mesh', x: 685, y: 190, role: 'builder', centrality: 0.34 },
    { id: 'n5', label: 'Shared Memory', x: 335, y: 370, role: 'institution', centrality: 0.38 },
    { id: 'n6', label: 'Feedback Loop', x: 600, y: 355, role: 'sensor', centrality: 0.35 },
  ],
};

const stageEdges: Record<StageId, NetworkEdge[]> = {
  nodes: [],
  edges: [
    { id: 'ab', source: 'a', target: 'b', strength: 0.6, kind: 'memory' },
    { id: 'bc', source: 'b', target: 'c', strength: 0.55, kind: 'trust' },
  ],
  coordination: [
    { id: 'ab', source: 'a', target: 'b', strength: 0.72, kind: 'memory' },
    { id: 'bc', source: 'b', target: 'c', strength: 0.66, kind: 'trust' },
    { id: 'cd', source: 'c', target: 'd', strength: 0.6, kind: 'trust' },
    { id: 'ad', source: 'a', target: 'd', strength: 0.58, kind: 'memory' },
  ],
  hierarchy: [
    { id: 'la', source: 'leader', target: 'a', strength: 0.9, kind: 'command' },
    { id: 'lb', source: 'leader', target: 'b', strength: 0.86, kind: 'command' },
    { id: 'lc', source: 'leader', target: 'c', strength: 0.84, kind: 'command' },
  ],
  civilisation: [
    { id: 'ls', source: 'leader', target: 'store', strength: 0.75, kind: 'command' },
    { id: 'ln', source: 'leader', target: 'norm', strength: 0.72, kind: 'command' },
    { id: 'ss', source: 'scout', target: 'store', strength: 0.68, kind: 'memory' },
    { id: 'bn', source: 'builders', target: 'norm', strength: 0.64, kind: 'trust' },
    { id: 'sb', source: 'scout', target: 'builders', strength: 0.58, kind: 'trust' },
  ],
  distributed_intelligence: [
    { id: '12', source: 'n1', target: 'n2', strength: 0.82, kind: 'redundant' },
    { id: '23', source: 'n2', target: 'n3', strength: 0.8, kind: 'redundant' },
    { id: '34', source: 'n3', target: 'n4', strength: 0.78, kind: 'redundant' },
    { id: '45', source: 'n4', target: 'n6', strength: 0.76, kind: 'redundant' },
    { id: '56', source: 'n5', target: 'n6', strength: 0.84, kind: 'memory' },
    { id: '15', source: 'n1', target: 'n5', strength: 0.74, kind: 'memory' },
    { id: '26', source: 'n2', target: 'n6', strength: 0.7, kind: 'trust' },
    { id: '35', source: 'n3', target: 'n5', strength: 0.72, kind: 'trust' },
  ],
};

function kpisFor(stage: StageId): CoordinationKpis {
  const nodes = stageNodes[stage].length;
  const edges = stageEdges[stage].length;
  const possible = nodes > 1 ? (nodes * (nodes - 1)) / 2 : 0;
  const density = possible ? edges / possible : 0;
  const hierarchy = stage === 'hierarchy' ? 82 : stage === 'civilisation' ? 61 : stage === 'distributed_intelligence' ? 24 : 12;
  return {
    nodeCount: nodes,
    edgeCount: edges,
    networkDensity: density,
    clusterCohesion: stage === 'nodes' ? 5 : Math.min(100, density * 120),
    centralization: hierarchy,
    coordinationSpeed: Math.max(2, 14 - edges),
    stability: stage === 'distributed_intelligence' ? 84 : stage === 'civilisation' ? 72 : stage === 'hierarchy' ? 58 : 30 + edges * 8,
    resilience: stage === 'distributed_intelligence' ? 88 : stage === 'nodes' ? 18 : Math.min(72, 20 + edges * 8),
    disruptedPaths: stage === 'nodes' ? 3 : stage === 'distributed_intelligence' ? 1 : Math.max(1, 6 - edges),
    hierarchyDependency: hierarchy,
    inversionProgress: stage === 'distributed_intelligence' ? 86 : stage === 'civilisation' ? 42 : stage === 'hierarchy' ? 18 : 4,
  };
}

export default function FirstCoordinationExperience() {
  const [stage, setStage] = useState<StageId>('nodes');
  const [seed, setSeed] = useState(() => sanitizeSeed('first-coordination-public-seed'));
  const [selected, setSelected] = useState<SelectedEntity | null>(null);
  const [params, setParams] = useState(() => sanitizeParams(DEFAULT_PARAMS));
  const [message, setMessage] = useState('All interaction is local to this browser session.');

  const events = useMemo<EvidenceEvent[]>(() => [{ tick: 0, stage, label: `${STAGE_LABELS[stage]} selected`, detail: 'The guided journey changed stage without storing personal data.', threshold: stage === 'distributed_intelligence' ? 'Distribution Index exceeds Hierarchy Index' : undefined }], [stage]);
  const kpis = useMemo(() => kpisFor(stage), [stage]);

  function updateParam(key: NumericParamKey, value: string) {
    setParams((current) => sanitizeParams({ ...current, [key]: value }));
  }

  async function copySummary() {
    const summary = `The First Coordination Simulator: stage ${STAGE_LABELS[stage]}, seed ${seed}, nodes ${kpis.nodeCount}, edges ${kpis.edgeCount}, inversion ${kpis.inversionProgress}%.`;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(summary);
      setMessage('Result summary copied.');
    } catch {
      setMessage('Copy is unavailable in this browser. The simulation continues locally.');
    }
  }

  function randomScenario() {
    setSeed(sanitizeSeed(`scenario-${Date.now()}`));
    setStage('distributed_intelligence');
    setParams(sanitizeParams({ ...params, communicationRange: 280, trust: 0.82, decentralisationPressure: 0.88, aiToolAccess: 0.9 }));
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-3xl border border-amber-200/20 bg-[linear-gradient(135deg,rgba(15,23,42,0.96),rgba(8,47,73,0.7))] p-6 shadow-2xl shadow-cyan-950/40">
          <p className="text-xs uppercase tracking-[0.32em] text-amber-200">The trilogy companion experience</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white md:text-6xl">The First Coordination Simulator</h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-200">Watch primitive nodes form edges, edges become coordination, coordination harden into hierarchy, hierarchy stabilize civilisation, and distributed intelligence begin the inversion.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" onClick={() => setStage('edges')} className="rounded-full bg-amber-200 px-5 py-3 font-medium text-slate-950 outline-none focus-visible:ring-2 focus-visible:ring-cyan-200">Start Simulation</button>
            <button type="button" onClick={() => { setStage('nodes'); setSelected(null); setSeed('first-coordination-public-seed'); }} className="rounded-full border border-white/20 px-5 py-3 text-slate-100 outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-amber-300">Reset</button>
            <button type="button" onClick={randomScenario} className="rounded-full border border-cyan-300/40 px-5 py-3 text-cyan-100 outline-none hover:bg-cyan-300/10 focus-visible:ring-2 focus-visible:ring-amber-300">Random Scenario</button>
            <button type="button" onClick={copySummary} className="rounded-full border border-emerald-300/40 px-5 py-3 text-emerald-100 outline-none hover:bg-emerald-300/10 focus-visible:ring-2 focus-visible:ring-amber-300">Copy Result Summary</button>
          </div>
          <p className="mt-3 text-sm text-slate-300" role="status">{message}</p>
        </header>

        <section className="grid gap-4 md:grid-cols-2" aria-label="Educational thesis text">
          <article className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <h2 className="text-xl font-semibold text-amber-100">What You Are Watching</h2>
            <p className="mt-2 leading-7 text-slate-300">Communication creates edges. Edges move information. Information improves survival. When repeated information paths become reliable, agents coordinate instead of merely surviving alone.</p>
          </article>
          <article className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <h2 className="text-xl font-semibold text-amber-100">The Thesis</h2>
            <p className="mt-2 leading-7 text-slate-300">Hierarchy forms when one node controls information. Civilisation stabilizes that hierarchy with institutions. Distributed cognition emerges when intelligence spreads through the mesh and reduces dependence on concentrated intelligence.</p>
          </article>
        </section>

        <StageNavigation stage={stage} onStageChange={(next) => { setStage(next); setSelected(null); }} />
        <KpiStrip metrics={kpis} />

        <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
          <ReactFlowNetworkPanel stage={stage} nodes={stageNodes[stage]} edges={stageEdges[stage]} onSelect={setSelected} />
          <EntityEvidencePanel context={{ seed, simulatorVersion: VERSION, privacyFilter: 'local-only', selected, events, formulas: FORMULA_REFERENCES }} activeStage={stage} onReset={() => { setSelected(null); setStage('nodes'); }} />
        </div>

        <section className="rounded-2xl border border-white/10 bg-slate-950/80 p-5" aria-labelledby="controls-title">
          <h2 id="controls-title" className="text-xl font-semibold text-white">Controls</h2>
          <p className="mt-1 text-sm text-slate-300">Slider changes apply to the current local run. Population changes are clamped now and used by the next reset in the full simulation loop.</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {(Object.keys(PARAM_BOUNDS) as NumericParamKey[]).slice(0, 11).map((key) => {
              const bound = PARAM_BOUNDS[key];
              return (
                <label key={key} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-200">
                  <span className="flex justify-between gap-3"><span>{bound.label}</span><span className="font-mono text-cyan-100">{params[key]}</span></span>
                  <input className="mt-3 w-full accent-amber-200" type="range" min={bound.min} max={bound.max} step={bound.integer ? 1 : 0.01} value={params[key]} onChange={(event) => updateParam(key, event.target.value)} aria-label={bound.label} />
                  <span className="mt-1 block text-xs text-slate-400">Safe range: {bound.min}–{bound.max} {bound.unit}</span>
                </label>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
