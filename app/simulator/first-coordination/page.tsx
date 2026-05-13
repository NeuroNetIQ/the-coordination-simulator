"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CoordinationCanvas } from "@/components/simulator/first-coordination/CoordinationCanvas";
import { MetricsCharts } from "@/components/simulator/first-coordination/MetricsCharts";
import { DEFAULT_GUIDED_PARAMETERS, FIRST_COORDINATION_STAGES_ROUTE, PARAMETER_BOUNDS, clampParameter, clampParameters, sanitizeSeed, type SimulatorParameterKey, type SimulatorParameters } from "@/lib/coordination-sim/constants";
import { createInitialState, tickSimulation } from "@/lib/coordination-sim/engine";
import { SCENARIO_PRESETS } from "@/lib/coordination-sim/scenarios";
import type { Edge, SimulationMetrics, SimulationState } from "@/lib/coordination-sim/types";

const CONTROL_KEYS: SimulatorParameterKey[] = ["nodeCount", "resourceAbundance", "dangerLevel", "communicationRange", "trust", "memoryDepth", "intelligenceVariance", "leadershipBias", "cooperationBias", "decentralisationPressure", "aiToolAccess"];

export default function FirstCoordinationSimulatorPage() {
  const initialSettings = useMemo(() => readSettingsFromUrl(), []);
  const [settings, setSettings] = useState<SimulatorParameters>(initialSettings);
  const [state, setState] = useState<SimulationState>(() => createInitialState(initialSettings.seed, initialSettings));
  const [history, setHistory] = useState<SimulationMetrics[]>([]);
  const [paused, setPaused] = useState(true);
  const [message, setMessage] = useState("Ready. Start the simulation to watch isolated nodes become a civilisation and then a mesh.");
  const [selectedAgentId, setSelectedAgentId] = useState<string | undefined>();
  const [hoveredEdge, setHoveredEdge] = useState<Edge | undefined>();
  const [overlays, setOverlays] = useState({ edges: true, memory: false, danger: true, roles: false, hierarchy: true, distributionMesh: true });
  const frameRef = useRef<number | null>(null);
  const tickCarryRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const metricsFrameRef = useRef(0);
  const stateRef = useRef(state);
  stateRef.current = state;

  const reset = useCallback((nextSettings = settings, seed = nextSettings.seed) => {
    const clean = clampParameters({ ...nextSettings, seed });
    const next = createInitialState(clean.seed, clean, stateRef.current.width, stateRef.current.height);
    setSettings(clean);
    setState(next);
    setHistory([next.metrics]);
    setSelectedAgentId(undefined);
    setHoveredEdge(undefined);
    setMessage("Reset complete. Population changes apply on reset for deterministic replay.");
  }, [settings]);

  const step = useCallback(() => {
    setState((current) => {
      const next = tickSimulation(current, settings);
      setHistory((items) => [...items.slice(-239), next.metrics]);
      return next;
    });
  }, [settings]);

  useEffect(() => {
    if (paused) return;
    const loop = (time: number) => {
      const last = lastFrameRef.current ?? time;
      const delta = Math.min(120, time - last);
      lastFrameRef.current = time;
      tickCarryRef.current += delta;
      const tickMs = 1000 / 30;
      let ticks = 0;
      setState((current) => {
        let next = current;
        while (tickCarryRef.current >= tickMs && ticks < 3) {
          next = tickSimulation(next, settings);
          tickCarryRef.current -= tickMs;
          ticks += 1;
        }
        metricsFrameRef.current += delta;
        if (metricsFrameRef.current > 180) {
          metricsFrameRef.current = 0;
          setHistory((items) => [...items.slice(-239), next.metrics]);
        }
        return next;
      });
      frameRef.current = window.requestAnimationFrame(loop);
    };
    frameRef.current = window.requestAnimationFrame(loop);
    return () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
      lastFrameRef.current = null;
    };
  }, [paused, settings]);

  const selectedAgent = selectedAgentId ? state.agents.find((agent) => agent.id === selectedAgentId) : undefined;
  const summary = `The run reached ${state.metrics.stage.replace("_", " ")} with Hierarchy ${state.metrics.hierarchyIndex.toFixed(0)}%, Distribution ${state.metrics.distributionIndex.toFixed(0)}%, Survival ${state.metrics.survivalRate.toFixed(0)}%, and Stability ${state.metrics.civilisationStabilityScore.toFixed(0)}%.`;

  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <header className="overflow-hidden rounded-[2rem] border border-border/70 bg-card/70 p-5 shadow-2xl shadow-primary/10 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-primary">The Coordination Simulator</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-6xl">The First Coordination</h1>
              <p className="mt-4 text-base leading-7 text-muted-foreground sm:text-lg">Nodes form edges. Edges form coordination. Coordination forms hierarchy. Hierarchy forms civilisation. Distributed intelligence begins the inversion.</p>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">This is a deterministic, browser-only educational model. It uses no account, database, private workspace, external AI runtime, or authentication.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground" onClick={() => { setPaused(false); setMessage("Simulation running."); }}>Start Simulation</button>
              <button className="rounded-full border border-border px-5 py-3 text-sm font-semibold" onClick={() => reset()}>Reset</button>
              <button className="rounded-full border border-border px-5 py-3 text-sm font-semibold" onClick={() => reset(SCENARIO_PRESETS[Math.floor(Math.random() * SCENARIO_PRESETS.length)].parameters)}>Random Scenario</button>
              <a href="#explanation" className="rounded-full border border-border px-5 py-3 text-sm font-semibold">Explain What Happened</a>
            </div>
          </div>
        </header>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className="min-w-0 space-y-4">
            <CoordinationCanvas
              state={state}
              paused={paused}
              overlays={overlays}
              selectedAgentId={selectedAgentId}
              onSelectAgent={setSelectedAgentId}
              onHoverEdge={setHoveredEdge}
              onResizeWorld={(size) => setState((current) => ({ ...current, width: size.width, height: size.height }))}
            />
            <div className="rounded-2xl border border-border/70 bg-card/70 p-4 text-sm text-muted-foreground" role="status" aria-live="polite">{message}</div>
          </section>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-border/70 bg-card/70 p-4">
              <h2 className="text-lg font-semibold">Controls</h2>
              <p className="mt-1 text-sm text-muted-foreground">Sliders update behavior immediately. Population respawns on Reset to preserve deterministic replay.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="rounded-full border border-border px-4 py-2 text-sm" onClick={() => setPaused((value) => !value)}>{paused ? "Play" : "Pause"}</button>
                <button className="rounded-full border border-border px-4 py-2 text-sm" onClick={step}>Step</button>
                <button className="rounded-full border border-border px-4 py-2 text-sm" onClick={() => reset(settings, `seed-${Date.now().toString(36)}`)}>Seeded Run</button>
              </div>
              <div className="mt-4 space-y-4">
                {CONTROL_KEYS.map((key) => <Slider key={key} paramKey={key} value={settings[key]} onChange={(value) => setSettings((current) => clampParameters({ ...current, [key]: value }))} />)}
              </div>
            </section>

            <section className="rounded-2xl border border-border/70 bg-card/70 p-4">
              <h2 className="text-lg font-semibold">Scenario Presets</h2>
              <div className="mt-3 grid gap-2">
                {SCENARIO_PRESETS.map((preset) => <button key={preset.id} className="rounded-xl border border-border/70 p-3 text-left text-sm hover:bg-muted/50" onClick={() => reset(preset.parameters)}><span className="block font-medium text-foreground">{preset.label}</span><span className="text-muted-foreground">{preset.description}</span></button>)}
              </div>
            </section>

            <section className="rounded-2xl border border-border/70 bg-card/70 p-4">
              <h2 className="text-lg font-semibold">Overlays</h2>
              <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                {(Object.keys(overlays) as (keyof typeof overlays)[]).map((key) => <label key={key} className="flex items-center gap-2 rounded-xl border border-border/70 p-2"><input type="checkbox" checked={overlays[key]} onChange={(event) => setOverlays((current) => ({ ...current, [key]: event.target.checked }))} />{key.replace(/([A-Z])/g, " $1")}</label>)}
              </div>
            </section>
          </aside>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Survival", state.metrics.survivalRate], ["Hierarchy", state.metrics.hierarchyIndex], ["Distribution", state.metrics.distributionIndex], ["Stability", state.metrics.civilisationStabilityScore],
            ["Avg hunger", state.metrics.averageHunger], ["Avg trust", state.metrics.averageTrust], ["Edges", state.metrics.communicationEdges], ["Institutions", state.metrics.institutionCount],
          ].map(([label, value]) => <article key={label} className="rounded-2xl border border-border/70 bg-card/70 p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold text-primary">{typeof value === "number" ? value.toFixed(label === "Edges" || label === "Institutions" ? 0 : 0) : value}</p></article>)}
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-2xl border border-border/70 bg-card/70 p-5">
            <h2 className="text-xl font-semibold">Inspection</h2>
            {selectedAgent ? <dl className="mt-3 grid grid-cols-2 gap-3 text-sm"><Metric label="ID" value={selectedAgent.id} /><Metric label="Role" value={selectedAgent.role} /><Metric label="Hunger" value={selectedAgent.hunger.toFixed(0)} /><Metric label="Energy" value={selectedAgent.energy.toFixed(0)} /><Metric label="Average trust" value={(selectedAgent.trust * 100).toFixed(0)} /><Metric label="Intelligence" value={(selectedAgent.intelligence * 100).toFixed(0)} /><Metric label="Memory count" value={selectedAgent.memory.length} /><Metric label="Connections" value={selectedAgent.connections.length} /><Metric label="Known food" value={selectedAgent.knownFood.length} /><Metric label="Known danger" value={selectedAgent.knownDanger.length} /><Metric label="Centrality" value={(selectedAgent.centrality * 100).toFixed(0)} /></dl> : <p className="mt-2 text-sm text-muted-foreground">Click an agent to inspect its role, hunger, energy, trust, memory, and centrality.</p>}
            {hoveredEdge ? <p className="mt-4 rounded-xl bg-muted/50 p-3 text-sm text-muted-foreground">Edge {hoveredEdge.a} ↔ {hoveredEdge.b}: relationship strength {(hoveredEdge.strength * 100).toFixed(0)}%</p> : null}
          </article>
          <article id="explanation" className="rounded-2xl border border-border/70 bg-card/70 p-5">
            <h2 className="text-xl font-semibold">What You Are Watching</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">Primitive agents begin as isolated survival nodes. They discover food and danger, remember what they find, and communicate with nearby agents when trust and range allow. Communication creates edges. Edges move information. Information improves survival.</p>
            <h2 className="mt-5 text-xl font-semibold">The Thesis</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">Hierarchy forms when one node controls information. Civilisation appears when roles and institutions stabilize repeated coordination. Distributed cognition emerges when intelligence spreads through trusted peers and tools, reducing dependency on concentrated intelligence.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button className="rounded-full border border-border px-4 py-2 text-sm" onClick={() => copySummary(summary, setMessage)}>Copy result summary</button>
              <button className="rounded-full border border-border px-4 py-2 text-sm" onClick={() => downloadJson({ settings, metrics: state.metrics, finalState: state, interpretation: summary }, setMessage)}>Download JSON</button>
              <button className="rounded-full border border-border px-4 py-2 text-sm" onClick={() => shareUrl(settings, setMessage)}>Share URL</button>
              <Link className="rounded-full border border-border px-4 py-2 text-sm" href={FIRST_COORDINATION_STAGES_ROUTE}>Explore stages</Link>
            </div>
          </article>
        </section>

        <MetricsCharts history={history.length ? history : [state.metrics]} />
      </section>
    </main>
  );
}

