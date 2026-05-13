import Link from "next/link";
import { FIRST_COORDINATION_ROUTE, STAGE_LABELS, STAGE_ORDER } from "@/lib/coordination-sim/constants";
import { MetricsCharts } from "@/components/simulator/first-coordination/MetricsCharts";

async function getPublicStats(): Promise<{ stage: string; count: number }[] | undefined> {
  try {
    return undefined;
  } catch {
    return undefined;
  }
}

export default async function FirstCoordinationStagesPage() {
  const publicStats = await getPublicStats();
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <header className="rounded-[2rem] border border-border/70 bg-card/70 p-6 shadow-2xl shadow-primary/10 sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-primary">Public stage explorer</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">The six stages of first coordination</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground">A companion reference for the simulator: formulas, thresholds, evidence status, and deterministic notes for each stage. This page is public and does not require authentication.</p>
          <Link className="mt-6 inline-flex rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground" href={FIRST_COORDINATION_ROUTE}>Back to simulator</Link>
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {STAGE_ORDER.map((stage, index) => {
            const item = STAGE_LABELS[stage];
            return (
              <article key={stage} className="rounded-3xl border border-border/70 bg-card/70 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-xl font-semibold">{index + 1}. {item.title}</h2>
                  <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">{stage}</span>
                </div>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.summary}</p>
                <dl className="mt-5 space-y-3 text-sm">
                  <div><dt className="font-medium text-foreground">Formula reference</dt><dd className="mt-1 rounded-xl bg-muted/50 p-3 font-mono text-xs text-muted-foreground">{item.formula}</dd></div>
                  <div><dt className="font-medium text-foreground">Threshold</dt><dd className="mt-1 text-muted-foreground">{item.threshold}</dd></div>
                  <div><dt className="font-medium text-foreground">Deterministic note</dt><dd className="mt-1 text-muted-foreground">Given the same seed and settings, the local engine initializes the same agents, resources, danger zones, and first-minute arc.</dd></div>
                  <div><dt className="font-medium text-foreground">QA / evidence status</dt><dd className="mt-1 text-muted-foreground">V1 educational evidence: visible in local metrics, stage cards, canvas overlays, and bounded formula tables.</dd></div>
                </dl>
              </article>
            );
          })}
        </section>

        <section className="rounded-3xl border border-border/70 bg-card/70 p-5">
          <h2 className="text-2xl font-semibold">Formula and threshold table</h2>
          <p className="mt-2 text-sm text-muted-foreground">The formulas are intentionally approximate and deterministic. They are designed to teach the sequence, not to claim research-grade civilisation modeling.</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-muted-foreground"><tr className="border-b border-border/70"><th className="px-4 py-3">Stage</th><th className="px-4 py-3">Formula</th><th className="px-4 py-3">Threshold</th><th className="px-4 py-3">Evidence</th></tr></thead>
              <tbody>
                {STAGE_ORDER.map((stage) => <tr key={stage} className="border-b border-border/40 last:border-0"><td className="px-4 py-3 font-medium text-foreground">{STAGE_LABELS[stage].title}</td><td className="px-4 py-3 font-mono text-xs text-muted-foreground">{STAGE_LABELS[stage].formula}</td><td className="px-4 py-3 text-muted-foreground">{STAGE_LABELS[stage].threshold}</td><td className="px-4 py-3 text-muted-foreground">Canvas overlay plus synchronized metrics.</td></tr>)}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-3xl border border-border/70 bg-card/70 p-5">
          <h2 className="text-2xl font-semibold">Public aggregate stats</h2>
          <p className="mt-2 text-sm text-muted-foreground">Aggregate public stats are optional. If they are unavailable, the explorer remains fully readable.</p>
          <div className="mt-4">
            <MetricsCharts history={[]} publicStats={publicStats} />
          </div>
        </section>
      </section>
    </main>
  );
}
