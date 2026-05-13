'use client';

import Link from 'next/link';
import { useEffect, useMemo, useReducer, useState } from 'react';
import {
  StageId,
  clampParameters,
  defaultParameters,
  deriveSimulation,
  encodeReplayRun,
  nextStage,
  parameterBounds,
  previousStage,
  stageLabels,
  stageOrder,
  stageRecaps,
  type SimulatorParameters,
  type SimulatorState,
} from '../../../lib/first-coordination/simulation';

type JourneyState = {
  stage: StageId;
  parameters: SimulatorParameters;
  seed: string;
  step: number;
  selectedNodeId: string | null;
};

type Action =
  | { type: 'stage'; stage: StageId }
  | { type: 'next' }
  | { type: 'previous' }
  | { type: 'parameter'; key: keyof SimulatorParameters; value: number }
  | { type: 'step' }
  | { type: 'reset' }
  | { type: 'select'; id: string | null }
  | { type: 'seeded' };

const initialJourney: JourneyState = {
  stage: 'nodes',
  parameters: defaultParameters,
  seed: 'first-coordination',
  step: 0,
  selectedNodeId: null,
};

function reducer(state: JourneyState, action: Action): JourneyState {
  switch (action.type) {
    case 'stage':
      return { ...state, stage: action.stage, step: state.step + 1, selectedNodeId: null };
    case 'next':
      return { ...state, stage: nextStage(state.stage), step: state.step + 1, selectedNodeId: null };
    case 'previous':
      return { ...state, stage: previousStage(state.stage), step: state.step + 1, selectedNodeId: null };
    case 'parameter':
      return { ...state, parameters: clampParameters({ ...state.parameters, [action.key]: action.value }), step: state.step + 1 };
    case 'step':
      return { ...state, step: state.step + 1, stage: nextStage(state.stage) };
    case 'seeded':
      return { ...state, seed: `first-coordination-${state.step + 1}`, step: state.step + 1 };
    case 'select':
      return { ...state, selectedNodeId: action.id };
    case 'reset':
      return initialJourney;
    default:
      return state;
  }
}

function StaticFallback({ onReset }: { onReset?: () => void }) {
  return (
    <section className="rounded-3xl border border-amber-300/30 bg-slate-950/90 p-6 text-slate-100 shadow-2xl shadow-cyan-950/30" role="status" aria-live="polite">
      <h2 className="text-2xl font-semibold text-amber-200">The coordination sequence, in static form</h2>
      <p className="mt-3 text-slate-300">The interactive renderer could not start, but the thesis remains visible here.</p>
      <ol className="mt-5 grid gap-3 md:grid-cols-2">
        {stageOrder.map((stage) => (
          <li key={stage} className="rounded-2xl border border-cyan-300/20 bg-white/[0.04] p-4">
            <strong className="block text-cyan-100">{stageLabels[stage]}</strong>
            <span className="mt-1 block text-sm text-slate-300">{stageRecaps[stage]}</span>
          </li>
        ))}
      </ol>
      {onReset ? <button onClick={onReset} className="mt-5 rounded-full bg-amber-300 px-5 py-2 font-semibold text-slate-950">Reset simulator</button> : null}
    </section>
  );
}

