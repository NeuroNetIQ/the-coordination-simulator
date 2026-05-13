'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Stage = 'nodes' | 'edges' | 'coordination' | 'hierarchy' | 'civilisation' | 'distributed_intelligence';

type Settings = {
  nodeCount: number;
  connectivity: number;
  trust: number;
  centralisation: number;
  communicationSpeed: number;
  failurePressure: number;
  comparisonMode: 'guided' | 'pyramid-vs-mesh';
  seed: string;
};

type Agent = {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  trust: number;
  energy: number;
  centrality: number;
};

type Edge = {
  from: number;
  to: number;
  strength: number;
};

type SimState = {
  tick: number;
  stage: Stage;
  agents: Agent[];
  edges: Edge[];
  hierarchyIndex: number;
  distributionIndex: number;
  stability: number;
};

const stageOrder: Stage[] = ['nodes', 'edges', 'coordination', 'hierarchy', 'civilisation', 'distributed_intelligence'];

const stageCopy: Record<Stage, { title: string; body: string }> = {
  nodes: {
    title: '1. Isolated nodes',
    body: 'Three primitive agents begin as separate points of survival. They move, spend energy, and know little beyond their immediate surroundings.',
  },
  edges: {
    title: '2. Edges appear',
    body: 'When communication range and trust are sufficient, agents form edges. An edge is the first visible trace of shared information.',
  },
  coordination: {
    title: '3. Coordination patterns',
    body: 'Edges move information. Food, danger, and memory become group assets rather than private discoveries.',
  },
  hierarchy: {
    title: '4. Hierarchy rises',
    body: 'When one node controls too much information flow, coordination compresses into a pyramid. The group becomes more ordered, but also more dependent.',
  },
  civilisation: {
    title: '5. Civilisation layers',
    body: 'Stable coordination creates institutions: repeatable paths, roles, and shared expectations that outlive any one decision.',
  },
  distributed_intelligence: {
    title: '6. The inversion',
    body: 'When intelligence spreads through tools and peer-to-peer exchange, the mesh becomes resilient. Dependency on concentrated intelligence falls.',
  },
};

const defaultSettings: Settings = {
  nodeCount: 3,
  connectivity: 34,
  trust: 58,
  centralisation: 28,
  communicationSpeed: 48,
  failurePressure: 22,
  comparisonMode: 'guided',
  seed: 'first-coordination',
};

