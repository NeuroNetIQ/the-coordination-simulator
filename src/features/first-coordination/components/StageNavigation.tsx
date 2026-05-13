'use client';

import { STAGE_LABELS, STAGE_ORDER, type StageId } from '../simulation/validation';
import { stageEvidenceCopy } from '../simulation/evidence';

interface StageNavigationProps {
  stage: StageId;
  onStageChange: (stage: StageId) => void;
}

export function StageNavigation({ stage, onStageChange }: StageNavigationProps) {
  const currentIndex = STAGE_ORDER.indexOf(stage);
  const previous = STAGE_ORDER[Math.max(0, currentIndex - 1)];
  const next = STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, currentIndex + 1)];

  return (
    <nav className="rounded-2xl border border-amber-300/20 bg-slate-950/80 p-4" aria-label="Guided journey stages">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-amber-200/80">Guided journey</p>
          <h2 className="text-lg font-semibold text-white">Nodes → edges → coordination → hierarchy → civilisation → distributed intelligence</h2>
          <p className="mt-1 text-sm text-slate-300">{stageEvidenceCopy(stage)}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => onStageChange(previous)} disabled={currentIndex === 0} className="rounded-full border border-white/15 px-4 py-2 text-sm text-slate-100 outline-none transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-40">
            Back
          </button>
          <button type="button" onClick={() => onStageChange(next)} disabled={currentIndex === STAGE_ORDER.length - 1} className="rounded-full border border-cyan-300/40 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-50 outline-none transition hover:bg-cyan-300/20 focus-visible:ring-2 focus-visible:ring-amber-300 disabled:cursor-not-allowed disabled:opacity-40">
            Next
          </button>
        </div>
      </div>
      <ol className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-3 xl:grid-cols-6">
        {STAGE_ORDER.map((item, index) => {
          const selected = item === stage;
          return (
            <li key={item}>
              <button
                type="button"
                onClick={() => onStageChange(item)}
                aria-current={selected ? 'step' : undefined}
                className={`h-full w-full rounded-xl border p-3 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-amber-300 ${selected ? 'border-amber-200 bg-amber-300/15 text-white' : 'border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'}`}
              >
                <span className="block text-xs uppercase tracking-wide text-slate-400">Step {index + 1}</span>
                <span className="mt-1 block font-medium">{STAGE_LABELS[item]}</span>
                <span className="mt-2 block text-xs text-slate-400">{selected ? 'Selected stage' : 'Open this stage'}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