function NetworkWorkbench({ state, selectedNodeId, onSelect }: { state: SimulatorState; selectedNodeId: string | null; onSelect: (id: string | null) => void }) {
  const selected = state.nodes.find((node) => node.id === selectedNodeId) || null;
  return (
    <div className="relative min-h-[430px] overflow-hidden rounded-3xl border border-cyan-300/20 bg-[radial-gradient(circle_at_50%_35%,rgba(20,184,166,0.18),rgba(2,6,23,0.96)_58%)] shadow-2xl shadow-cyan-950/40" aria-label="Coordination network visualization">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" role="img" aria-label={`${stageLabels[state.stage]} network with ${state.metrics.nodeCount} active nodes and ${state.metrics.edgeCount} active edges`} preserveAspectRatio="none">
        <defs>
          <filter id="glow"><feGaussianBlur stdDeviation="0.8" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        {state.stage === 'civilisation' || state.stage === 'distributed_intelligence' ? (
          <g opacity="0.28">
            <rect x="12" y="16" width="76" height="62" rx="6" fill="none" stroke="#fbbf24" strokeWidth="0.4" strokeDasharray="2 2" />
            <path d="M18 68 H82 M24 24 V76 M50 18 V82 M76 24 V76" stroke="#fbbf24" strokeWidth="0.25" />
          </g>
        ) : null}
        {state.groups.map((group, index) => {
          const members = state.nodes.filter((node) => group.nodeIds.includes(node.id));
          if (!members.length) return null;
          const cx = members.reduce((sum, node) => sum + node.x, 0) / members.length;
          const cy = members.reduce((sum, node) => sum + node.y, 0) / members.length;
          return <circle key={group.id} cx={cx} cy={cy} r={10 + group.cohesion * 10} fill={index % 2 ? '#0891b222' : '#f59e0b1f'} stroke="#67e8f9" strokeWidth="0.25" strokeDasharray="1.5 1.5" />;
        })}
        {state.edges.map((edge) => {
          const source = state.nodes.find((node) => node.id === edge.source);
          const target = state.nodes.find((node) => node.id === edge.target);
          if (!source || !target) return null;
          return <line key={edge.id} x1={source.x} y1={source.y} x2={target.x} y2={target.y} stroke={edge.disrupted ? '#ef4444' : state.stage === 'distributed_intelligence' ? '#22d3ee' : '#60a5fa'} strokeWidth={edge.disrupted ? 0.18 : 0.18 + edge.strength * 0.5} opacity={edge.disrupted ? 0.5 : 0.28 + edge.strength * 0.5} strokeDasharray={edge.disrupted ? '1 1.2' : undefined} />;
        })}
        {state.nodes.map((node) => (
          <g key={node.id} tabIndex={0} role="button" aria-label={`${node.id}, ${node.role}, energy ${node.energy}`} onClick={() => onSelect(node.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onSelect(node.id); }} className="cursor-pointer outline-none">
            <circle cx={node.x} cy={node.y} r={node.role === 'coordinator' ? 2.3 : node.role === 'institutional_node' ? 2 : 1.45} fill={node.failed ? '#7f1d1d' : node.id === selectedNodeId ? '#fbbf24' : '#f8fafc'} stroke={node.role === 'coordinator' ? '#f59e0b' : '#67e8f9'} strokeWidth="0.35" filter="url(#glow)" />
            {state.stage === 'hierarchy' && node.role === 'coordinator' ? <circle cx={node.x} cy={node.y} r="6" fill="none" stroke="#f59e0b" strokeWidth="0.35" /> : null}
            {state.stage === 'distributed_intelligence' && !node.failed ? <circle cx={node.x} cy={node.y} r="3.4" fill="none" stroke="#22c55e" strokeWidth="0.16" opacity="0.7" /> : null}
          </g>
        ))}
      </svg>
      <div className="absolute left-4 top-4 max-w-sm rounded-2xl border border-white/10 bg-slate-950/80 p-4 backdrop-blur">
        <p className="text-xs uppercase tracking-[0.25em] text-amber-200">Selected stage</p>
        <h2 className="mt-1 text-xl font-semibold text-white">{stageLabels[state.stage]}</h2>
        <p className="mt-2 text-sm text-slate-300">{stageRecaps[state.stage]}</p>
      </div>
      {selected ? (
        <aside className="absolute bottom-4 right-4 w-64 rounded-2xl border border-amber-300/30 bg-slate-950/90 p-4 text-sm text-slate-200">
          <div className="flex items-center justify-between"><strong className="text-amber-100">{selected.id}</strong><button onClick={() => onSelect(null)} className="text-slate-400">Close</button></div>
          <p>Role: {selected.role}</p><p>Energy: {selected.energy}</p><p>Connections: {selected.centrality}</p><p>Centrality: {Math.round((selected.centrality / Math.max(1, state.metrics.edgeCount)) * 100)}%</p>
        </aside>
      ) : null}
    </div>
  );
}

