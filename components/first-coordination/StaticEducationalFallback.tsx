"use client";

import { useEffect } from "react";

export function StaticEducationalFallback({
  error,
  onReset,
}: {
  error?: unknown;
  onReset?: () => void;
}) {
  useEffect(() => {
    if (error) {
      console.error("First Coordination Simulator recovered with static fallback", {
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }, [error]);

  return (
    <section className="rounded-3xl border border-amber-300/30 bg-slate-950/95 p-6 text-slate-100 shadow-2xl shadow-cyan-950/30 md:p-8" role="status" aria-live="polite">
      <p className="text-sm uppercase tracking-[0.35em] text-amber-300">Static explanation</p>
      <h2 className="mt-3 text-3xl font-semibold text-white">The coordination thesis still holds.</h2>
      <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">
        The live rendering layer could not start on this device, so this readable fallback replaces the canvas. No login,
        storage, analytics, or advanced browser capability is required to understand the model.
      </p>
      <ol className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          ["1. Nodes", "Primitive agents begin as isolated points trying to survive with limited memory."],
          ["2. Edges", "Communication creates relationships. A relationship is an edge that can carry information."],
          ["3. Coordination", "Edges let discoveries travel: food, danger, shelter, and trust become shared signals."],
          ["4. Hierarchy", "When one node controls the best information, others depend on it and a pyramid forms."],
          ["5. Civilisation", "Repeated coordination stabilises into roles, institutions, builders, elders, and rules."],
          ["6. Distributed intelligence", "When intelligence and tools spread across the mesh, the system becomes less dependent on a single centre."],
        ].map(([title, body]) => (
          <li key={title} className="rounded-2xl border border-cyan-300/15 bg-white/[0.04] p-4">
            <h3 className="font-semibold text-amber-200">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">{body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6 rounded-2xl border border-cyan-300/20 bg-cyan-950/20 p-4 text-sm leading-6 text-cyan-50">
        <strong>The Thesis:</strong> communication creates edges; edges move information; information improves survival;
        hierarchy forms when one node controls information; distributed cognition emerges when intelligence spreads.
      </div>
      {onReset ? (
        <button
          type="button"
          onClick={onReset}
          className="mt-6 rounded-full border border-amber-300/50 bg-amber-300 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-200"
        >
          Reset simulator
        </button>
      ) : null}
    </section>
  );
}
