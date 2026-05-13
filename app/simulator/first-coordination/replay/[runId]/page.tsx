import Link from "next/link";
import { getPublicReplayRun, privacySafeReplayExport, type ReplayRun } from "../../../../../lib/coordination-sim/replay";

function pct(value: number) {
  return `${Math.round(value)}%`;
}

function ReplayGraph({ run }: { run: ReplayRun }) {
  const final = run.timeline[run.timeline.length - 1];
  return (
    <div className="rounded-3xl border border-cyan-300/20 bg-slate-950 p-4">
      <div className="relative h-[420px] overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.12),rgba(2,6,23,1)_62%)]" role="img" aria-label="Read-only graph snapshot of the replay final stage">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {final.edges.map((edge) => {
            const from = final.agents.find((agent) => agent.id === edge.from);
            const to = final.agents.find((agent) => agent.id === edge.to);
            if (!from || !to) return null;
            return <line key={`${edge.from}-${edge.to}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={edge.strength > 70 ? "#fbbf24" : "#22d3ee"} strokeOpacity={0.18 + edge.strength / 180} strokeWidth="0.32" />;
          })}
          {final.agents.map((agent) => (
            <g key={agent.id}>
              <circle cx={agent.x} cy={agent.y} r={agent.role === "institutional_node" ? 2.6 : 1.6} fill={agent.alive ? agent.role === "institutional_node" ? "#fbbf24" : "#f8fafc" : "#ef4444"} />
              <circle cx={agent.x} cy={agent.y} r={3 + agent.centrality / 25} fill="none" stroke={agent.role === "institutional_node" ? "#fbbf24" : "#67e8f9"} strokeOpacity="0.24" strokeWidth="0.25" />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

function ExportActions({ run }: { run: ReplayRun }) {
  const encoded = encodeURIComponent(JSON.stringify(privacySafeReplayExport(run)));
  return (
    <div className="flex flex-wrap gap-3" aria-label="Privacy-safe replay actions">
      <a className="rounded-full bg-amber-300 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-100" href={`data:application/json;charset=utf-8,${encoded}`} download={`first-coordination-${run.runId}.json`}>
        Export JSON
      </a>
      <Link className="rounded-full border border-cyan-300/40 px-4 py-2 text-sm font-semibold text-cyan-50 hover:bg-cyan-300/10 focus:outline-none focus:ring-2 focus:ring-cyan-100" href={`/simulator/first-coordination/replay/${encodeURIComponent(run.runId)}`}>
        Share URL
      </Link>
      <Link className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50" href="/simulator/first-coordination">
        Open live simulator
      </Link>
    </div>
  );
}

export default async function ReplayPage({ params }: { params: Promise<{ runId: string }> | { runId: string } }) {
  const resolvedParams = await params;
  const run = await getPublicReplayRun(resolvedParams.runId);

  if (!run) {
    return (
      <main className="min-h-screen bg-slate-950 px-4 py-12 text-white md:px-8">
        <section className="mx-auto max-w-3xl rounded-3xl border border-amber-300/25 bg-slate-900/80 p-8">
          <p className="text-sm uppercase tracking-[0.35em] text-amber-300">Replay unavailable</p>
          <h1 className="mt-4 text-3xl font-semibold">This public run could not be loaded.</h1>
          <p className="mt-4 leading-7 text-slate-300">The run identifier is missing, malformed, or inaccessible. No private state was requested, and no simulation state was mutated.</p>
          <Link className="mt-6 inline-flex rounded-full bg-amber-300 px-5 py-3 font-semibold text-slate-950" href="/simulator/first-coordination">Return to simulator</Link>
        </section>
      </main>
    );
  }

  const first = run.timeline[0].kpis;
  const last = run.timeline[run.timeline.length - 1].kpis;

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
        <header className="rounded-3xl border border-amber-300/20 bg-gradient-to-br from-slate-900 to-slate-950 p-6 md:p-10">
          <p className="text-sm uppercase tracking-[0.4em] text-amber-300">Read-only replay</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight md:text-5xl">{run.report.title}</h1>
          <p className="mt-4 max-w-3xl leading-7 text-slate-300">{run.report.summary}</p>
          <dl className="mt-6 grid gap-3 text-sm md:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"><dt className="text-slate-400">Run ID</dt><dd className="font-mono text-amber-100">{run.runId}</dd></div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"><dt className="text-slate-400">Seed</dt><dd className="font-mono text-cyan-100">{run.seed}</dd></div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"><dt className="text-slate-400">Version</dt><dd>{run.simulatorVersion}</dd></div>
          </dl>
          <div className="mt-6"><ExportActions run={run} /></div>
        </header>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
          <ReplayGraph run={run} />
          <aside className="rounded-3xl border border-cyan-300/15 bg-slate-900/70 p-5">
            <h2 className="text-xl font-semibold text-cyan-100">KPI deltas</h2>
            <div className="mt-4 grid gap-3">
              {[
                ["Survival", first.survivalRate, last.survivalRate],
                ["Network density", first.networkDensity, last.networkDensity],
                ["Hierarchy Index", first.hierarchyIndex, last.hierarchyIndex],
                ["Distribution Index", first.distributionIndex, last.distributionIndex],
                ["Collective intelligence", first.collectiveIntelligence, last.collectiveIntelligence],
                ["Civilisation stability", first.civilisationStability, last.civilisationStability],
              ].map(([label, a, b]) => (
                <div key={label as string} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <div className="flex justify-between text-sm"><span className="text-slate-300">{label}</span><span className="font-mono text-amber-100">{pct(b as number)}</span></div>
                  <div className="mt-2 h-2 rounded-full bg-slate-800"><div className="h-2 rounded-full bg-cyan-300" style={{ width: pct(b as number) }} /></div>
                  <div className="mt-1 text-xs text-slate-500">start {pct(a as number)} → final {pct(b as number)}</div>
                </div>
              ))}
            </div>
          </aside>
        </div>

        <section className="mt-8 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
          <h2 className="text-2xl font-semibold text-amber-200">Stage timeline</h2>
          <ol className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {run.timeline.map((snapshot) => (
              <li key={snapshot.stage} className="rounded-2xl border border-cyan-300/15 bg-slate-950/60 p-4">
                <div className="text-xs uppercase tracking-widest text-cyan-200">t+{snapshot.t}s</div>
                <h3 className="mt-2 font-semibold capitalize text-white">{snapshot.stage.replace("_", " ")}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">{snapshot.agents.filter((agent) => agent.alive).length} living entities · {snapshot.edges.length} read-only edges · hierarchy {pct(snapshot.kpis.hierarchyIndex)} · distribution {pct(snapshot.kpis.distributionIndex)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-3">
          {run.report.sections.map((section) => (
            <article key={section.heading} className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
              <h2 className="text-lg font-semibold text-amber-100">{section.heading}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-300">{section.body}</p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