function KPIStrip({ state }: { state: SimulatorState }) {
  const items = [
    ['Active nodes', state.metrics.nodeCount, 'living units'],
    ['Edges', state.metrics.edgeCount, `${state.metrics.density}% density`],
    ['Cluster cohesion', `${state.metrics.clusterCohesion}%`, 'repeated coordination'],
    ['Centrality', `${state.metrics.centrality}%`, 'routing concentration'],
    ['Coordination speed', `${state.metrics.coordinationSpeed}%`, 'information flow'],
    ['Resilience', `${state.metrics.resilience}%`, 'survives disruption'],
    ['Disrupted paths', state.metrics.disruptedPaths, 'failed links'],
    ['Inversion progress', `${state.metrics.inversionProgress}%`, 'mesh over pyramid'],
  ];
  return <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Educational metrics">{items.map(([label, value, helper]) => <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><p className="text-xs uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 text-2xl font-semibold text-white">{value}</p><p className="mt-1 text-xs text-slate-400">{helper}</p></div>)}</section>;
}

function ParameterControls({ parameters, dispatch }: { parameters: SimulatorParameters; dispatch: React.Dispatch<Action> }) {
  const labels: Record<keyof SimulatorParameters, string> = {
    nodeCount: 'Node count', connectivity: 'Connectivity', trust: 'Trust', centralisation: 'Centralisation', communicationSpeed: 'Communication speed', failurePressure: 'Failure pressure',
  };
  const helpers: Record<keyof SimulatorParameters, string> = {
    nodeCount: 'Changing this immediately redraws the number of nodes.', connectivity: 'Higher values create more possible relationships.', trust: 'Higher trust strengthens edges and clusters.', centralisation: 'Higher values route more flow through a central node.', communicationSpeed: 'Higher values make coordination faster.', failurePressure: 'Higher values disrupt paths and lower resilience.',
  };
  return <section className="rounded-3xl border border-white/10 bg-slate-950/70 p-5"><h2 className="text-lg font-semibold text-white">Parameters</h2><div className="mt-4 grid gap-4 md:grid-cols-2">{(Object.keys(parameters) as (keyof SimulatorParameters)[]).map((key) => <label key={key} className="block rounded-2xl bg-white/[0.03] p-3"><span className="flex justify-between text-sm font-medium text-slate-100"><span>{labels[key]}</span><span className="text-amber-200">{parameters[key]}</span></span><input className="mt-2 w-full accent-amber-300" type="range" min={parameterBounds[key].min} max={parameterBounds[key].max} step={parameterBounds[key].step} value={parameters[key]} onChange={(event) => dispatch({ type: 'parameter', key, value: Number(event.target.value) })} aria-label={labels[key]} /><span className="mt-1 block text-xs text-slate-400">{helpers[key]}</span></label>)}</div></section>;
}

