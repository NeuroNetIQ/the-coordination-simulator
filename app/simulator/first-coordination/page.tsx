'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createWorld, tickWorld } from '../../../lib/coordination-sim/engine';
import { GLOSSARY, STAGE_COPY, interpretationFor } from '../../../lib/coordination-sim/explanation';
import { computeMetrics } from '../../../lib/coordination-sim/metrics';
import { SCENARIO_PRESETS, getPreset } from '../../../lib/coordination-sim/scenarios';
import { Agent, DEFAULT_SETTINGS, MetricsSnapshot, SimSettings, SimWorld, clampSettings } from '../../../lib/coordination-sim/types';

type Toast = { id: number; text: string };

const CONTROL_META: { key: keyof SimSettings; label: string; help: string; min: number; max: number; step?: number }[] = [
  { key: 'population', label: 'Population', help: 'Applies on reset or seeded run so spawning remains deterministic.', min: 3, max: 50 },
  { key: 'resourceAbundance', label: 'Resources', help: 'More green-gold points reduce scarcity and hunger pressure.', min: 0, max: 100 },
  { key: 'dangerLevel', label: 'Danger', help: 'Red zones drain energy and create failure pressure.', min: 0, max: 100 },
  { key: 'communicationRange', label: 'Communication range', help: 'Wider range makes edges form across greater distance.', min: 35, max: 260 },
  { key: 'trust', label: 'Trust', help: 'Higher trust strengthens relationships and memory sharing.', min: 0, max: 100 },
  { key: 'memoryDepth', label: 'Memory depth', help: 'How many discoveries each agent can retain and exchange.', min: 1, max: 24 },
  { key: 'intelligenceVariance', label: 'Intelligence variance', help: 'How uneven individual discovery ability begins.', min: 0, max: 100 },
  { key: 'leadershipBias', label: 'Leadership bias', help: 'Raises the chance that one useful node becomes a coordinator.', min: 0, max: 100 },
  { key: 'cooperationBias', label: 'Cooperation bias', help: 'Improves peer-to-peer sharing and relationship repair.', min: 0, max: 100 },
  { key: 'decentralisationPressure', label: 'Decentralisation', help: 'Pushes cognition away from a single centre and into the mesh.', min: 0, max: 100 },
  { key: 'aiToolAccess', label: 'AI / tool access', help: 'Represents external cognitive tools spreading discovery capability.', min: 0, max: 100 },
  { key: 'centralisation', label: 'Centralisation', help: 'Increases routing through a dominant node and hierarchy dependency.', min: 0, max: 100 },
  { key: 'communicationSpeed', label: 'Communication speed', help: 'Affects tick-level relationship formation and coordination speed.', min: 1, max: 100 },
  { key: 'failurePressure', label: 'Failure pressure', help: 'Disrupts paths and lowers resilience under stress.', min: 0, max: 100 },
];

const metricCards: { key: keyof MetricsSnapshot; label: string; note: string }[] = [
  { key: 'survivalRate', label: 'Survival', note: 'Living nodes / total nodes.' },
  { key: 'averageHunger', label: 'Average hunger', note: 'Lower is better for stability.' },
  { key: 'averageTrust', label: 'Average trust', note: 'Relationship confidence across living agents.' },
  { key: 'communicationEdges', label: 'Edges', note: 'Active communication relationships.' },
  { key: 'networkDensity', label: 'Network density', note: '2E / (N × (N - 1)).' },
  { key: 'hierarchyIndex', label: 'Hierarchy index', note: 'Pyramid pressure from centrality concentration.' },
  { key: 'distributionIndex', label: 'Distribution index', note: 'Mesh strength: density × trust × low dominance.' },
  { key: 'resilience', label: 'Resilience', note: 'Ability to keep paths after failures.' },
  { key: 'inversionProgress', label: 'Inversion progress', note: 'Shift from hub dependency to distributed cognition.' },
  { key: 'civilisationStability', label: 'Civilisation stability', note: 'Survival, institutions, trust, and intelligence.' },
];

function friendlyError(reset: () => void) {
  return <div className="rounded-3xl border border-red-400/40 bg-red-950/40 p-8 text-red-50"><h2 className="text-2xl font-semibold">The simulator paused safely.</h2><p className="mt-2 text-sm text-red-100/80">A rendering or simulation error was caught before the page could go blank.</p><button onClick={reset} className="mt-5 rounded-full bg-amber-300 px-5 py-2 font-semibold text-slate-950">Reset simulation</button></div>;
}

