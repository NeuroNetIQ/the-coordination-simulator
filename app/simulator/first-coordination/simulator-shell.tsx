'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type SimulatorConfig = {
  defaultSeed: string;
  aggregateStats?: {
    runs?: number;
    averageStability?: number;
    inversionRate?: number;
  };
};

type Agent = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hunger: number;
  energy: number;
  alive: boolean;
  memory: number;
  trust: number;
  intelligence: number;
  centrality: number;
  role: 'isolated' | 'forager' | 'follower' | 'coordinator' | 'elder' | 'scout' | 'builder' | 'institutional_node';
};

type Edge = { a: number; b: number; strength: number };

type Settings = {
  population: number;
  resources: number;
  danger: number;
  communication: number;
  trust: number;
  memory: number;
  intelligenceVariance: number;
  leadershipBias: number;
  cooperationBias: number;
  decentralisation: number;
  aiTools: number;
};

type World = {
  seed: string;
  tick: number;
  agents: Agent[];
  edges: Edge[];
  food: Array<{ x: number; y: number; value: number }>;
  dangers: Array<{ x: number; y: number; r: number }>;
};

type Metrics = {
  survival: number;
  avgHunger: number;
  avgTrust: number;
  edges: number;
  density: number;
  hierarchy: number;
  distribution: number;
  coordinatorCentrality: number;
  collectiveIntelligence: number;
  institutions: number;
  stability: number;
};

const DEFAULT_SETTINGS: Settings = {
  population: 3,
  resources: 55,
  danger: 30,
  communication: 42,
  trust: 55,
  memory: 45,
  intelligenceVariance: 35,
  leadershipBias: 34,
  cooperationBias: 55,
  decentralisation: 35,
  aiTools: 10,
};

const PRESETS: Record<string, Settings> = {
  'Three Isolated Nodes': { ...DEFAULT_SETTINGS, population: 3, resources: 42, danger: 25, communication: 18, trust: 28, memory: 24, cooperationBias: 22, decentralisation: 8, aiTools: 0 },
  'The First Leader': { ...DEFAULT_SETTINGS, population: 12, resources: 48, danger: 40, communication: 48, trust: 52, memory: 46, leadershipBias: 78, cooperationBias: 44, decentralisation: 18, aiTools: 8 },
  'The Pyramid Rises': { ...DEFAULT_SETTINGS, population: 24, resources: 46, danger: 44, communication: 58, trust: 62, memory: 56, leadershipBias: 90, cooperationBias: 38, decentralisation: 8, aiTools: 6 },
  'Trust Collapse': { ...DEFAULT_SETTINGS, population: 18, resources: 28, danger: 72, communication: 40, trust: 14, memory: 24, leadershipBias: 58, cooperationBias: 12, decentralisation: 12, aiTools: 0 },
  'Distributed Tribe': { ...DEFAULT_SETTINGS, population: 28, resources: 70, danger: 34, communication: 70, trust: 78, memory: 72, leadershipBias: 28, cooperationBias: 82, decentralisation: 74, aiTools: 38 },
  'The Great Inversion': { ...DEFAULT_SETTINGS, population: 36, resources: 72, danger: 52, communication: 88, trust: 82, memory: 84, leadershipBias: 18, cooperationBias: 88, decentralisation: 92, aiTools: 90 },
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
}