export default function FirstCoordinationPage() {
  const [journey, dispatch] = useReducer(reducer, initialJourney);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState('');
  const state = useMemo(() => {
    try { return deriveSimulation(journey.stage, journey.parameters, journey.seed, journey.step); } catch { setFailed(true); return deriveSimulation('nodes'); }
  }, [journey]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;
    const timer = window.setInterval(() => dispatch({ type: 'step' }), 12000);
    return () => window.clearInterval(timer);
  }, []);

  async function copySummary() {
    const summary = `${stageLabels[state.stage]} — nodes ${state.metrics.nodeCount}, edges ${state.metrics.edgeCount}, hierarchy dependency ${state.metrics.hierarchyDependency}%, inversion ${state.metrics.inversionProgress}%. Seed ${state.seed}.`;
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(summary);
      setNotice('Result summary copied.');
    } catch { setNotice('Copy is unavailable in this browser, but the result remains visible.'); }
  }

  function downloadJson() {
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `first-coordination-${state.seed}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setNotice('JSON export prepared.');
    } catch { setNotice('Download is unavailable in this browser.'); }
  }

  if (failed) return <main className="min-h-screen bg-slate-950 p-6"><StaticFallback onReset={() => { setFailed(false); dispatch({ type: 'reset' }); }} /></main>;
  const replayId = encodeReplayRun(state);

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 md:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-3xl border border-amber-300/20 bg-[linear-gradient(135deg,rgba(15,23,42,0.98),rgba(8,47,73,0.58))] p-6 shadow-2xl shadow-cyan-950/30">
          <p className="text-sm uppercase tracking-[0.35em] text-amber-200">The First Coordination Simulator</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-tight text-white md:text-6xl">Nodes form edges. Edges form coordination. Coordination changes civilisation.</h1>
          <p className="mt-4 max-w-3xl text-lg text-slate-300">A public, local-only educational simulator showing isolated agents becoming networks, hierarchies, institutions, and finally a distributed intelligence mesh.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={() => dispatch({ type: 'stage', stage: 'nodes' })} className="rounded-full bg-amber-300 px-5 py-2 font-semibold text-slate-950">Start Simulation</button>
            <button onClick={() => dispatch({ type: 'previous' })} className="rounded-full border border-white/20 px-5 py-2">Back</button>
            <button onClick={() => dispatch({ type: 'next' })} className="rounded-full border border-cyan-300/40 px-5 py-2 text-cyan-100">Next stage</button>
            <button onClick={() => dispatch({ type: 'step' })} className="rounded-full border border-white/20 px-5 py-2">Step</button>
            <button onClick={() => dispatch({ type: 'seeded' })} className="rounded-full border border-white/20 px-5 py-2">Seeded Run</button>
            <button onClick={() => dispatch({ type: 'reset' })} className="rounded-full border border-white/20 px-5 py-2">Reset</button>
            <button onClick={copySummary} className="rounded-full border border-white/20 px-5 py-2">Copy result</button>
            <button onClick={downloadJson} className="rounded-full border border-white/20 px-5 py-2">Download JSON</button>
            <Link href={`/simulator/first-coordination/replay/${replayId}`} className="rounded-full border border-amber-300/40 px-5 py-2 text-amber-100">Share replay</Link>
          </div>
          {notice ? <p className="mt-3 text-sm text-amber-100" role="status">{notice}</p> : null}
        </header>

        <nav className="grid gap-2 md:grid-cols-6" aria-label="Six-stage journey navigation">
          {stageOrder.map((stage) => <button key={stage} onClick={() => dispatch({ type: 'stage', stage })} aria-current={journey.stage === stage ? 'step' : undefined} className={`rounded-2xl border p-3 text-left text-sm ${journey.stage === stage ? 'border-amber-300 bg-amber-300/15 text-amber-50 ring-2 ring-amber-300/40' : 'border-white/10 bg-white/[0.03] text-slate-300'}`}><span className="block font-semibold">{stageLabels[stage]}</span><span className="mt-1 block text-xs opacity-80">{stageRecaps[stage]}</span></button>)}
        </nav>

        <NetworkWorkbench state={state} selectedNodeId={journey.selectedNodeId} onSelect={(id) => dispatch({ type: 'select', id })} />
        <KPIStrip state={state} />
        <ParameterControls parameters={journey.parameters} dispatch={dispatch} />

        <section className="grid gap-5 md:grid-cols-2">
          <article className="rounded-3xl border border-white/10 bg-white/[0.04] p-5"><h2 className="text-xl font-semibold text-amber-100">What You Are Watching</h2><p className="mt-3 text-slate-300">Communication creates edges. Edges move information. Information improves survival. Repeated reliable edges become coordination groups, then routing centres, then institutions. The visual state is derived in order, so hierarchy and civilisation are not disconnected scenes.</p></article>
          <article className="rounded-3xl border border-white/10 bg-white/[0.04] p-5"><h2 className="text-xl font-semibold text-cyan-100">The Thesis</h2><p className="mt-3 text-slate-300">Hierarchy forms when one node controls information. Distributed cognition emerges when intelligence spreads across many nodes, tools, local feedback loops, and redundant paths. The key comparison is pyramid dependency versus mesh resilience.</p></article>
        </section>
      </div>
    </main>
  );
}
