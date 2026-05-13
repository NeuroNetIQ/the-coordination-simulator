'use client';

import { FORMULA_REFERENCES, safeEntity, safeEvidenceEvents, stageEvidenceCopy, type EvidenceContext } from '../simulation/evidence';
import { STAGE_LABELS } from '../simulation/validation';

interface EntityEvidencePanelProps {
  context: EvidenceContext;
  activeStage: keyof typeof STAGE_LABELS;
  onReset?: () => void;
}

export function EntityEvidencePanel({ context, activeStage, onReset }: EntityEvidencePanelProps) {
  const entity = safeEntity(context.selected);
  const events = safeEvidenceEvents(context.events);
  const formulas = context.formulas.length ? context.formulas : FORMULA_REFERENCES;

  return (
    <aside className="rounded-2xl border border-amber-300/20 bg-slate-950/85 p-4 text-slate-100 shadow-2xl shadow-cyan-950/30" aria-labelledby="evidence-panel-title">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-amber-200/80">Evidence panel</p>
          <h2 id="evidence-panel-title" className="mt-1 text-xl font-semibold text-white">What changed, and why</h2>
        </div>
        {onReset ? (
          <button type="button" onClick={onReset} className="rounded-full border border-cyan-300/40 px-3 py-1 text-sm text-cyan-100 outline-none transition hover:bg-cyan-300/10 focus-visible:ring-2 focus-visible:ring-amber-300">
            Reset
          </button>
        ) : null}
      </div>

      <section className="mt-4 rounded-xl bg-white/[0.04] p-3" aria-label="Selected entity details">
        <h3 className="font-medium text-amber-100">Selected detail</h3>
        {entity ? (
          <div className="mt-2 space-y-2 text-sm text-slate-200">
            <p><span className="text-slate-400">Type:</span> {entity.kind}</p>
            <p><span className="text-slate-400">Label:</span> {entity.label}</p>
            <p><span className="text-slate-400">ID:</span> {entity.id}</p>
            {entity.stage ? <p><span className="text-slate-400">Stage:</span> {STAGE_LABELS[entity.stage]}</p> : null}
            {Object.keys(entity.metrics ?? {}).length ? (
              <dl className="grid grid-cols-2 gap-2 pt-2">
                {Object.entries(entity.metrics ?? {}).map(([key, value]) => (
                  <div key={key} className="rounded-lg border border-white/10 bg-black/20 p-2">
                    <dt className="text-xs text-slate-400">{key}</dt>
                    <dd className="font-mono text-sm text-cyan-100">{String(value ?? '—')}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        ) : (
          <p className="mt-2 text-sm text-slate-300">Select a node, edge, group, hierarchy layer, civilisation layer, or inversion overlay to inspect it. The journey can continue without selecting anything.</p>
        )}
      </section>

      <section className="mt-4" aria-label="Stage evidence">
        <h3 className="font-medium text-amber-100">Stage evidence</h3>
        <p className="mt-1 text-sm leading-6 text-slate-300">{stageEvidenceCopy(activeStage)}</p>
        <dl className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-3">
          <div className="rounded-lg border border-white/10 p-2"><dt className="text-slate-400">Seed</dt><dd className="font-mono text-cyan-100">{context.seed}</dd></div>
          <div className="rounded-lg border border-white/10 p-2"><dt className="text-slate-400">Version</dt><dd className="font-mono text-cyan-100">{context.simulatorVersion}</dd></div>
          <div className="rounded-lg border border-white/10 p-2"><dt className="text-slate-400">Privacy filter</dt><dd className="font-mono text-cyan-100">{context.privacyFilter}</dd></div>
        </dl>
      </section>

      <section className="mt-4" aria-label="Formula references">
        <h3 className="font-medium text-amber-100">Formula references</h3>
        <div className="mt-2 space-y-2">
          {formulas.map((formula) => (
            <details key={formula.id} className="rounded-lg border border-white/10 bg-black/20 p-2">
              <summary className="cursor-pointer text-sm font-medium text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">{formula.label} <span className="text-slate-400">({formula.range})</span></summary>
              <p className="mt-2 text-sm text-slate-300">{formula.plainLanguage}</p>
              <code className="mt-2 block whitespace-pre-wrap rounded bg-slate-950 p-2 text-xs text-amber-100">{formula.expression}</code>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-4" aria-label="Deterministic event log">
        <h3 className="font-medium text-amber-100">Event log</h3>
        {events.length ? (
          <ol className="mt-2 space-y-2 text-sm">
            {events.map((event, index) => (
              <li key={`${event.tick}-${index}`} className="rounded-lg border border-white/10 bg-white/[0.03] p-2">
                <p className="text-cyan-100">Tick {event.tick}: {event.label}</p>
                <p className="text-slate-300">{event.detail}</p>
                {event.threshold ? <p className="mt-1 text-xs text-amber-200">Threshold: {event.threshold}</p> : null}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-slate-300">No threshold crossing yet. Start or step the simulator to collect evidence.</p>
        )}
      </section>
    </aside>
  );
}
