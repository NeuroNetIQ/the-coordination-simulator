"use client";

import { useMemo, useState } from "react";
import {
  type ComparisonSettings,
  comparisonModes,
  createComparisonState,
  sanitizeComparisonSettings,
} from "../../../lib/coordination-sim/comparison";

function MetricBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] text-slate-300">
        <span>{label}</span>
        <span className="text-amber-200">{Math.round(value)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-900 ring-1 ring-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-amber-300 to-emerald-300 shadow-[0_0_16px_rgba(34,211,238,0.45)]"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

function ComparisonDiagram({ state }: { state: ReturnType<typeof createComparisonState> }) {
  const byId = new Map(state.nodes.map((node) => [node.id, node]));

  return (
    <svg className="h-64 w-full rounded-2xl bg-slate-950/80 ring-1 ring-white/10" viewBox="0 0 100 100" role="img" aria-label={`${state.label} coordination network under pressure`}>
      <defs>
        <filter id={`glow-${state.mode}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x="0" y="0" width="100" height="100" fill="url(#grid)" opacity="0.1" />
      {state.edges.map((edge, index) => {
        const from = byId.get(edge.from);
        const to = byId.get(edge.to);
        if (!from || !to) return null;
        return (
          <line
            key={`${edge.from}-${edge.to}-${index}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={edge.disrupted ? "#ef4444" : "#22d3ee"}
            strokeOpacity={edge.disrupted ? 0.32 : 0.7}
            strokeWidth={edge.disrupted ? 0.5 : 0.9 + edge.strength}
            strokeDasharray={edge.disrupted ? "2 2" : undefined}
          />
        );
      })}
      {state.nodes.map((node) => (
        <g key={node.id} filter={node.alive ? `url(#glow-${state.mode})` : undefined}>
          <circle
            cx={node.x}
            cy={node.y}
            r={node.influence > 0.8 ? 4.2 : node.influence > 0.55 ? 3.2 : 2.5}
            fill={node.alive ? (node.influence > 0.8 ? "#fbbf24" : "#f8fafc") : "#7f1d1d"}
            stroke={node.alive ? "#fde68a" : "#ef4444"}
            strokeWidth="0.7"
            opacity={node.alive ? 1 : 0.48}
          />
          {node.influence > 0.65 ? <text x={node.x} y={node.y - 6} textAnchor="middle" className="fill-amber-100 text-[3px] uppercase tracking-widest">{node.label}</text> : null}
        </g>
      ))}
    </svg>
  );
}

function Slider({ label, helper, value, onChange }: { label: string; helper: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm font-medium text-slate-100">{label}</span>
        <span className="rounded-full bg-amber-300/10 px-2 py-1 text-xs text-amber-100">{value}%</span>
      </div>
      <input
        className="mt-3 w-full accent-cyan-300"
        type="range"
        min="0"
        max="100"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span className="mt-2 block text-xs leading-5 text-slate-400">{helper}</span>
    </label>
  );
}

