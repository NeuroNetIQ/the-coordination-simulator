'use client';

import type { WorkloadClampResult } from '@/lib/coordination-sim/performance';

interface PerformanceNoticeProps {
  result: WorkloadClampResult | null;
}

export function PerformanceNotice({ result }: PerformanceNoticeProps) {
  if (!result || result.warnings.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-amber-400/30 bg-amber-950/30 px-4 py-3 text-sm text-amber-100 shadow-lg shadow-amber-950/20"
    >
      <div className="font-semibold text-amber-200">Performance guard active</div>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {result.warnings.slice(0, 3).map((warning) => (
          <li key={warning}>{warning}</li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-amber-100/75">
        Estimated visible links: {result.estimatedRenderedEdges}. Dense graphs are simplified automatically so controls remain responsive.
      </p>
    </div>
  );
}
