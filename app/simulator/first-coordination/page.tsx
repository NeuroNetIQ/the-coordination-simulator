import Link from 'next/link';
import { FirstCoordinationSimulatorShell } from './simulator-shell';

export const metadata = {
  title: 'The First Coordination Simulator',
  description:
    'A public interactive companion experience showing how nodes form edges, edges form coordination, hierarchy emerges, and distributed intelligence begins the inversion.',
};

export default function FirstCoordinationSimulatorPage() {
  return (
    <main id="main-content" className="min-h-screen bg-[#05070d] text-white">
      <a
        href="#simulator"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-amber-300 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-black"
      >
        Skip to simulator
      </a>

      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute left-1/2 top-[-12rem] h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute bottom-[-16rem] right-[-8rem] h-[34rem] w-[34rem] rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:32px_32px] opacity-20" />
      </div>

      <header className="relative border-b border-white/10 bg-black/20">
        <nav
          aria-label="Trilogy navigation"
          className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8"
        >
          <Link
            href="/"
            className="group inline-flex items-center gap-2 text-sm font-medium text-white/70 transition hover:text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-300 focus:ring-offset-2 focus:ring-offset-[#05070d]"
          >
            <span aria-hidden="true" className="transition group-hover:-translate-x-1">←</span>
            Back to the trilogy
          </Link>
          <p className="text-xs uppercase tracking-[0.35em] text-amber-200/80">Public simulator</p>
        </nav>
      </header>

      <section className="relative mx-auto max-w-7xl px-4 pb-8 pt-12 sm:px-6 sm:pb-12 sm:pt-16 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-[0.35em] text-cyan-200/80">
              The Coordination Simulator
            </p>
            <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-white sm:text-6xl">
              The First Coordination
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-white/76">
              Watch primitive agents move from isolated survival to cooperation, leadership,
              institutions, distributed cognition, and reduced dependency on concentrated intelligence.
              Nodes form edges. Edges move information. Information improves survival. Hierarchy forms
              when one node controls information. The inversion begins when intelligence spreads.
            </p>
            <div className="mt-6 rounded-2xl border border-amber-300/20 bg-amber-300/10 p-4 text-sm leading-6 text-amber-50">
              <strong className="text-amber-200">No account required.</strong> This page is public and
              runs locally in your browser. It does not require login, payment, cookies, local storage,
              Supabase, a project workspace, or a private dashboard to begin.
            </div>
          </div>

          <aside className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-cyan-950/30">
            <h2 className="text-lg font-semibold text-amber-100">What You Are Watching</h2>
            <p className="mt-3 text-sm leading-6 text-white/72">
              Three initial agents search, remember, warn, and connect. Scarcity and danger pressure the
              network. Communication creates edges; edges carry memory; repeated survival creates roles;
              roles can harden into hierarchy or open into a wider mesh.
            </p>
            <h2 className="mt-6 text-lg font-semibold text-amber-100">The Thesis</h2>
            <p className="mt-3 text-sm leading-6 text-white/72">
              Civilisation begins as coordination over distance. Concentrated intelligence can stabilise
              a group, but distributed cognition becomes more resilient when knowledge, tools, and trust
              spread through the whole network.
            </p>
          </aside>
        </div>
      </section>

      <FirstCoordinationSimulatorShell />
    </main>
  );
}
