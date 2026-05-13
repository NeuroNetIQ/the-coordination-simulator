'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createInitialState, defaultSettings, normalizeSettings, tickSimulation } from '../../../lib/coordination-sim/engine';
import { scenarioPresets } from '../../../lib/coordination-sim/scenarios';
import type { Agent, CoordinationMode, SimulationSettings, SimulationState } from '../../../lib/coordination-sim/types';

const focusClass = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-black';

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(query.matches);
    const update = () => setReduced(query.matches);
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  return reduced;
}

function draw(canvas: HTMLCanvasElement, state: SimulationState, selectedId?: string, lowMotion = false): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  const sx = rect.width / 1000;
  const sy = rect.height / 620;
  const p = (v: { x: number; y: number }) => ({ x: v.x * sx, y: v.y * sy });
  const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
  gradient.addColorStop(0, '#05070d');
  gradient.addColorStop(1, '#101827');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, rect.width, rect.height);

  for (const zone of state.dangerZones) {
    const z = p(zone.position);
    ctx.beginPath();
    ctx.arc(z.x, z.y, zone.radius * sx, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(239,68,68,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(248,113,113,0.45)';
    ctx.stroke();
  }
  for (const resource of state.resources) {
    if (resource.amount <= 0.04) continue;
    const r = p(resource.position);
    ctx.beginPath();
    ctx.arc(r.x, r.y, 3 + resource.amount * 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(250,204,21,0.85)';
    ctx.fill();
  }
  const agentById = new Map(state.agents.map((agent) => [agent.id, agent]));
  for (const edge of state.edges) {
    const a = agentById.get(edge.from);
    const b = agentById.get(edge.to);
    if (!a || !b || !a.alive || !b.alive) continue;
    const pa = p(a.position), pb = p(b.position);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.strokeStyle = edge.disrupted ? 'rgba(248,113,113,0.45)' : `rgba(56,189,248,${0.16 + edge.strength * 0.55})`;
    ctx.lineWidth = edge.disrupted ? 1 : 0.8 + edge.strength * 2.2;
    ctx.setLineDash(edge.disrupted ? [5, 8] : []);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  if (state.hierarchy.active && state.hierarchy.leaderId) {
    const leader = agentById.get(state.hierarchy.leaderId);
    if (leader) {
      const l = p(leader.position);
      ctx.strokeStyle = 'rgba(251,191,36,0.72)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y - 44);
      ctx.lineTo(l.x - 34, l.y + 34);
      ctx.lineTo(l.x + 34, l.y + 34);
      ctx.closePath();
      ctx.stroke();
    }
  }
  for (const agent of state.agents) {
    const a = p(agent.position);
    ctx.beginPath();
    const radius = agent.role === 'coordinator' ? 8 : agent.role === 'institutional_node' ? 7 : 5;
    ctx.arc(a.x, a.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = !agent.alive ? 'rgba(148,163,184,0.35)' : agent.id === selectedId ? '#fbbf24' : '#f8fafc';
    ctx.shadowColor = agent.alive ? (agent.role === 'coordinator' ? '#fbbf24' : '#67e8f9') : 'transparent';
    ctx.shadowBlur = lowMotion ? 0 : 10;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = agent.role === 'coordinator' ? '#fbbf24' : '#cbd5e1';
    ctx.font = '11px ui-sans-serif, system-ui';
    if (lowMotion || agent.id === selectedId || agent.role === 'coordinator') ctx.fillText(`${agent.id} ${agent.role.replace('_', ' ')}`, a.x + 8, a.y - 8);
  }
  ctx.fillStyle = 'rgba(15,23,42,0.72)';
  ctx.fillRect(16, 16, Math.min(520, rect.width - 32), 74);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 15px ui-sans-serif, system-ui';
  ctx.fillText(state.stage.replace('_', ' → '), 30, 42);
  ctx.font = '12px ui-sans-serif, system-ui';
  ctx.fillStyle = '#bae6fd';
  ctx.fillText(state.annotations[0] ?? 'The graph is the lesson.', 30, 66, Math.min(480, rect.width - 60));
}

function Slider({ label, value, min = 0, max = 1, step = 0.01, helper, onChange }: { label: string; value: number; min?: number; max?: number; step?: number; helper: string; onChange: (value: number) => void }) {
  return <label className="block rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-100">
    <span className="flex items-center justify-between gap-3"><span className="font-medium">{label}</span><span className="text-amber-200">{typeof value === 'number' ? value.toFixed(step >= 1 ? 0 : 2) : value}</span></span>
    <input aria-label={label} className={`mt-2 w-full accent-amber-300 ${focusClass}`} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    <span className="mt-1 block text-xs text-slate-400">{helper}</span>
  </label>;
}

function Metric({ label, value, helper }: { label: string; value: string; helper: string }) {
  return <div className="rounded-xl border border-cyan-300/15 bg-cyan-950/20 p-3">
    <dt className="text-xs uppercase tracking-wide text-cyan-200">{label}</dt>
    <dd className="mt-1 text-xl font-semibold text-white">{value}</dd>
    <p className="mt-1 text-xs text-slate-400">{helper}</p>
  </div>;
}

export default function FirstCoordinationSimulatorPage() {
  const prefersReduced = usePrefersReducedMotion();
  const [lowMotion, setLowMotion] = useState(false);
  const effectiveLowMotion = prefersReduced || lowMotion;
  const [seed, setSeed] = useState('first-coordination');
  const [mode, setMode] = useState<CoordinationMode>('hierarchical');
  const [settings, setSettings] = useState<SimulationSettings>(defaultSettings);
  const [state, setState] = useState<SimulationState>(() => createInitialState(seed, settings, mode));
  const [paused, setPaused] = useState(true);
  const [selected, setSelected] = useState<Agent | undefined>();
  const [message, setMessage] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const reset = useCallback((nextSeed = seed, nextSettings = settings, nextMode = mode) => {
    const initial = createInitialState(nextSeed, nextSettings, nextMode);
    setState(initial);
    setSelected(undefined);
  }, [mode, seed, settings]);

  useEffect(() => {
    if (canvasRef.current) draw(canvasRef.current, state, selected?.id, effectiveLowMotion);
  }, [state, selected, effectiveLowMotion]);

  useEffect(() => {
    if (paused || effectiveLowMotion) return;
    let frame = 0;
    let last = 0;
    const loop = (time: number) => {
      if (time - last > 1000 / 45) {
        setState((current) => tickSimulation(current));
        last = time;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [paused, effectiveLowMotion]);

  const setSetting = (key: keyof SimulationSettings, value: number) => {
    const next = normalizeSettings({ ...settings, [key]: value });
    setSettings(next);
    setState((current) => ({ ...current, settings: next }));
  };

  const applyPreset = (id: string) => {
    const preset = scenarioPresets.find((item) => item.id === id);
    if (!preset) return;
    setSeed(preset.seed);
    setMode(preset.mode);
    setSettings(preset.settings);
    reset(preset.seed, preset.settings, preset.mode);
    setMessage(preset.description);
  };

  const selectedSummary = selected ? `Selected ${selected.id}, role ${selected.role}, hunger ${Math.round(selected.hunger * 100)} percent, energy ${Math.round(selected.energy * 100)} percent, ${selected.connections.length} connections, centrality ${Math.round(selected.centrality * 100)} percent.` : 'No agent selected.';
  const screenReaderSummary = useMemo(() => `Stage ${state.stage.replace('_', ' ')}. ${state.metrics.livingNodes} living nodes, ${state.metrics.edgeCount} communication edges. Hierarchy index ${Math.round(state.metrics.hierarchyIndex)}. Distribution index ${Math.round(state.metrics.distributionIndex)}. Mode ${mode}. ${selectedSummary}`, [state, mode, selectedSummary]);

  const step = () => setState((current) => tickSimulation(current));
  const copySummary = async () => {
    const summary = `The First Coordination Simulator: ${screenReaderSummary}`;
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(summary);
      setMessage('Summary copied.');
    } catch {
      setMessage('Copy is unavailable in this browser. The simulation continues.');
    }
  };
  const downloadJson = () => {
    try {
      const blob = new Blob([JSON.stringify({ seed, mode, settings, metrics: state.metrics, stage: state.stage }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'first-coordination-result.json';
      a.click();
      URL.revokeObjectURL(url);
      setMessage('Result JSON downloaded.');
    } catch {
      setMessage('Download is unavailable in this browser. The simulation continues.');
    }
  };
  const shareUrl = async () => {
    try {
      const encoded = encodeURIComponent(JSON.stringify({ seed, mode, settings }));
      const url = `${window.location.origin}/simulator/first-coordination?run=${encoded}`;
      if (navigator.clipboard) await navigator.clipboard.writeText(url);
      setMessage(navigator.clipboard ? 'Share URL copied.' : url);
    } catch {
      setMessage('Share URL could not be created. The simulation continues.');
    }
  };

  return <main className="min-h-screen bg-black text-slate-100">
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-amber-200/20 bg-[radial-gradient(circle_at_top_left,rgba(251,191,36,0.18),transparent_32%),linear-gradient(135deg,#020617,#0f172a_58%,#020617)] p-6 shadow-2xl shadow-cyan-950/30">
        <p className="text-sm uppercase tracking-[0.35em] text-amber-200">The First Coordination Simulator</p>
        <h1 className="mt-3 max-w-4xl text-4xl font-semibold tracking-tight text-white sm:text-6xl">Nodes become edges. Edges become civilisation. The mesh begins the inversion.</h1>
        <p className="mt-4 max-w-3xl text-lg text-slate-300">A deterministic browser-only demonstration of isolated survival becoming cooperation, leadership, institutions, distributed cognition, and reduced dependency on concentrated intelligence.</p>
        <div className="mt-6 flex flex-wrap gap-3" role="group" aria-label="Core simulator actions">
          <button className={`rounded-full bg-amber-300 px-5 py-2 font-semibold text-black ${focusClass}`} onClick={() => setPaused(false)}>Start Simulation</button>
          <button className={`rounded-full border border-white/20 px-5 py-2 ${focusClass}`} onClick={() => setPaused((v) => !v)}>{paused ? 'Play' : 'Pause'}</button>
          <button className={`rounded-full border border-white/20 px-5 py-2 ${focusClass}`} onClick={step}>Step</button>
          <button className={`rounded-full border border-white/20 px-5 py-2 ${focusClass}`} onClick={() => reset()}>Reset</button>
          <button className={`rounded-full border border-cyan-300/40 px-5 py-2 text-cyan-100 ${focusClass}`} onClick={() => applyPreset(scenarioPresets[Math.floor(Math.random() * scenarioPresets.length)].id)}>Random Scenario</button>
          <button className={`rounded-full border border-amber-200/40 px-5 py-2 text-amber-100 ${focusClass}`} onClick={() => setMessage(state.annotations.join(' '))}>Explain What Happened</button>
        </div>
        <p className="mt-3 text-sm text-slate-400">Population changes apply on Reset or preset selection; behavioral and environmental sliders apply immediately. Reduced-motion mode preserves the lesson through steps, labels, and static graph states.</p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="rounded-3xl border border-white/10 bg-slate-950 p-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-2">
            <div role="group" aria-label="Comparison mode" className="flex flex-wrap gap-2">
              {(['centralized', 'hierarchical', 'distributed'] as CoordinationMode[]).map((item) => <button key={item} aria-pressed={mode === item} onClick={() => { setMode(item); setState((current) => ({ ...current, mode: item })); }} className={`rounded-full px-4 py-2 text-sm ${focusClass} ${mode === item ? 'bg-cyan-300 text-slate-950' : 'border border-white/15 text-slate-200'}`}>{item}</button>)}
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-200"><input className={focusClass} type="checkbox" checked={effectiveLowMotion} disabled={prefersReduced} onChange={(e) => setLowMotion(e.target.checked)} /> Low-motion mode {prefersReduced ? '(system)' : ''}</label>
          </div>
          <canvas ref={canvasRef} tabIndex={0} aria-label="Canvas graph showing agents, communication edges, danger zones, resources, hierarchy, and distributed mesh" className={`h-[58vh] min-h-[420px] w-full rounded-2xl border border-cyan-300/10 ${focusClass}`} onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width) * 1000;
            const y = ((event.clientY - rect.top) / rect.height) * 620;
            const nearest = state.agents.reduce<{ agent?: Agent; d: number }>((best, agent) => {
              const d = Math.hypot(agent.position.x - x, agent.position.y - y);
              return d < best.d ? { agent, d } : best;
            }, { d: 999 });
            if (nearest.agent && nearest.d < 35) setSelected(nearest.agent);
          }} />
          <p className="sr-only" aria-live="polite">{screenReaderSummary}</p>
        </div>

        <aside className="space-y-4">
          <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-4" aria-labelledby="presets-heading">
            <h2 id="presets-heading" className="text-lg font-semibold text-white">Scenario Presets</h2>
            <div className="mt-3 grid gap-2">
              {scenarioPresets.map((preset) => <button key={preset.id} className={`rounded-xl border border-white/10 p-3 text-left text-sm hover:border-amber-200/50 ${focusClass}`} onClick={() => applyPreset(preset.id)}><span className="block font-semibold text-amber-100">{preset.label}</span><span className="text-slate-400">{preset.description}</span></button>)}
            </div>
          </section>
          <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-4" aria-labelledby="selected-heading">
            <h2 id="selected-heading" className="text-lg font-semibold text-white">Inspector</h2>
            <p className="mt-2 text-sm text-slate-300">{selectedSummary}</p>
          </section>
        </aside>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
        <section className="space-y-3 rounded-3xl border border-white/10 bg-white/[0.04] p-4" aria-labelledby="controls-heading">
          <h2 id="controls-heading" className="text-xl font-semibold">Controls</h2>
          <input aria-label="Seeded Run" className={`w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm ${focusClass}`} value={seed} onChange={(e) => setSeed(e.target.value.slice(0, 80))} />
          <button className={`w-full rounded-xl bg-white/10 px-4 py-2 ${focusClass}`} onClick={() => reset(seed, settings, mode)}>Seeded Run</button>
          <Slider label="Population" value={settings.population} min={3} max={50} step={1} helper="Applies on reset so graph changes stay predictable." onChange={(v) => setSetting('population', v)} />
          <Slider label="Resource abundance" value={settings.resourceAbundance} helper="More food reduces scarcity pressure." onChange={(v) => setSetting('resourceAbundance', v)} />
          <Slider label="Danger level" value={settings.dangerLevel} helper="Red zones increase energy loss and fragmentation." onChange={(v) => setSetting('dangerLevel', v)} />
          <Slider label="Communication range" value={settings.communicationRange} helper="Higher range creates more potential edges." onChange={(v) => setSetting('communicationRange', v)} />
          <Slider label="Trust" value={settings.trust} helper="Trust controls whether contact becomes an edge." onChange={(v) => setSetting('trust', v)} />
          <Slider label="Memory depth" value={settings.memoryDepth} min={1} max={30} step={1} helper="How many discoveries a node can retain and exchange." onChange={(v) => setSetting('memoryDepth', v)} />
          <Slider label="Leadership bias" value={settings.leadershipBias} helper="Higher values concentrate routing around coordinators." onChange={(v) => setSetting('leadershipBias', v)} />
          <Slider label="Cooperation bias" value={settings.cooperationBias} helper="Higher values turn edges into cohesive groups." onChange={(v) => setSetting('cooperationBias', v)} />
          <Slider label="Decentralisation pressure" value={settings.decentralisationPressure} helper="Pushes authority from pyramid toward mesh." onChange={(v) => setSetting('decentralisationPressure', v)} />
          <Slider label="AI/tool access" value={settings.aiToolAccess} helper="Represents distributed sensing, memory, and feedback tools." onChange={(v) => setSetting('aiToolAccess', v)} />
          <Slider label="Failure pressure" value={settings.failurePressure} helper="Applies node loss, disruption, and resilience tests differently by mode." onChange={(v) => setSetting('failurePressure', v)} />
        </section>

        <section className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Live metrics">
            <Metric label="Survival rate" value={`${Math.round(state.metrics.survivalRate)}%`} helper="Living agents divided by all agents." />
            <Metric label="Edges" value={`${state.metrics.edgeCount}`} helper="Active communication relationships." />
            <Metric label="Edge density" value={state.metrics.edgeDensity.toFixed(2)} helper="2E / N(N-1), safe at low node counts." />
            <Metric label="Average trust" value={`${Math.round(state.metrics.averageTrust)}%`} helper="Plain-language confidence in exchanging memory." />
            <Metric label="Hierarchy Index" value={`${Math.round(state.metrics.hierarchyIndex)}%`} helper="Pyramid dominance from concentrated centrality." />
            <Metric label="Distribution Index" value={`${Math.round(state.metrics.distributionIndex)}%`} helper="Mesh strength from density, trust, and low dominance." />
            <Metric label="Resilience" value={`${Math.round(state.metrics.resilience * 100)}%`} helper="Ability to survive disruption and node loss." />
            <Metric label="Inversion progress" value={`${Math.round(state.metrics.inversionProgress * 100)}%`} helper="Redundant paths plus lower hierarchy dependency." />
            <Metric label="Collective intelligence" value={`${Math.round(state.metrics.collectiveIntelligence)}%`} helper="Composite of survival, shared memory, energy, and connectivity." />
            <Metric label="Institutions" value={`${state.metrics.institutionCount}`} helper="Durable coordination structures after hierarchy/civilisation prerequisites." />
            <Metric label="Stability" value={`${Math.round(state.metrics.civilisationStability)}%`} helper="Civilisation stability under hunger, danger, and fragmentation." />
            <Metric label="Disrupted paths" value={`${Math.round(state.metrics.disruptedPaths * 100)}%`} helper="Failure pressure translated into broken routes." />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <article className="rounded-3xl border border-amber-200/20 bg-amber-950/10 p-5">
              <h2 className="text-2xl font-semibold text-amber-100">What You Are Watching</h2>
              <p className="mt-3 text-slate-300">Primitive agents begin as isolated nodes. Hunger and danger make information valuable. When communication and trust are sufficient, nodes form edges, edges move memories, repeated edges create coordination, and coordination can concentrate into leadership.</p>
              <ul className="mt-4 space-y-2 text-sm text-slate-300">
                <li><strong className="text-white">Centralized:</strong> speed through one hub, fragile when the hub fails.</li>
                <li><strong className="text-white">Hierarchical:</strong> stable levels and chains, but dependency accumulates.</li>
                <li><strong className="text-white">Distributed:</strong> slower singular command, stronger redundant sensing and resilience.</li>
              </ul>
            </article>
            <article className="rounded-3xl border border-cyan-200/20 bg-cyan-950/10 p-5">
              <h2 className="text-2xl font-semibold text-cyan-100">The Thesis</h2>
              <p className="mt-3 text-slate-300">Communication creates edges. Edges move information. Information improves survival. Hierarchy forms when one node controls information. Civilisation accumulates when hierarchy, institutions, infrastructure, and norms become durable. Distributed cognition emerges when intelligence spreads through tools, feedback loops, and redundant paths.</p>
              <p className="mt-3 text-slate-300">The key comparison is <strong className="text-amber-100">Hierarchy Index</strong> versus <strong className="text-cyan-100">Distribution Index</strong>: pyramid versus mesh.</p>
            </article>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5" aria-live="polite">
            <h2 className="text-xl font-semibold">Interpretation</h2>
            {state.annotations.map((line) => <p key={line} className="mt-2 text-slate-300">{line}</p>)}
            <div className="mt-4 flex flex-wrap gap-3">
              <button className={`rounded-full border border-white/20 px-4 py-2 ${focusClass}`} onClick={copySummary}>Copy result summary</button>
              <button className={`rounded-full border border-white/20 px-4 py-2 ${focusClass}`} onClick={downloadJson}>Download JSON</button>
              <button className={`rounded-full border border-white/20 px-4 py-2 ${focusClass}`} onClick={shareUrl}>Share URL</button>
            </div>
            {message && <p className="mt-3 rounded-xl border border-amber-200/20 bg-amber-950/20 p-3 text-sm text-amber-100">{message}</p>}
          </div>
        </section>
      </div>
    </section>
  </main>;
}
