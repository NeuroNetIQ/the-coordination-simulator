"use client";

export type ControlSettings = {
  nodeCount: number;
  connectivity: number;
  trust: number;
  centralisation: number;
  communicationSpeed: number;
  failurePressure: number;
};

export const DEFAULT_CONTROL_SETTINGS: ControlSettings = {
  nodeCount: 12,
  connectivity: 55,
  trust: 62,
  centralisation: 42,
  communicationSpeed: 58,
  failurePressure: 35,
};

const CONTROL_META: Array<{
  key: keyof ControlSettings;
  label: string;
  min: number;
  max: number;
  step: number;
  help: string;
}> = [
  { key: "nodeCount", label: "Node count", min: 3, max: 50, step: 1, help: "Population changes are clamped and applied on reset/replay for a stable run." },
  { key: "connectivity", label: "Connectivity", min: 0, max: 100, step: 1, help: "How easily nearby agents form communication edges." },
  { key: "trust", label: "Trust", min: 0, max: 100, step: 1, help: "Higher trust preserves edges and lets memories move farther." },
  { key: "centralisation", label: "Centralisation", min: 0, max: 100, step: 1, help: "Higher values bias the network toward coordinator dominance." },
  { key: "communicationSpeed", label: "Communication speed", min: 0, max: 100, step: 1, help: "How quickly discoveries travel through edges." },
  { key: "failurePressure", label: "Failure pressure", min: 0, max: 100, step: 1, help: "Scarcity and danger pushing the group toward collapse or adaptation." },
];

export function clampControlValue(key: keyof ControlSettings, value: number): number {
  const meta = CONTROL_META.find((item) => item.key === key);
  if (!meta) return 0;
  const numeric = Number.isFinite(value) ? value : DEFAULT_CONTROL_SETTINGS[key];
  const stepped = Math.round(numeric / meta.step) * meta.step;
  return Math.max(meta.min, Math.min(meta.max, stepped));
}

export function clampControlSettings(settings: Partial<ControlSettings>): ControlSettings {
  return {
    nodeCount: clampControlValue("nodeCount", settings.nodeCount ?? DEFAULT_CONTROL_SETTINGS.nodeCount),
    connectivity: clampControlValue("connectivity", settings.connectivity ?? DEFAULT_CONTROL_SETTINGS.connectivity),
    trust: clampControlValue("trust", settings.trust ?? DEFAULT_CONTROL_SETTINGS.trust),
    centralisation: clampControlValue("centralisation", settings.centralisation ?? DEFAULT_CONTROL_SETTINGS.centralisation),
    communicationSpeed: clampControlValue("communicationSpeed", settings.communicationSpeed ?? DEFAULT_CONTROL_SETTINGS.communicationSpeed),
    failurePressure: clampControlValue("failurePressure", settings.failurePressure ?? DEFAULT_CONTROL_SETTINGS.failurePressure),
  };
}

export function ControlPanel({
  settings,
  running,
  onChange,
  onStartPause,
  onStep,
  onReset,
  onReplay,
}: {
  settings: ControlSettings;
  running: boolean;
  onChange: (settings: ControlSettings) => void;
  onStartPause: () => void;
  onStep: () => void;
  onReset: () => void;
  onReplay: () => void;
}) {
  const update = (key: keyof ControlSettings, raw: string) => {
    onChange(clampControlSettings({ ...settings, [key]: Number(raw) }));
  };

  return (
    <aside className="rounded-3xl border border-cyan-300/15 bg-slate-950/80 p-5 text-slate-100 shadow-xl shadow-cyan-950/20" aria-label="Simulation controls">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onStartPause} className="rounded-full bg-amber-300 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-100">
          {running ? "Pause" : "Start / Resume"}
        </button>
        <button type="button" onClick={onStep} className="rounded-full border border-cyan-300/40 px-4 py-2 text-sm font-semibold text-cyan-50 hover:bg-cyan-300/10 focus:outline-none focus:ring-2 focus:ring-cyan-200">
          Step
        </button>
        <button type="button" onClick={onReset} className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50">
          Reset
        </button>
        <button type="button" onClick={onReplay} className="rounded-full border border-amber-300/40 px-4 py-2 text-sm font-semibold text-amber-100 hover:bg-amber-300/10 focus:outline-none focus:ring-2 focus:ring-amber-100">
          Replay defaults
        </button>
      </div>

      <div className="mt-6 grid gap-5">
        {CONTROL_META.map((control) => (
          <label key={control.key} className="block" htmlFor={`control-${control.key}`}>
            <span className="flex items-center justify-between gap-3 text-sm font-medium text-slate-100">
              <span>{control.label}</span>
              <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-xs text-amber-100">{settings[control.key]}</span>
            </span>
            <input
              id={`control-${control.key}`}
              aria-label={`${control.label}: ${control.help}`}
              type="range"
              min={control.min}
              max={control.max}
              step={control.step}
              value={settings[control.key]}
              onChange={(event) => update(control.key, event.target.value)}
              className="mt-2 w-full accent-cyan-300"
            />
            <span className="mt-1 block text-xs leading-5 text-slate-400">{control.help}</span>
          </label>
        ))}
      </div>
    </aside>
  );
}