function Slider({ paramKey, value, onChange }: { paramKey: SimulatorParameterKey; value: number; onChange: (value: number) => void }) {
  const bound = PARAMETER_BOUNDS[paramKey];
  return <label className="block"><span className="flex items-center justify-between gap-3 text-sm"><span className="font-medium text-foreground">{bound.label}</span><span className="text-primary">{value}</span></span><input className="mt-2 w-full accent-primary" type="range" min={bound.min} max={bound.max} step={bound.step} value={value} aria-label={bound.label} onChange={(event) => onChange(clampParameter(paramKey, event.target.value))} /><span className="mt-1 block text-xs leading-5 text-muted-foreground">{bound.helper}</span></label>;
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) { return <div><dt className="text-muted-foreground">{label}</dt><dd className="font-medium text-foreground">{value}</dd></div>; }

function readSettingsFromUrl(): SimulatorParameters {
  if (typeof window === "undefined") return DEFAULT_GUIDED_PARAMETERS;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw: Record<string, unknown> = {};
    params.forEach((value, key) => { raw[key] = value; });
    return clampParameters(raw);
  } catch { return DEFAULT_GUIDED_PARAMETERS; }
}

async function copySummary(summary: string, setMessage: (message: string) => void) {
  try { await navigator.clipboard?.writeText(summary); setMessage("Result summary copied."); } catch { setMessage("Clipboard unavailable. Summary was not copied, but the simulation continues."); }
}

function downloadJson(payload: unknown, setMessage: (message: string) => void) {
  try {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "first-coordination-result.json"; anchor.click(); URL.revokeObjectURL(url);
    setMessage("JSON downloaded.");
  } catch { setMessage("Download unavailable. The simulation continues."); }
}

async function shareUrl(settings: SimulatorParameters, setMessage: (message: string) => void) {
  try {
    const query = new URLSearchParams();
    Object.entries(settings).forEach(([key, value]) => query.set(key, String(key === "seed" ? sanitizeSeed(value) : value)));
    const url = `${window.location.origin}${window.location.pathname}?${query.toString()}`;
    await navigator.clipboard?.writeText(url);
    setMessage("Share URL copied.");
  } catch { setMessage("Share URL could not be copied. You can still copy the address bar manually."); }
}