export default function FirstCoordinationSimulatorPage() {
  const [settings, setSettings] = useState<ComparisonSettings>(() =>
    sanitizeComparisonSettings({ mode: "distributed", seed: "great-inversion", failurePressure: 40, communicationDelay: 20, edgeDisruption: 20, nodeLoss: 8 }),
  );

  const selectedState = useMemo(() => createComparisonState(settings), [settings]);
  const sideBySide = useMemo(
    () => comparisonModes.map((mode) => createComparisonState({ ...settings, mode })),
    [settings],
  );

  const update = (patch: Partial<ComparisonSettings>) => setSettings((current) => sanitizeComparisonSettings({ ...current, ...patch }));

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,#172554_0%,#020617_38%,#000_100%)] px-4 py-8 text-white sm:px-6 lg:px-10">
      <section className="mx-auto max-w-7xl space-y-8">
        <header className="rounded-3xl border border-amber-200/20 bg-black/40 p-6 shadow-2xl shadow-cyan-950/30 backdrop-blur md:p-10">
          <p className="text-sm uppercase tracking-[0.4em] text-amber-200">The First Coordination Simulator</p>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white md:text-6xl">Central point, pyramid, or mesh?</h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-300">
            Compare three ways a civilisation can coordinate under stress. Apply failure pressure, node loss, communication delay, and edge disruption to see why control can be fast, hierarchy can scale, and distributed intelligence can survive shocks.
          </p>
          <div className="mt-6 flex flex-wrap gap-3" aria-label="Coordination mode selection">
            {comparisonModes.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => update({ mode })}
                className={`rounded-full px-5 py-3 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-cyan-200 ${settings.mode === mode ? "bg-amber-200 text-slate-950" : "bg-white/10 text-slate-100 hover:bg-white/15"}`}
              >
                {mode.replace("centralized", "Centralized").replace("hierarchical", "Hierarchical").replace("distributed", "Distributed")}
              </button>
            ))}
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-3xl border border-white/10 bg-black/45 p-5 shadow-xl shadow-black/40">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold text-amber-100">{selectedState.label} mode</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{selectedState.description}</p>
              </div>
              <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-sm text-cyan-100">
                {selectedState.metrics.survivingNodes} nodes alive · {selectedState.metrics.activeEdges} active edges
              </div>
            </div>
            <ComparisonDiagram state={selectedState} />
            <p className="mt-4 rounded-2xl border border-amber-200/20 bg-amber-200/10 p-4 text-sm leading-6 text-amber-50">{selectedState.tradeoff}</p>
          </div>

          <aside className="space-y-4 rounded-3xl border border-white/10 bg-black/45 p-5">
            <h2 className="text-xl font-semibold text-white">Failure pressure controls</h2>
            <p className="text-sm leading-6 text-slate-400">Mode switching is local and non-destructive: the same pressure settings are re-applied to each structure, so the comparison remains fair and replayable.</p>
            <Slider label="Failure pressure" helper="General environmental stress: scarcity, danger, overload, and uncertainty." value={settings.failurePressure} onChange={(failurePressure) => update({ failurePressure })} />
            <Slider label="Node loss" helper="Removes agents deterministically. Centralized systems lose their hub first; distributed systems lose peers more evenly." value={settings.nodeLoss} onChange={(nodeLoss) => update({ nodeLoss })} />
            <Slider label="Communication delay" helper="Slows decisions. Hierarchies feel delay as messages climb and descend layers." value={settings.communicationDelay} onChange={(communicationDelay) => update({ communicationDelay })} />
            <Slider label="Edge disruption" helper="Breaks relationships and information channels without changing the seed." value={settings.edgeDisruption} onChange={(edgeDisruption) => update({ edgeDisruption })} />
          </aside>
        </section>

        <section className="grid gap-5 md:grid-cols-3" aria-label="Side by side comparison">
          {sideBySide.map((state) => (
            <article key={state.mode} className="rounded-3xl border border-white/10 bg-slate-950/70 p-4">
              <h3 className="text-lg font-semibold text-amber-100">{state.label}</h3>
              <p className="mt-2 min-h-20 text-sm leading-6 text-slate-400">{state.description}</p>
              <ComparisonDiagram state={state} />
              <div className="mt-4 space-y-3">
                <MetricBar label="Speed" value={state.metrics.speed} />
                <MetricBar label="Resilience" value={state.metrics.resilience} />
                <MetricBar label="Control" value={state.metrics.control} />
                <MetricBar label="Adaptability" value={state.metrics.adaptability} />
                <MetricBar label="Stability" value={state.metrics.stability} />
              </div>
            </article>
          ))}
        </section>

        <section className="grid gap-5 rounded-3xl border border-cyan-300/15 bg-cyan-950/20 p-6 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold text-cyan-100">What You Are Watching</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">
              Communication creates edges. Edges move information. Information improves survival. A central node can make the group fast, but the same concentration becomes a dependency when pressure removes the node or disrupts its links.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-amber-100">The Thesis</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">
              Hierarchy forms when one node controls information. Civilisation scales that pattern into institutions. Distributed cognition begins the inversion: intelligence spreads through the mesh, reducing dependency on concentrated intelligence while increasing adaptability under failure.
            </p>
          </div>
        </section>
      </section>
    </main>
  );
}