function clamp(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function hashSeed(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createInitialState(settings: Settings, selectedStage: Stage = 'nodes'): SimState {
  const random = mulberry32(hashSeed(`${settings.seed}:${selectedStage}:${settings.nodeCount}`));
  const agents: Agent[] = Array.from({ length: clamp(settings.nodeCount, 3, 50) }, (_, id) => {
    const angle = (Math.PI * 2 * id) / Math.max(3, settings.nodeCount) + random() * 0.35;
    const radius = 0.18 + random() * 0.2;
    return {
      id,
      x: 0.5 + Math.cos(angle) * radius,
      y: 0.5 + Math.sin(angle) * radius,
      vx: (random() - 0.5) * 0.002,
      vy: (random() - 0.5) * 0.002,
      trust: clamp(settings.trust + (random() - 0.5) * 18, 0, 100),
      energy: clamp(74 + random() * 22 - settings.failurePressure * 0.18, 0, 100),
      centrality: 0,
    };
  });
  return calculateMetrics({ tick: 0, stage: selectedStage, agents, edges: [], hierarchyIndex: 0, distributionIndex: 0, stability: 0 }, settings);
}

function calculateMetrics(state: SimState, settings: Settings): SimState {
  const living = state.agents.filter((agent) => agent.energy > 0);
  const possible = living.length > 1 ? (living.length * (living.length - 1)) / 2 : 0;
  const density = possible === 0 ? 0 : state.edges.length / possible;
  const degree = new Map<number, number>();
  for (const edge of state.edges) {
    degree.set(edge.from, (degree.get(edge.from) ?? 0) + edge.strength);
    degree.set(edge.to, (degree.get(edge.to) ?? 0) + edge.strength);
  }
  const totalDegree = Array.from(degree.values()).reduce((sum, value) => sum + value, 0);
  const maxDegree = Math.max(0, ...Array.from(degree.values()));
  // Educational approximation: hierarchy is centrality dominance, bounded 0-100.
  const hierarchyIndex = totalDegree === 0 ? 0 : clamp((maxDegree / totalDegree) * 200 * (settings.centralisation / 100), 0, 100);
  const avgTrust = living.length === 0 ? 0 : living.reduce((sum, agent) => sum + agent.trust, 0) / living.length / 100;
  // Educational approximation: distribution rewards dense trusted edges while penalising concentrated control.
  const distributionIndex = clamp(density * avgTrust * (1 - hierarchyIndex / 100) * (0.65 + settings.connectivity / 170) * 100, 0, 100);
  const avgEnergy = living.length === 0 ? 0 : living.reduce((sum, agent) => sum + agent.energy, 0) / living.length;
  const stability = clamp(avgEnergy * 0.36 + avgTrust * 26 + density * 22 + distributionIndex * 0.18 - settings.failurePressure * 0.22 - Math.max(0, hierarchyIndex - 70) * 0.2, 0, 100);
  return {
    ...state,
    hierarchyIndex,
    distributionIndex,
    stability,
    agents: state.agents.map((agent) => ({ ...agent, centrality: clamp(((degree.get(agent.id) ?? 0) / Math.max(1, totalDegree)) * 100, 0, 100) })),
  };
}

function tickSimulation(state: SimState, settings: Settings): SimState {
  const stageIndex = stageOrder.indexOf(state.stage);
  const communicationFactor = settings.communicationSpeed / 100;
  const trustFactor = settings.trust / 100;
  const centralisationFactor = settings.centralisation / 100;
  const decentralisationFactor = state.stage === 'distributed_intelligence' ? 0.85 : 0.25;
  const nextAgents = state.agents.map((agent) => {
    const pullToCentre = centralisationFactor * 0.00045;
    const meshSpread = decentralisationFactor * 0.00028;
    const failureDrag = settings.failurePressure * 0.000004;
    const vx = clamp(agent.vx + (0.5 - agent.x) * pullToCentre + (agent.x - 0.5) * meshSpread, -0.006, 0.006);
    const vy = clamp(agent.vy + (0.5 - agent.y) * pullToCentre + (agent.y - 0.5) * meshSpread, -0.006, 0.006);
    return {
      ...agent,
      vx,
      vy,
      x: clamp(agent.x + vx, 0.04, 0.96),
      y: clamp(agent.y + vy, 0.08, 0.92),
      trust: clamp(agent.trust + trustFactor * 0.018 + communicationFactor * 0.012 - settings.failurePressure * 0.006, 0, 100),
      energy: clamp(agent.energy - 0.015 - failureDrag + state.edges.length * 0.0007 + (stageIndex > 2 ? 0.006 : 0), 0, 100),
    };
  });

  const targetRange = 0.11 + settings.connectivity * 0.0025 + communicationFactor * 0.14 + stageIndex * 0.018;
  const existing = new Map(state.edges.map((edge) => [`${edge.from}:${edge.to}`, edge]));
  const edges: Edge[] = [];
  for (let i = 0; i < nextAgents.length; i += 1) {
    for (let j = i + 1; j < nextAgents.length; j += 1) {
      const a = nextAgents[i];
      const b = nextAgents[j];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const key = `${i}:${j}`;
      const previous = existing.get(key)?.strength ?? 0;
      const canConnect = distance < targetRange && (a.trust + b.trust) / 200 > 0.18;
      const formation = canConnect ? 0.018 + communicationFactor * 0.04 + trustFactor * 0.028 : -0.025 - settings.failurePressure * 0.0004;
      const strength = clamp(previous + formation, 0, 1);
      if (strength > 0.08) edges.push({ from: i, to: j, strength });
    }
  }

  return calculateMetrics({ ...state, tick: state.tick + 1, agents: nextAgents, edges }, settings);
}

function safeTrack(eventName: string, payload: Record<string, unknown>) {
  try {
    window.dispatchEvent(new CustomEvent('first-coordination:event', { detail: { eventName, payload } }));
  } catch {
    // Event hooks are intentionally non-blocking and privacy-filtered.
  }
}

function encodeShare(settings: Settings, stage: Stage) {
  const data = btoa(JSON.stringify({ settings, stage }));
  return `${window.location.origin}${window.location.pathname}?run=${encodeURIComponent(data)}`;
}

export default function FirstCoordinationSimulator() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const stateRef = useRef<SimState>(createInitialState(defaultSettings));
  const settingsRef = useRef<Settings>(defaultSettings);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [simState, setSimState] = useState<SimState>(stateRef.current);
  const [paused, setPaused] = useState(true);
  const [selectedStage, setSelectedStage] = useState<Stage>('nodes');
  const [notice, setNotice] = useState('Ready. Start the guided sequence when you are ready.');

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const resetTo = useCallback((nextSettings: Settings, stage: Stage, shouldPause = true) => {
    const initial = createInitialState(nextSettings, stage);
    settingsRef.current = nextSettings;
    stateRef.current = initial;
    setSettings(nextSettings);
    setSelectedStage(stage);
    setSimState(initial);
    setPaused(shouldPause);
  }, []);

  const resetDefault = useCallback(() => {
    resetTo(defaultSettings, 'nodes', true);
    setNotice('Reset to the guided default: three nodes, low centralisation, moderate trust, low failure pressure.');
    safeTrack('reset_default', { stage: 'nodes' });
  }, [resetTo]);

  const replay = useCallback(() => {
    resetTo(settingsRef.current, selectedStage, false);
    setNotice('Replay started deterministically from the current seed and selected stage.');
    safeTrack('replay', { stage: selectedStage });
  }, [resetTo, selectedStage]);

  const startOrNext = useCallback(() => {
    if (paused) {
      setPaused(false);
      setNotice('Simulation running. Watch edges form and metrics diverge.');
      safeTrack('start', { stage: selectedStage });
      return;
    }
    const nextStage = stageOrder[Math.min(stageOrder.length - 1, stageOrder.indexOf(selectedStage) + 1)];
    const tuned: Settings = {
      ...settingsRef.current,
      connectivity: clamp(settingsRef.current.connectivity + 10, 0, 100),
      trust: clamp(settingsRef.current.trust + (nextStage === 'distributed_intelligence' ? 16 : 6), 0, 100),
      centralisation: nextStage === 'distributed_intelligence' ? 22 : clamp(settingsRef.current.centralisation + 12, 0, 100),
      communicationSpeed: clamp(settingsRef.current.communicationSpeed + 8, 0, 100),
      failurePressure: nextStage === 'trust-collapse' ? 82 : settingsRef.current.failurePressure,
    };
    resetTo(tuned, nextStage, false);
    setNotice(stageCopy[nextStage].body);
    safeTrack('next_stage', { stage: nextStage });
  }, [paused, resetTo, selectedStage]);

  const step = useCallback(() => {
    const next = tickSimulation(stateRef.current, settingsRef.current);
    stateRef.current = next;
    setSimState(next);
    setPaused(true);
    setNotice('Advanced one deterministic simulation tick.');
    safeTrack('step', { stage: next.stage });
  }, []);

  const updateSetting = useCallback((key: keyof Settings, value: number | string) => {
    setSettings((current) => {
      const next = { ...current };
      if (key === 'comparisonMode' || key === 'seed') {
        (next as Record<string, unknown>)[key] = String(value);
      } else {
        (next as Record<string, unknown>)[key] = clamp(Number(value), key === 'nodeCount' ? 3 : 0, key === 'nodeCount' ? 50 : 100);
      }
      settingsRef.current = next;
      if (key === 'nodeCount') setNotice('Population changes apply on reset or replay so the run stays deterministic.');
      return next;
    });
  }, []);

  const copyShareLink = useCallback(async () => {
    try {
      const url = encodeShare(settingsRef.current, selectedStage);
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(url);
      setNotice('Share link copied. It contains only public simulator settings and seed.');
    } catch {
      setNotice('Copy link is unavailable in this browser. The simulation keeps running.');
    }
    safeTrack('copy_link', { stage: selectedStage });
  }, [selectedStage]);

  useEffect(() => {
    let lastReactUpdate = 0;
    const frame = (time: number) => {
      if (!paused) {
        for (let i = 0; i < 2; i += 1) stateRef.current = tickSimulation(stateRef.current, settingsRef.current);
        if (time - lastReactUpdate > 160) {
          setSimState(stateRef.current);
          lastReactUpdate = time;
        }
      }
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
        if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
          canvas.width = Math.floor(rect.width * dpr);
          canvas.height = Math.floor(rect.height * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, rect.width, rect.height);
        const gradient = ctx.createRadialGradient(rect.width / 2, rect.height / 2, 20, rect.width / 2, rect.height / 2, rect.width * 0.75);
        gradient.addColorStop(0, '#0f2235');
        gradient.addColorStop(1, '#030712');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, rect.width, rect.height);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rect.width * 0.78, rect.height * 0.28, 54, 0, Math.PI * 2);
        ctx.stroke();
        for (const edge of stateRef.current.edges) {
          const a = stateRef.current.agents[edge.from];
          const b = stateRef.current.agents[edge.to];
          if (!a || !b) continue;
          ctx.strokeStyle = `rgba(34, 211, 238, ${0.12 + edge.strength * 0.55})`;
          ctx.lineWidth = 0.75 + edge.strength * 2.5;
          ctx.beginPath();
          ctx.moveTo(a.x * rect.width, a.y * rect.height);
          ctx.lineTo(b.x * rect.width, b.y * rect.height);
          ctx.stroke();
        }
        for (const agent of stateRef.current.agents) {
          const x = agent.x * rect.width;
          const y = agent.y * rect.height;
          const glow = 8 + agent.centrality * 0.16;
          ctx.shadowColor = agent.centrality > 25 ? '#fbbf24' : '#e0f2fe';
          ctx.shadowBlur = glow;
          ctx.fillStyle = agent.centrality > 25 ? '#fbbf24' : '#f8fafc';
          ctx.beginPath();
          ctx.arc(x, y, 4.5 + agent.centrality * 0.035, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
      animationRef.current = requestAnimationFrame(frame);
    };
    animationRef.current = requestAnimationFrame(frame);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [paused]);

  const activeCopy = stageCopy[selectedStage];
  const metrics = useMemo(
    () => [
      ['Edges', simState.edges.length.toString()],
      ['Hierarchy Index', `${simState.hierarchyIndex.toFixed(0)}%`],
      ['Distribution Index', `${simState.distributionIndex.toFixed(0)}%`],
      ['Civilisation Stability', `${simState.stability.toFixed(0)}%`],
    ],
    [simState],
  );

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <header className="rounded-3xl border border-amber-300/20 bg-slate-900/70 p-6 shadow-2xl shadow-cyan-950/30">
          <p className="text-sm uppercase tracking-[0.35em] text-amber-300">The Coordination Simulator</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white md:text-6xl">The First Coordination</h1>
          <p className="mt-4 max-w-3xl text-lg text-slate-300">
            Nodes form edges. Edges form coordination. Coordination forms hierarchy. Hierarchy forms civilisation. Distributed intelligence begins the inversion.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6" aria-label="Guided simulator actions">
            <button className="rounded-full bg-amber-300 px-4 py-3 font-semibold text-slate-950 hover:bg-amber-200" onClick={startOrNext}>{paused ? 'Start Simulation' : 'Next Stage'}</button>
            <button className="rounded-full border border-cyan-300/50 px-4 py-3 text-cyan-100 hover:bg-cyan-300/10" onClick={() => setPaused((value) => !value)}>{paused ? 'Resume' : 'Pause'}</button>
            <button className="rounded-full border border-slate-500 px-4 py-3 hover:bg-white/10" onClick={step}>Step</button>
            <button className="rounded-full border border-slate-500 px-4 py-3 hover:bg-white/10" onClick={replay}>Replay</button>
            <button className="rounded-full border border-slate-500 px-4 py-3 hover:bg-white/10" onClick={resetDefault}>Return to Default</button>
            <button className="rounded-full border border-amber-300/50 px-4 py-3 text-amber-100 hover:bg-amber-300/10" onClick={copyShareLink}>Copy Link</button>
          </div>
          <p className="mt-3 text-sm text-slate-400" role="status" aria-live="polite">{notice}</p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.5fr_0.9fr]">
          <section className="overflow-hidden rounded-3xl border border-cyan-300/20 bg-slate-900 shadow-2xl shadow-cyan-950/30">
            <canvas ref={canvasRef} className="h-[360px] w-full md:h-[560px]" aria-label="Canvas visualisation of agents forming communication edges" />
          </section>

          <aside className="rounded-3xl border border-white/10 bg-slate-900/80 p-5">
            <h2 className="text-2xl font-semibold text-amber-200">{activeCopy.title}</h2>
            <p className="mt-3 text-slate-300">{activeCopy.body}</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {metrics.map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-black/20 p-3">
                  <p className="text-xs uppercase tracking-widest text-slate-400">{label}</p>
                  <p className="mt-1 text-2xl font-semibold text-white">{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 space-y-4">
              {([
                ['nodeCount', 'Population', 3, 50, 'Applies on reset or replay for deterministic spawning.'],
                ['connectivity', 'Connectivity', 0, 100, 'How easily agents can form edges.'],
                ['trust', 'Trust', 0, 100, 'Higher trust strengthens communication.'],
                ['centralisation', 'Centralisation', 0, 100, 'Higher values pull information toward a dominant node.'],
                ['communicationSpeed', 'Communication Speed', 0, 100, 'How quickly information moves along edges.'],
                ['failurePressure', 'Failure Pressure', 0, 100, 'Scarcity and danger that stress the network.'],
              ] as const).map(([key, label, min, max, help]) => (
                <label key={key} className="block">
                  <span className="flex items-center justify-between text-sm font-medium text-slate-200"><span>{label}</span><span>{settings[key]}</span></span>
                  <input className="mt-2 w-full accent-amber-300" type="range" min={min} max={max} value={settings[key]} onChange={(event) => updateSetting(key, event.target.value)} />
                  <span className="text-xs text-slate-500">{help}</span>
                </label>
              ))}
            </div>
          </aside>
        </div>

        <section className="grid gap-4 md:grid-cols-2">
          <article className="rounded-3xl border border-white/10 bg-slate-900/70 p-5">
            <h2 className="text-xl font-semibold text-cyan-100">What You Are Watching</h2>
            <p className="mt-2 text-slate-300">Primitive agents begin as isolated survival nodes. Communication creates edges, edges move information, and information improves survival. When a single node becomes the privileged path for information, hierarchy appears.</p>
          </article>
          <article className="rounded-3xl border border-white/10 bg-slate-900/70 p-5">
            <h2 className="text-xl font-semibold text-amber-100">The Thesis</h2>
            <p className="mt-2 text-slate-300">Hierarchy forms when one node controls information. Distributed cognition emerges when intelligence spreads through the mesh. The key comparison is the pyramid versus the mesh: Hierarchy Index against Distribution Index.</p>
          </article>
        </section>
      </section>
    </main>
  );
}
