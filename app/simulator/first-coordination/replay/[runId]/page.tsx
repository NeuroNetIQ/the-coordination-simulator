import Link from 'next/link';
import { decodeReplayRun, stageLabels, stageOrder, stageRecaps } from '../../../../../lib/first-coordination/simulation';

function PublicReplayError() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-100">
      <section className="mx-auto max-w-3xl rounded-3xl border border-amber-300/30 bg-slate-900/80 p-6">
        <p className="text-sm uppercase tracking-[0.3em] text-amber-200">Public replay</p>
        <h1 className="mt-3 text-3xl font-semibold">This replay link could not be opened.</h1>
        <p className="mt-3 text-slate-300">The run identifier is missing, malformed, or no longer available. No private account or stored simulator state is required; you can still open the public simulator and generate a new deterministic run.</p>
        <div className="mt-6"><Link href="/simulator/first-coordination" className="rounded-full bg-amber-300 px-5 py-2 font-semibold text-slate-950">Open simulator</Link></div>
      </section>
    </main>
  );
}

export default function ReplayPage({ params }: { params: { runId: string } }) {
  const state = decodeReplayRun(params.runId);
  if (!state) return <PublicReplayError />;
  const activeEdges = state.edges.filter((edge) => !edge.disrupted);
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 md:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-3xl border border-cyan-300/20 bg-[linear-gradient(135deg,rgba(15,23,42,0.98),rgba(8,47,73,0.5))] p-6">
          <p className="text-sm uppercase tracking-[0.35em] text-amber-200">Read-only public replay</p>
          <h1 className="mt-3 text-4xl font-semibold text-white">{stageLabels[state.stage]}</h1>
          <p className="mt-3 max-w-3xl text-slate-300">A deterministic, privacy-safe report generated from the shared seed and scenario parameters. This page is read-only and does not mutate simulator snapshots.</p>
          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            <Link href="/simulator/first-coordination" className="rounded-full bg-amber-300 px-5 py-2 font-semibold text-slate-950">Open live simulator</Link>
            <span className="rounded-full border border-white/15 px-5 py-2">Seed: {state.seed}</span>
            <span className="rounded-full border border-white/15 px-5 py-2">Version: {state.version}</span>
          </div>
        </header>

        <section className="grid gap-3 md:grid-cols-4" aria-label="KPI deltas and evidence">
          {[
            ['Nodes', state.metrics.nodeCount, 'active units'],
            ['Active edges', state.metrics.edgeCount, `${state.metrics.density}% density`],
            ['Hierarchy dependency', `${state.metrics.hierarchyDependency}%`, 'max degree / total edges'],
            ['Inversion progress', `${state.metrics.inversionProgress}%`, 'mesh resilience signal'],
            ['Resilience', `${state.metrics.resilience}%`, 'density + trust - failures'],
            ['Coordination speed', `${state.metrics.coordinationSpeed}%`, 'communication × trust × density'],
            ['Disrupted paths', state.metrics.disruptedPaths, 'pressure damage'],
            ['Institutions', state.institutions.length, 'durable layers'],
          ].map(([label, value, helper]) => <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><p className="text-xs uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 text-2xl font-semibold text-white">{value}</p><p className="mt-1 text-xs text-slate-400">{helper}</p></div>)}
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-3xl border border-cyan-300/20 bg-slate-900/70 p-5">
            <h2 className="text-xl font-semibold text-cyan-100">Network snapshot</h2>
            <div className="mt-4 overflow-hidden rounded-2xl bg-slate-950">
              <svg viewBox="0 0 100 100" className="h-[420px] w-full" role="img" aria-label="Read-only network graph snapshot" preserveAspectRatio="none">
                {activeEdges.map((edge) => {
                  const source = state.nodes.find((node) => node.id === edge.source);
                  const target = state.nodes.find((node) => node.id === edge.target);
                  if (!source || !target) return null;
                  return <line key={edge.id} x1={source.x} y1={source.y} x2={target.x} y2={target.y} stroke="#38bdf8" strokeWidth={0.2 + edge.strength * 0.5} opacity="0.65" />;
                })}
                {state.nodes.map((node) => <circle key={node.id} cx={node.x} cy={node.y} r={node.role === 'coordinator' ? 2.4 : 1.5} fill={node.failed ? '#7f1d1d' : '#f8fafc'} stroke={node.role === 'coordinator' ? '#f59e0b' : '#67e8f9'} strokeWidth="0.35" />)}
              </svg>
            </div>
          </div>

          <aside className="space-y-5">
            <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
              <h2 className="text-xl font-semibold text-amber-100">Stage timeline</h2>
              <ol className="mt-4 space-y-3">
                {stageOrder.map((stage) => <li key={stage} className={`rounded-2xl border p-3 ${stage === state.stage ? 'border-amber-300 bg-amber-300/10' : 'border-white/10 bg-slate-950/40'}`}><strong className="block text-sm">{stageLabels[stage]}</strong><span className="mt-1 block text-xs text-slate-400">{stageRecaps[stage]}</span></li>)}
              </ol>
            </section>
            <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
              <h2 className="text-xl font-semibold text-cyan-100">Scenario parameters</h2>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                {Object.entries(state.parameters).map(([key, value]) => <div key={key} className="rounded-xl bg-slate-950/60 p-3"><dt className="text-slate-400">{key}</dt><dd className="font-semibold text-white">{value}</dd></div>)}
              </dl>
            </section>
            <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
              <h2 className="text-xl font-semibold text-white">Formula evidence</h2>
              <p className="mt-3 text-sm text-slate-300">Density uses active edges over possible living-node pairs. Hierarchy dependency uses the most connected node divided by active edges. Distribution/inversion rises when trust, communication, density, and decentralised routing increase while failure pressure and pyramid dependency fall.</p>
            </section>
          </aside>
        </section>
      </div>
    </main>
  );
}