function hashSeed(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rng(seed: string) {
  let state = hashSeed(seed) || 1;
  return () => {
    state = Math.imul(1664525, state) + 1013904223;
    return ((state >>> 0) / 4294967296);
  };
}

function makeWorld(seed: string, settings: Settings): World {
  const random = rng(seed);
  const agents: Agent[] = Array.from({ length: clamp(settings.population, 3, 50) }, (_, id) => ({
    id,
    x: 80 + random() * 840,
    y: 70 + random() * 500,
    vx: (random() - 0.5) * 0.8,
    vy: (random() - 0.5) * 0.8,
    hunger: 18 + random() * 18,
    energy: 72 + random() * 24,
    alive: true,
    memory: Math.round(settings.memory * random()),
    trust: clamp((settings.trust + (random() - 0.5) * 20) / 100, 0, 1),
    intelligence: clamp((55 + (random() - 0.5) * settings.intelligenceVariance) / 100, 0.05, 1),
    centrality: 0,
    role: 'isolated',
  }));
  return {
    seed,
    tick: 0,
    agents,
    edges: [],
    food: Array.from({ length: Math.round(8 + settings.resources / 4) }, () => ({ x: 60 + random() * 880, y: 60 + random() * 520, value: 22 + random() * 30 })),
    dangers: Array.from({ length: Math.round(1 + settings.danger / 18) }, () => ({ x: 70 + random() * 860, y: 70 + random() * 500, r: 26 + random() * 34 })),
  };
}

function tickWorld(world: World, settings: Settings): World {
  const agents = world.agents.map((agent) => ({ ...agent }));
  const edges: Edge[] = [];
  for (const agent of agents) {
    if (!agent.alive) continue;
    const nearestFood = world.food.reduce((best, food) => {
      const d = Math.hypot(food.x - agent.x, food.y - agent.y);
      return d < best.d ? { food, d } : best;
    }, { food: world.food[0], d: Infinity });
    let ax = 0;
    let ay = 0;
    if (nearestFood.food) {
      ax += (nearestFood.food.x - agent.x) / Math.max(1, nearestFood.d) * (0.22 + agent.intelligence * 0.16);
      ay += (nearestFood.food.y - agent.y) / Math.max(1, nearestFood.d) * (0.22 + agent.intelligence * 0.16);
    }
    for (const danger of world.dangers) {
      const d = Math.hypot(danger.x - agent.x, danger.y - agent.y);
      if (d < danger.r + 55) {
        ax -= (danger.x - agent.x) / Math.max(1, d) * (0.55 + settings.aiTools / 180);
        ay -= (danger.y - agent.y) / Math.max(1, d) * (0.55 + settings.aiTools / 180);
        if (d < danger.r) agent.energy -= 0.65 + settings.danger / 90;
      }
    }
    agent.vx = clamp((agent.vx + ax) * 0.88, -2.4, 2.4);
    agent.vy = clamp((agent.vy + ay) * 0.88, -2.4, 2.4);
    agent.x = clamp(agent.x + agent.vx, 20, 980);
    agent.y = clamp(agent.y + agent.vy, 20, 620);
    agent.hunger = clamp(agent.hunger + 0.038 + settings.danger / 6200, 0, 100);
    agent.energy = clamp(agent.energy - 0.026 - agent.hunger / 8200, 0, 100);
    if (agent.hunger >= 100 || agent.energy <= 0) agent.alive = false;
  }

  const food = world.food.map((f) => ({ ...f }));
  for (const agent of agents) {
    if (!agent.alive) continue;
    for (const item of food) {
      if (item.value > 0 && Math.hypot(item.x - agent.x, item.y - agent.y) < 18) {
        const eaten = Math.min(item.value, 9);
        item.value -= eaten;
        agent.hunger = clamp(agent.hunger - eaten * 1.9, 0, 100);
        agent.energy = clamp(agent.energy + eaten * 0.8, 0, 100);
        agent.memory = clamp(agent.memory + 1, 0, settings.memory);
      }
    }
  }

  const living = agents.filter((a) => a.alive);
  for (let i = 0; i < living.length; i += 1) {
    for (let j = i + 1; j < living.length; j += 1) {
      const a = living[i];
      const b = living[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d <= settings.communication * 2.4) {
        const strength = clamp(((settings.communication * 2.4 - d) / Math.max(1, settings.communication * 2.4)) * ((a.trust + b.trust) / 2) * (0.6 + settings.cooperationBias / 140), 0, 1);
        if (strength > 0.08) {
          edges.push({ a: a.id, b: b.id, strength });
          const shared = Math.max(a.memory, b.memory) * (0.002 + settings.aiTools / 80000);
          a.memory = clamp(a.memory + shared, 0, settings.memory + settings.aiTools / 3);
          b.memory = clamp(b.memory + shared, 0, settings.memory + settings.aiTools / 3);
          a.trust = clamp(a.trust + 0.0008 + settings.cooperationBias / 180000, 0, 1);
          b.trust = clamp(b.trust + 0.0008 + settings.cooperationBias / 180000, 0, 1);
        }
      }
    }
  }

  const degree = new Map<number, number>();
  for (const edge of edges) {
    degree.set(edge.a, (degree.get(edge.a) || 0) + 1);
    degree.set(edge.b, (degree.get(edge.b) || 0) + 1);
  }
  const maxDegree = Math.max(1, ...Array.from(degree.values()));
  for (const agent of agents) {
    const d = degree.get(agent.id) || 0;
    agent.centrality = clamp((d / maxDegree) * (settings.leadershipBias / 100) * (1 - settings.decentralisation / 160), 0, 1);
    agent.role = !agent.alive ? 'isolated' : agent.centrality > 0.72 ? 'coordinator' : d > 7 && settings.aiTools > 60 ? 'institutional_node' : d > 4 ? 'builder' : d > 2 ? 'forager' : 'isolated';
  }

  return { ...world, tick: world.tick + 1, agents, edges, food: food.filter((f) => f.value > 1), dangers: world.dangers };
}

function getMetrics(world: World, settings: Settings): Metrics {
  const living = world.agents.filter((a) => a.alive);
  const n = living.length;
  const possible = n * (n - 1) / 2;
  const density = possible > 0 ? clamp(world.edges.length / possible, 0, 1) : 0;
  const avgTrust = n ? living.reduce((s, a) => s + a.trust, 0) / n : 0;
  const avgHunger = n ? living.reduce((s, a) => s + a.hunger, 0) / n : 100;
  const maxDegree = Math.max(0, ...living.map((a) => world.edges.filter((e) => e.a === a.id || e.b === a.id).length));
  // Educational metric formulas: deterministic, bounded 0-100, and intentionally approximate.
  const hierarchy = world.edges.length ? clamp((maxDegree / world.edges.length) * 100, 0, 100) : 0;
  const distribution = clamp(density * avgTrust * (1 - hierarchy / 100) * 100, 0, 100);
  const survival = clamp((n / Math.max(1, world.agents.length)) * 100, 0, 100);
  const energy = n ? living.reduce((s, a) => s + a.energy, 0) / n : 0;
  const sharedMemory = n ? living.reduce((s, a) => s + a.memory, 0) / n : 0;
  const institutions = living.filter((a) => a.role === 'institutional_node' || a.role === 'coordinator').length;
  const collectiveIntelligence = clamp(survival * 0.22 + distribution * 0.28 + density * 100 * 0.16 + avgTrust * 100 * 0.14 + sharedMemory * 0.12 + settings.aiTools * 0.08, 0, 100);
  const stability = clamp(survival * 0.24 + energy * 0.18 + (100 - avgHunger) * 0.15 + collectiveIntelligence * 0.22 + institutions * 2.2 - Math.max(0, hierarchy - 72) * 0.32 - settings.danger * 0.08, 0, 100);
  return { survival, avgHunger, avgTrust: avgTrust * 100, edges: world.edges.length, density: density * 100, hierarchy, distribution, coordinatorCentrality: clamp(maxDegree / Math.max(1, n - 1) * 100, 0, 100), collectiveIntelligence, institutions, stability };
}

async function loadPublicConfig(): Promise<SimulatorConfig> {
  try {
    const res = await fetch('/api/public/first-coordination/config', { cache: 'no-store' });
    if (!res.ok) throw new Error('config unavailable');
    const data = await res.json();
    return { defaultSeed: String(data.defaultSeed || 'first-coordination'), aggregateStats: data.aggregateStats };
  } catch {
    return { defaultSeed: 'first-coordination', aggregateStats: undefined };
  }
}

export function FirstCoordinationSimulatorShell() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<World | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [seed, setSeed] = useState('first-coordination');
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<Agent | null>(null);
  const [notice, setNotice] = useState('Ready. Press Start Simulation to begin the guided run.');
  const [stats, setStats] = useState<SimulatorConfig['aggregateStats']>();
  const [metrics, setMetrics] = useState<Metrics>(() => getMetrics(makeWorld('first-coordination', DEFAULT_SETTINGS), DEFAULT_SETTINGS));
  const [showEdges, setShowEdges] = useState(true);

  const reset = useCallback((nextSeed = seed, nextSettings = settings) => {
    const safeSeed = nextSeed.trim().slice(0, 80) || 'first-coordination';
    worldRef.current = makeWorld(safeSeed, nextSettings);
    setSeed(safeSeed);
    setMetrics(getMetrics(worldRef.current, nextSettings));
    setSelected(null);
    setNotice('Simulation reset with deterministic seed: ' + safeSeed);
  }, [seed, settings]);

  useEffect(() => {
    let mounted = true;
    loadPublicConfig().then((config) => {
      if (!mounted) return;
      setSeed(config.defaultSeed);
      setStats(config.aggregateStats);
      worldRef.current = makeWorld(config.defaultSeed, DEFAULT_SETTINGS);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!worldRef.current) worldRef.current = makeWorld(seed, settings);
    let frame = 0;
    let lastMetric = 0;
    const draw = (time: number) => {
      const canvas = canvasRef.current;
      const world = worldRef.current;
      if (canvas && world) {
        const parent = canvas.parentElement;
        const width = parent?.clientWidth || 900;
        const height = 560;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
          canvas.width = Math.floor(width * dpr);
          canvas.height = Math.floor(height * dpr);
          canvas.style.width = width + 'px';
          canvas.style.height = height + 'px';
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, width, height);
          ctx.fillStyle = '#05070d';
          ctx.fillRect(0, 0, width, height);
          const sx = width / 1000;
          const sy = height / 640;
          for (const d of world.dangers) {
            ctx.beginPath(); ctx.arc(d.x * sx, d.y * sy, d.r * sx, 0, Math.PI * 2); ctx.fillStyle = 'rgba(239,68,68,.18)'; ctx.fill(); ctx.strokeStyle = 'rgba(248,113,113,.45)'; ctx.stroke();
          }
          for (const f of world.food) {
            ctx.beginPath(); ctx.arc(f.x * sx, f.y * sy, 4 + f.value / 12, 0, Math.PI * 2); ctx.fillStyle = 'rgba(250,204,21,.8)'; ctx.fill();
          }
          if (showEdges) for (const e of world.edges) {
            const a = world.agents[e.a]; const b = world.agents[e.b]; if (!a || !b) continue;
            ctx.beginPath(); ctx.moveTo(a.x * sx, a.y * sy); ctx.lineTo(b.x * sx, b.y * sy); ctx.strokeStyle = 'rgba(34,211,238,' + (0.12 + e.strength * 0.58) + ')'; ctx.lineWidth = 1 + e.strength * 2; ctx.stroke();
          }
          for (const a of world.agents) {
            ctx.beginPath(); ctx.arc(a.x * sx, a.y * sy, a.alive ? 7 + a.centrality * 6 : 5, 0, Math.PI * 2);
            ctx.fillStyle = a.alive ? (a.role === 'coordinator' ? '#fbbf24' : a.role === 'institutional_node' ? '#34d399' : '#f8fafc') : 'rgba(148,163,184,.35)';
            ctx.shadowColor = a.alive ? '#67e8f9' : 'transparent'; ctx.shadowBlur = a.alive ? 14 : 0; ctx.fill(); ctx.shadowBlur = 0;
          }
        }
      }
      if (running && worldRef.current) {
        for (let i = 0; i < 2; i += 1) worldRef.current = tickWorld(worldRef.current, settings);
        if (time - lastMetric > 180) { setMetrics(getMetrics(worldRef.current, settings)); lastMetric = time; }
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [running, settings, seed, showEdges]);

  const metricCards = useMemo(() => [
    ['Survival Rate', metrics.survival, '%'], ['Average Hunger', metrics.avgHunger, '%'], ['Average Trust', metrics.avgTrust, '%'], ['Communication Edges', metrics.edges, ''], ['Network Density', metrics.density, '%'], ['Hierarchy Index', metrics.hierarchy, '%'], ['Distribution Index', metrics.distribution, '%'], ['Coordinator Centrality', metrics.coordinatorCentrality, '%'], ['Collective Intelligence', metrics.collectiveIntelligence, '%'], ['Institutions', metrics.institutions, ''], ['Civilisation Stability', metrics.stability, '%'],
  ], [metrics]);

  const updateSetting = (key: keyof Settings, value: number) => setSettings((current) => ({ ...current, [key]: clamp(value, key === 'population' ? 3 : 0, key === 'population' ? 50 : 100) }));

  const copySummary = async () => {
    const summary = `First Coordination result — seed ${seed}: hierarchy ${metrics.hierarchy.toFixed(0)}%, distribution ${metrics.distribution.toFixed(0)}%, stability ${metrics.stability.toFixed(0)}%.`;
    try { await navigator.clipboard.writeText(summary); setNotice('Result summary copied.'); } catch { setNotice('Copy unavailable in this browser. The simulation continues.'); }
  };

  const downloadJson = () => {
    try {
      const blob = new Blob([JSON.stringify({ seed, settings, metrics }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'first-coordination-result.json'; a.click(); URL.revokeObjectURL(url);
      setNotice('JSON result downloaded.');
    } catch { setNotice('Download unavailable in this browser. The simulation continues.'); }
  };

  return (
    <section id="simulator" aria-labelledby="simulator-heading" className="relative mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button className="rounded-full bg-amber-300 px-5 py-2 text-sm font-semibold text-black hover:bg-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-100" onClick={() => { setRunning(true); setNotice('The agents are moving. Watch edges become coordination.'); }}>Start Simulation</button>
        <button className="rounded-full border border-white/20 px-5 py-2 text-sm text-white hover:bg-white/10" onClick={() => setRunning((v) => !v)}>{running ? 'Pause' : 'Play'}</button>
        <button className="rounded-full border border-white/20 px-5 py-2 text-sm text-white hover:bg-white/10" onClick={() => { if (worldRef.current) { worldRef.current = tickWorld(worldRef.current, settings); setMetrics(getMetrics(worldRef.current, settings)); } }}>Step</button>
        <button className="rounded-full border border-white/20 px-5 py-2 text-sm text-white hover:bg-white/10" onClick={() => reset()}>Reset</button>
        <button className="rounded-full border border-cyan-300/40 px-5 py-2 text-sm text-cyan-100 hover:bg-cyan-300/10" onClick={() => reset('seed-' + Math.floor(Math.random() * 1_000_000), settings)}>Random Scenario</button>
        <button className="rounded-full border border-amber-300/40 px-5 py-2 text-sm text-amber-100 hover:bg-amber-300/10" onClick={() => setNotice('Communication creates edges; edges move information; information improves survival; central information creates hierarchy; shared intelligence creates the mesh.')}>Explain What Happened</button>
      </div>

      <p role="status" className="mb-5 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white/72">{notice}</p>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="overflow-hidden rounded-3xl border border-cyan-300/20 bg-black shadow-2xl shadow-cyan-950/30">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Canvas simulation of agents, food, danger zones, and communication edges."
            className="block w-full"
            onClick={(event) => {
              const world = worldRef.current; const canvas = canvasRef.current; if (!world || !canvas) return;
              const rect = canvas.getBoundingClientRect(); const x = (event.clientX - rect.left) / rect.width * 1000; const y = (event.clientY - rect.top) / rect.height * 640;
              const nearest = world.agents.reduce((best, a) => Math.hypot(a.x - x, a.y - y) < best.d ? { a, d: Math.hypot(a.x - x, a.y - y) } : best, { a: null as Agent | null, d: 999 });
              setSelected(nearest.d < 35 ? nearest.a : null);
            }}
          />
        </div>

        <aside className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
          <h2 id="simulator-heading" className="text-xl font-semibold text-white">Live Metrics</h2>
          <p className="mt-2 text-sm text-white/60">The key comparison is pyramid versus mesh: Hierarchy Index against Distribution Index.</p>
          <dl className="mt-4 grid grid-cols-2 gap-3">
            {metricCards.map(([label, value, unit]) => (
              <div key={String(label)} className="rounded-2xl border border-white/10 bg-black/30 p-3">
                <dt className="text-xs text-white/55">{label}</dt>
                <dd className="mt-1 text-lg font-semibold text-amber-100">{typeof value === 'number' ? value.toFixed(0) : value}{unit}</dd>
              </div>
            ))}
          </dl>
          {stats ? <p className="mt-4 text-xs text-white/50">Public aggregate: {stats.runs ?? 0} runs observed, average stability {stats.averageStability ?? '—'}%. Aggregate only; no identity required.</p> : <p className="mt-4 text-xs text-white/40">Public aggregate stats are unavailable; local simulation is unaffected.</p>}
        </aside>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <aside className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
          <h2 className="text-lg font-semibold text-white">Scenario Presets</h2>
          <div className="mt-4 grid gap-2">
            {Object.keys(PRESETS).map((name) => <button key={name} className="rounded-xl border border-white/10 px-3 py-2 text-left text-sm text-white/75 hover:border-amber-300/50 hover:bg-amber-300/10" onClick={() => { setSettings(PRESETS[name]); reset(name.toLowerCase().replaceAll(' ', '-'), PRESETS[name]); }}>{name}</button>)}
          </div>
          <div className="mt-4 flex gap-2">
            <button className="rounded-xl border border-white/15 px-3 py-2 text-sm" onClick={copySummary}>Copy result summary</button>
            <button className="rounded-xl border border-white/15 px-3 py-2 text-sm" onClick={downloadJson}>Download JSON</button>
          </div>
        </aside>

        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
          <h2 className="text-lg font-semibold text-white">Controls</h2>
          <p className="mt-2 text-sm text-white/60">Slider changes apply immediately to behaviour and environment pressure. Population changes are used on Reset or preset selection so deterministic runs stay understandable.</p>
          <label className="mt-4 flex items-center gap-3 text-sm"><input type="checkbox" checked={showEdges} onChange={(e) => setShowEdges(e.target.checked)} /> Show communication edges overlay</label>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.keys(settings) as Array<keyof Settings>).map((key) => (
              <label key={key} className="block rounded-2xl border border-white/10 bg-black/25 p-3 text-sm text-white/70">
                <span className="flex justify-between"><span>{key.replace(/([A-Z])/g, ' $1')}</span><span className="text-amber-100">{settings[key]}</span></span>
                <input className="mt-2 w-full accent-amber-300" type="range" min={key === 'population' ? 3 : 0} max={key === 'population' ? 50 : 100} value={settings[key]} onChange={(e) => updateSetting(key, Number(e.target.value))} aria-label={key} />
              </label>
            ))}
          </div>
        </div>
      </div>

      {selected ? <aside className="mt-6 rounded-3xl border border-cyan-300/20 bg-cyan-300/10 p-5 text-sm text-cyan-50"><h2 className="font-semibold">Selected agent #{selected.id}</h2><p className="mt-2">Role: {selected.role}. Hunger {selected.hunger.toFixed(0)}. Energy {selected.energy.toFixed(0)}. Trust {(selected.trust * 100).toFixed(0)}. Intelligence {(selected.intelligence * 100).toFixed(0)}. Memory {selected.memory.toFixed(0)}. Centrality {(selected.centrality * 100).toFixed(0)}.</p></aside> : null}
    </section>
  );
}
