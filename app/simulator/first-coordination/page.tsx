"use client";

import { useMemo, useState } from "react";
import { ControlPanel, DEFAULT_CONTROL_SETTINGS, type ControlSettings, clampControlSettings } from "../../../components/first-coordination/ControlPanel";
import { SimulatorErrorBoundary } from "../../../components/first-coordination/SimulatorErrorBoundary";
import { StaticEducationalFallback } from "../../../components/first-coordination/StaticEducationalFallback";

function MiniSimulation({ settings, running }: { settings: ControlSettings; running: boolean }) {
  const nodes = useMemo(() => Array.from({ length: settings.nodeCount }, (_, i) => ({ id: i, x: 8 + ((i * 23) % 84), y: 12 + ((i * 37) % 72) })), [settings.nodeCount]);
  const possibleEdges = settings.nodeCount * (settings.nodeCount - 1) / 2;
  const edgeCount = Math.round(possibleEdges * (settings.connectivity / 100) * (settings.trust / 100));
  const hierarchy = Math.max(0, Math.min(100, settings.centralisation * 0.9 + settings.failurePressure * 0.12 - settings.connectivity * 0.1));
  const distribution = Math.max(0, Math.min(100, settings.connectivity * 0.42 + settings.trust * 0.28 + settings.communicationSpeed * 0.18 - hierarchy * 0.22));

  return (
    <div className="rounded-3xl border border-cyan-300/20 bg-[radial-gradient(circle_at_center,rgba(34,211,238,0.13),rgba(2,6,23,0.95)_58%)] p-4">
      <div className="relative h-[420px] overflow-hidden rounded-2xl border border-white/10 bg-slate-950" aria-label="Deterministic coordination graph preview" role="img">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {nodes.flatMap((a, i) => nodes.slice(i + 1).map((b) => ({ a, b }))).slice(0, edgeCount).map(({ a, b }, idx) => (
            <line key={`${a.id}-${b.id}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={idx % 5 === 0 ? "#fbbf24" : "#22d3ee"} strokeOpacity="0.33" strokeWidth="0.28" />
          ))}
          <circle cx="72" cy="28" r={Math.max(4, settings.failurePressure / 8)} fill="#ef4444" opacity="0.2" />
          {nodes.map((node, index) => (
            <g key={node.id}>
              <circle cx={node.x} cy={node.y} r={index === 0 && hierarchy > 45 ? 2.5 : 1.55} fill={index === 0 && hierarchy > 45 ? "#fbbf24" : "#f8fafc"} opacity={running ? 0.96 : 0.72} />
              <circle cx={node.x} cy={node.y} r={index === 0 && hierarchy > 45 ? 5 : 3.5} fill="none" stroke={index === 0 && hierarchy > 45 ? "#fbbf24" : "#67e8f9"} strokeOpacity="0.28" strokeWidth="0.25" />
            </g>
          ))}
        </svg>
        <div className="absolute left-4 top-4 rounded-2xl border border-white/10 bg-slate-950/80 p-3 text-xs text-slate-300 backdrop-blur">
          {running ? "Simulation running" : "Paused"} · deterministic public preview
        </div>
      </div>
      <div className="mt-4 grid gap-3 text-sm md:grid-cols-4">
        <Metric label="Edges" value={edgeCount} />
        <Metric label="Hierarchy Index" value={`${Math.round(hierarchy)}%`} />
        <Metric label="Distribution Index" value={`${Math.round(distribution)}%`} />
        <Metric label="Stability" value={`${Math.round((100 - settings.failurePressure) * 0.35 + distribution * 0.45 + settings.trust * 0.2)}%`} />
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3"><div className="text-xs uppercase tracking-widest text-slate-400">{label}</div><div className="mt-1 text-xl font-semibold text-white">{value}</div></div>;
}

export default function FirstCoordinationPage() {
  const [settings, setSettings] = useState<ControlSettings>(DEFAULT_CONTROL_SETTINGS);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);

  const reset = () => {
    setFailed(false);
    setRunning(false);
    setSettings(DEFAULT_CONTROL_SETTINGS);
  };

  if (failed) return <main className="min-h-screen bg-slate-950 p-6"><StaticEducationalFallback onReset={reset} /></main>;

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
        <SimulatorErrorBoundary onReset={reset}>
          <header className="mb-8 rounded-3xl border border-amber-300/20 bg-gradient-to-br from-slate-900 to-slate-950 p-6 shadow-2xl shadow-cyan-950/30 md:p-10">
            <p className="text-sm uppercase tracking-[0.4em] text-amber-300">The First Coordination Simulator</p>
            <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight md:text-6xl">From isolated survival to the great inversion.</h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-300">Watch primitive nodes form edges, edges become coordination, coordination harden into hierarchy, and distributed intelligence begin to reverse dependence on concentrated control.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={() => setRunning(true)} className="rounded-full bg-amber-300 px-5 py-3 font-semibold text-slate-950 hover:bg-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-100">Start Simulation</button>
              <button type="button" onClick={reset} className="rounded-full border border-white/20 px-5 py-3 font-semibold hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50">Reset</button>
              <button type="button" onClick={() => setSettings(clampControlSettings({ nodeCount: 22, connectivity: 86, trust: 84, centralisation: 22, communicationSpeed: 88, failurePressure: 52 }))} className="rounded-full border border-cyan-300/40 px-5 py-3 font-semibold text-cyan-50 hover:bg-cyan-300/10 focus:outline-none focus:ring-2 focus:ring-cyan-100">Random Scenario</button>
              <button type="button" onClick={() => setFailed(true)} className="rounded-full border border-amber-300/40 px-5 py-3 font-semibold text-amber-100 hover:bg-amber-300/10 focus:outline-none focus:ring-2 focus:ring-amber-100">Explain What Happened</button>
            </div>
          </header>

          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <section>
              <MiniSimulation settings={settings} running={running} />
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <article className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
                  <h2 className="text-xl font-semibold text-amber-200">What You Are Watching</h2>
                  <p className="mt-3 leading-7 text-slate-300">Communication creates edges. Edges move information about food, danger, and shelter. Information improves survival and turns isolated agents into a cooperating network.</p>
                </article>
                <article className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
                  <h2 className="text-xl font-semibold text-cyan-100">The Thesis</h2>
                  <p className="mt-3 leading-7 text-slate-300">Hierarchy forms when one node controls information. Distributed cognition emerges when intelligence spreads through the mesh, reducing dependency on a single centre.</p>
                </article>
              </div>
            </section>
            <ControlPanel
              settings={settings}
              running={running}
              onChange={(next) => setSettings(clampControlSettings(next))}
              onStartPause={() => setRunning((value) => !value)}
              onStep={() => setRunning(false)}
              onReset={reset}
              onReplay={reset}
            />
          </div>
        </SimulatorErrorBoundary>
      </div>
    </main>
  );
}