function drawWorld(canvas: HTMLCanvasElement, world: SimWorld, selectedId: number | null, overlays: Record<string, boolean>) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetWidth = Math.max(320, Math.floor(rect.width * dpr));
  const targetHeight = Math.max(240, Math.floor(rect.height * dpr));
  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sx = rect.width / world.width;
  const sy = rect.height / world.height;
  const x = (v: number) => v * sx;
  const y = (v: number) => v * sy;
  ctx.clearRect(0, 0, rect.width, rect.height);
  const grd = ctx.createRadialGradient(rect.width / 2, rect.height / 2, 20, rect.width / 2, rect.height / 2, rect.width * 0.8);
  grd.addColorStop(0, '#10213a');
  grd.addColorStop(1, '#02040a');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, rect.width, rect.height);

  if (overlays.danger) {
    world.danger.forEach((zone) => {
      ctx.beginPath();
      ctx.arc(x(zone.position.x), y(zone.position.y), zone.radius * sx, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239,68,68,0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(248,113,113,0.45)';
      ctx.stroke();
    });
  }
  world.food.forEach((food) => {
    if (food.amount <= 0) return;
    ctx.beginPath();
    ctx.arc(x(food.position.x), y(food.position.y), Math.max(2, Math.min(7, food.amount / 15)), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(250,204,21,0.85)';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#22c55e';
    ctx.fill();
    ctx.shadowBlur = 0;
  });

  if (overlays.edges) {
    const alive = new Set(world.agents.filter((agent) => agent.alive).map((agent) => agent.id));
    const edgeLimit = world.edges.length > 420 ? 420 : world.edges.length;
    world.edges.slice(0, edgeLimit).forEach((edge) => {
      if (edge.disrupted || !alive.has(edge.a) || !alive.has(edge.b)) return;
      const a = world.agents[edge.a];
      const b = world.agents[edge.b];
      ctx.beginPath();
      ctx.moveTo(x(a.position.x), y(a.position.y));
      ctx.lineTo(x(b.position.x), y(b.position.y));
      ctx.lineWidth = 0.6 + edge.strength * 2;
      ctx.strokeStyle = overlays.hierarchy && (a.role === 'coordinator' || b.role === 'coordinator') ? `rgba(245,158,11,${0.25 + edge.strength * 0.55})` : `rgba(34,211,238,${0.14 + edge.strength * 0.5})`;
      ctx.stroke();
    });
  }

  world.agents.forEach((agent) => {
    const px = x(agent.position.x);
    const py = y(agent.position.y);
    ctx.beginPath();
    ctx.arc(px, py, selectedId === agent.id ? 8 : 5.5, 0, Math.PI * 2);
    if (!agent.alive) ctx.fillStyle = 'rgba(148,163,184,0.38)';
    else if (agent.role === 'coordinator') ctx.fillStyle = '#fbbf24';
    else if (agent.role === 'institutional_node') ctx.fillStyle = '#34d399';
    else ctx.fillStyle = '#f8fafc';
    ctx.shadowBlur = agent.alive ? 14 : 0;
    ctx.shadowColor = agent.role === 'coordinator' ? '#f59e0b' : '#67e8f9';
    ctx.fill();
    ctx.shadowBlur = 0;
    if (overlays.roles && agent.alive) {
      ctx.fillStyle = 'rgba(226,232,240,0.85)';
      ctx.font = '11px ui-sans-serif, system-ui';
      ctx.fillText(agent.role.replace('_', ' '), px + 8, py - 8);
    }
    if (overlays.memory && agent.alive) {
      ctx.strokeStyle = 'rgba(125,211,252,0.18)';
      ctx.beginPath();
      ctx.arc(px, py, 16 + agent.knownFood.length + agent.knownDanger.length, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}

export default function FirstCoordinationSimulatorPage() {
  const [seed, setSeed] = useState('great-inversion');
  const [settings, setSettings] = useState<SimSettings>(() => getPreset('great-inversion').settings);
  const [world, setWorld] = useState<SimWorld>(() => createWorld('great-inversion', getPreset('great-inversion').settings));
  const [metrics, setMetrics] = useState<MetricsSnapshot>(() => computeMetrics(createWorld('great-inversion', getPreset('great-inversion').settings)));
  const [running, setRunning] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [error, setError] = useState(false);
  const [overlays, setOverlays] = useState({ edges: true, memory: false, danger: true, roles: true, hierarchy: true, distribution: true });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef(world);
  const settingsRef = useRef(settings);
  const rafRef = useRef<number | null>(null);
  const lastMetricRef = useRef(0);

  useEffect(() => { worldRef.current = world; }, [world]);
  useEffect(() => { settingsRef.current = settings; }, [settings]);

  const notify = useCallback((text: string) => {
    const id = Date.now();
    setToasts((items) => [...items.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 3200);
  }, []);

  const reset = useCallback((nextSeed = seed, nextSettings = settings) => {
    try {
      const safe = clampSettings(nextSettings);
      const fresh = createWorld(String(nextSeed || 'first-coordination'), safe);
      worldRef.current = fresh;
      setSeed(String(nextSeed || 'first-coordination'));
      setSettings(safe);
      setWorld(fresh);
      setMetrics(computeMetrics(fresh));
      setSelectedId(null);
      setError(false);
    } catch {
      setError(true);
    }
  }, [seed, settings]);

  useEffect(() => {
    let previous = performance.now();
    const frame = (now: number) => {
      try {
        if (running) {
          const elapsed = now - previous;
          const maxTicks = Math.min(4, Math.floor(elapsed / 33));
          if (maxTicks > 0) {
            previous = now;
            let current = worldRef.current;
            let currentMetrics = metrics;
            for (let i = 0; i < maxTicks; i += 1) {
              const result = tickWorld(current, settingsRef.current);
              current = result.world;
              currentMetrics = result.metrics;
            }
            worldRef.current = current;
            if (now - lastMetricRef.current > 160) {
              setWorld(current);
              setMetrics(currentMetrics);
              lastMetricRef.current = now;
            }
          }
        } else {
          previous = now;
        }
        if (canvasRef.current) drawWorld(canvasRef.current, worldRef.current, selectedId, overlays);
      } catch {
        setError(true);
        setRunning(false);
      }
      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);
    return () => { if (rafRef.current !== null) cancelAnimationFrame(rafRef.current); };
  }, [running, selectedId, overlays, metrics]);

  const selected = useMemo<Agent | undefined>(() => world.agents.find((agent) => agent.id === selectedId), [world.agents, selectedId]);
  const stageCopy = STAGE_COPY[metrics.stage];
  const interpretation = interpretationFor(metrics);

  const setControl = (key: keyof SimSettings, value: number) => {
    const next = clampSettings({ ...settings, [key]: value });
    setSettings(next);
    if (key !== 'population' && key !== 'intelligenceVariance') {
      worldRef.current = { ...worldRef.current, settings: next };
      setWorld(worldRef.current);
      setMetrics(computeMetrics(worldRef.current));
    }
  };

  const step = () => {
    const result = tickWorld(worldRef.current, settingsRef.current);
    worldRef.current = result.world;
    setWorld(result.world);
    setMetrics(result.metrics);
  };

  const canvasClick = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * world.width;
    const py = ((event.clientY - rect.top) / rect.height) * world.height;
    const nearest = world.agents.reduce<{ id: number | null; d: number }>((best, agent) => {
      const d = Math.hypot(agent.position.x - px, agent.position.y - py);
      return d < best.d ? { id: agent.id, d } : best;
    }, { id: null, d: 28 });
    setSelectedId(nearest.id);
  };

  const resultSummary = () => JSON.stringify({ seed, settings, metrics, interpretation }, null, 2);
  const copySummary = async () => {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(resultSummary());
      notify('Result summary copied.');
    } catch { notify('Copy unavailable in this browser. The simulation continues.'); }
  };
  const downloadSummary = () => {
    try {
      const blob = new Blob([resultSummary()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `first-coordination-${seed}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify('JSON result downloaded.');
    } catch { notify('Download unavailable in this browser.'); }
  };
  const shareUrl = async () => {
    try {
      const encoded = encodeURIComponent(JSON.stringify({ seed, settings }));
      const url = `${window.location.origin}${window.location.pathname}?run=${encoded}`;
      if (navigator.clipboard) await navigator.clipboard.writeText(url);
      notify('Share URL copied.');
    } catch { notify('Share URL could not be copied.'); }
  };

  useEffect(() => {
    try {
      const run = new URLSearchParams(window.location.search).get('run');
      if (!run) return;
      const parsed = JSON.parse(decodeURIComponent(run));
      reset(String(parsed.seed || 'shared-run'), clampSettings(parsed.settings || DEFAULT_SETTINGS));
    } catch { notify('Invalid shared settings were ignored safely.'); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <main className="min-h-screen bg-[#030712] text-slate-100">
    <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-[2rem] border border-amber-300/20 bg-slate-950/80 p-6 shadow-2xl shadow-cyan-950/40 md:p-10">
        <p className="text-sm uppercase tracking-[0.42em] text-amber-200/80">The First Coordination Simulator</p>
        <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-tight text-white md:text-6xl">Nodes form edges. Edges form coordination. Coordination becomes civilisation.</h1>
        <p className="mt-5 max-w-3xl text-lg text-slate-300">A deterministic browser simulation of primitive agents moving from isolated survival to cooperation, leadership, institutions, distributed cognition, and reduced dependency on concentrated intelligence.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <button onClick={() => setRunning(true)} className="rounded-full bg-amber-300 px-5 py-2 font-semibold text-slate-950">Start Simulation</button>
          <button onClick={() => setRunning((v) => !v)} className="rounded-full border border-cyan-300/40 px-5 py-2 text-cyan-100">{running ? 'Pause' : 'Play'}</button>
          <button onClick={step} className="rounded-full border border-slate-500 px-5 py-2">Step</button>
          <button onClick={() => reset()} className="rounded-full border border-slate-500 px-5 py-2">Reset</button>
          <button onClick={() => { const p = SCENARIO_PRESETS[Math.floor(Math.random() * SCENARIO_PRESETS.length)]; reset(p.seed, p.settings); notify(p.label); }} className="rounded-full border border-amber-300/50 px-5 py-2 text-amber-100">Random Scenario</button>
          <button onClick={() => document.getElementById('explanation-panel')?.scrollIntoView({ behavior: 'smooth' })} className="rounded-full border border-cyan-300/40 px-5 py-2">Explain What Happened</button>
        </div>
      </section>

      {error ? friendlyError(() => reset()) : <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="overflow-hidden rounded-[2rem] border border-cyan-300/20 bg-black/60">
          <canvas ref={canvasRef} onPointerDown={canvasClick} aria-label="Canvas showing agents, food, danger, edges, hierarchy and distributed coordination" className="h-[58vh] min-h-[390px] w-full cursor-crosshair touch-none" />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3 text-sm text-slate-300">
            <span><strong className="text-amber-200">{stageCopy.label}</strong> — {stageCopy.annotation}</span>
            <span>Tick {metrics.tick}</span>
          </div>
        </div>
        <aside className="space-y-4 rounded-[2rem] border border-white/10 bg-slate-950/80 p-5">
          <h2 className="text-xl font-semibold text-white">Live metrics</h2>
          <div className="grid grid-cols-2 gap-3">
            {metricCards.map((card) => <div key={String(card.key)} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-xs text-slate-400">{card.label}</div>
              <div className="mt-1 text-2xl font-semibold text-white">{String(metrics[card.key])}</div>
              <div className="mt-1 text-[11px] leading-snug text-slate-500">{card.note}</div>
            </div>)}
          </div>
          {selected && <div className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm">
            <h3 className="font-semibold text-amber-100">Agent {selected.id}: {selected.role.replace('_', ' ')}</h3>
            <p className="mt-2 text-slate-300">Hunger {selected.hunger.toFixed(1)} · Energy {selected.energy.toFixed(1)} · Trust {selected.trust.toFixed(1)} · Intelligence {selected.intelligence.toFixed(1)}</p>
            <p className="mt-1 text-slate-400">Memory {selected.knownFood.length + selected.knownDanger.length} · Connections {selected.connections.length} · Known food {selected.knownFood.length} · Known danger {selected.knownDanger.length} · Centrality {(selected.centrality * 100).toFixed(0)}%</p>
          </div>}
        </aside>
      </section>}

      <section className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-5">
          <h2 className="text-xl font-semibold">Scenario presets</h2>
          <div className="mt-4 grid gap-2">
            {SCENARIO_PRESETS.map((scenario) => <button key={scenario.id} onClick={() => reset(scenario.seed, scenario.settings)} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-left hover:border-amber-300/50"><span className="font-medium text-amber-100">{scenario.label}</span><span className="mt-1 block text-xs text-slate-400">{scenario.summary}</span></button>)}
          </div>
          <label className="mt-5 block text-sm text-slate-300">Seeded Run<input value={seed} onChange={(e) => setSeed(e.target.value.slice(0, 80))} className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white" /></label>
          <button onClick={() => reset(seed, settings)} className="mt-3 w-full rounded-full bg-cyan-300 px-4 py-2 font-semibold text-slate-950">Run this seed</button>
        </aside>
        <section className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-5">
          <h2 className="text-xl font-semibold">Controls</h2>
          <p className="mt-1 text-sm text-slate-400">Most sliders update immediately. Population and starting variance are deterministic spawn settings and apply on Reset or Seeded Run.</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {CONTROL_META.map((control) => <label key={control.key} className="block rounded-2xl border border-white/10 bg-white/[0.025] p-3 text-sm"><span className="flex justify-between gap-3"><span className="font-medium text-slate-100">{control.label}</span><span className="text-amber-200">{settings[control.key]}</span></span><input aria-label={control.label} type="range" min={control.min} max={control.max} step={control.step ?? 1} value={settings[control.key]} onChange={(e) => setControl(control.key, Number(e.target.value))} className="mt-3 w-full accent-amber-300" /><span className="mt-1 block text-xs text-slate-500">{control.help}</span></label>)}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {Object.keys(overlays).map((key) => <button key={key} onClick={() => setOverlays((o) => ({ ...o, [key]: !o[key as keyof typeof o] }))} className={`rounded-full border px-3 py-1 text-sm ${overlays[key as keyof typeof overlays] ? 'border-cyan-300/60 text-cyan-100' : 'border-white/10 text-slate-500'}`}>{key}</button>)}
          </div>
        </section>
      </section>

      <section id="explanation-panel" className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-[2rem] border border-amber-300/20 bg-slate-950/80 p-6">
          <h2 className="text-2xl font-semibold text-amber-100">What You Are Watching</h2>
          <p className="mt-3 text-slate-300">Three or more glowing nodes begin with local hunger, energy, memory, trust, and intelligence. Food discoveries and danger memories become useful only when agents communicate. Communication creates edges; edges move information; information improves survival; repeated coordination creates roles and institutions.</p>
          <p className="mt-3 text-slate-300">Current interpretation: <span className="text-white">{interpretation}</span></p>
          <p className="mt-3 text-sm text-slate-400">Tradeoff: {stageCopy.tradeoff}</p>
        </div>
        <div className="rounded-[2rem] border border-cyan-300/20 bg-slate-950/80 p-6">
          <h2 className="text-2xl font-semibold text-cyan-100">The Thesis</h2>
          <p className="mt-3 text-slate-300">Communication creates edges. Edges move information. Information improves survival. Hierarchy forms when one node controls information. Civilisation stabilises roles and memory. Distributed cognition emerges when intelligence spreads through tools, trust, and peer-to-peer relationships.</p>
          <div className="mt-4 flex gap-3">
            <button onClick={copySummary} className="rounded-full border border-white/10 px-4 py-2 text-sm">Copy result summary</button>
            <button onClick={downloadSummary} className="rounded-full border border-white/10 px-4 py-2 text-sm">Download JSON</button>
            <button onClick={shareUrl} className="rounded-full border border-white/10 px-4 py-2 text-sm">Share URL</button>
          </div>
        </div>
      </section>

      <section className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-6">
        <h2 className="text-xl font-semibold">Plain-language glossary</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {GLOSSARY.map(([term, definition]) => <div key={term} className="rounded-2xl border border-white/10 bg-white/[0.025] p-4"><h3 className="font-semibold text-white">{term}</h3><p className="mt-1 text-sm text-slate-400">{definition}</p></div>)}
        </div>
      </section>
    </div>
    <div className="fixed bottom-4 right-4 z-50 space-y-2" aria-live="polite">{toasts.map((toast) => <div key={toast.id} className="rounded-xl border border-cyan-300/30 bg-slate-950 px-4 py-2 text-sm text-cyan-100 shadow-xl">{toast.text}</div>)}</div>
  </main>;
}
