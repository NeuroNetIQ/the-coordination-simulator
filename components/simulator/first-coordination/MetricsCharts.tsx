"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { STAGE_LABELS, STAGE_ORDER } from "@/lib/coordination-sim/constants";
import type { SimulationMetrics } from "@/lib/coordination-sim/types";

type Props = {
  history: SimulationMetrics[];
  publicStats?: { stage: string; count: number }[];
};

export function MetricsCharts({ history, publicStats }: Props) {
  const sampled = history.filter((_, index) => index % Math.max(1, Math.floor(history.length / 80)) === 0);
  const latest = history.at(-1);

  return (
    <section className="grid gap-4 lg:grid-cols-2" aria-label="Synchronized simulator charts and metric tables">
      <ChartCard title="Pyramid versus mesh" helper="Hierarchy Index measures central dominance. Distribution Index measures trusted dense peer sharing.">
        {sampled.length ? (
          <ResponsiveContainer width="100%" height={230}>
            <LineChart data={sampled} syncId="coordination-run">
              <CartesianGrid stroke="hsl(var(--border) / 0.35)" />
              <XAxis dataKey="tick" stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))" }} />
              <Legend />
              <Line type="monotone" dataKey="hierarchyIndex" name="Hierarchy" stroke="hsl(var(--primary))" dot={false} strokeWidth={2} />
              <Line type="monotone" dataKey="distributionIndex" name="Distribution" stroke="hsl(var(--accent))" dot={false} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        ) : <EmptyChart />}
      </ChartCard>

      <ChartCard title="Stability, resilience, inversion" helper="These bounded scores summarize survival, trust, memory sharing, institutions, danger, and hierarchy dependency.">
        {sampled.length ? (
          <ResponsiveContainer width="100%" height={230}>
            <AreaChart data={sampled} syncId="coordination-run">
              <CartesianGrid stroke="hsl(var(--border) / 0.35)" />
              <XAxis dataKey="tick" stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))" }} />
              <Legend />
              <Area type="monotone" dataKey="civilisationStabilityScore" name="Stability" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.18)" />
              <Area type="monotone" dataKey="resilience" name="Resilience" stroke="hsl(var(--accent))" fill="hsl(var(--accent) / 0.15)" />
              <Area type="monotone" dataKey="inversionProgress" name="Inversion" stroke="hsl(var(--foreground))" fill="hsl(var(--foreground) / 0.10)" />
            </AreaChart>
          </ResponsiveContainer>
        ) : <EmptyChart />}
      </ChartCard>

      <ChartCard title="Node and edge density" helper="Network density safely returns 0 when fewer than two living agents remain.">
        {sampled.length ? (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={sampled} syncId="coordination-run">
              <CartesianGrid stroke="hsl(var(--border) / 0.35)" />
              <XAxis dataKey="tick" stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))" }} />
              <Legend />
              <Line type="monotone" dataKey="survivalRate" name="Living nodes" stroke="hsl(var(--foreground))" dot={false} />
              <Line type="monotone" dataKey="networkDensity" name="Edge density" stroke="hsl(var(--accent))" dot={false} />
              <Line type="monotone" dataKey="cohesion" name="Cohesion" stroke="hsl(var(--primary))" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        ) : <EmptyChart />}
      </ChartCard>

      <ChartCard title="Public stage counts" helper="Optional public aggregate stats are shown only when available.">
        {publicStats?.length ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={publicStats}>
              <CartesianGrid stroke="hsl(var(--border) / 0.35)" />
              <XAxis dataKey="stage" stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 10 }} />
              <YAxis stroke="hsl(var(--muted-foreground))" tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", color: "hsl(var(--foreground))" }} />
              <Bar dataKey="count" name="Public runs" fill="hsl(var(--primary) / 0.75)" />
            </BarChart>
          </ResponsiveContainer>
        ) : <EmptyChart message="Public aggregate stats unavailable. The local simulator still works." />}
      </ChartCard>

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card/70 lg:col-span-2">
        <div className="border-b border-border/70 p-4">
          <h3 className="font-semibold text-foreground">Metric snapshot</h3>
          <p className="text-sm text-muted-foreground">Live values are deterministic and bounded from 0–100 where appropriate.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-muted-foreground">
              <tr className="border-b border-border/70">
                <th className="px-4 py-3">Metric</th><th className="px-4 py-3">Value</th><th className="px-4 py-3">Meaning</th>
              </tr>
            </thead>
            <tbody>
              {latest ? snapshotRows(latest).map((row) => (
                <tr key={row.metric} className="border-b border-border/40 last:border-0">
                  <td className="px-4 py-3 font-medium text-foreground">{row.metric}</td>
                  <td className="px-4 py-3 text-primary">{row.value}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.meaning}</td>
                </tr>
              )) : <tr><td className="px-4 py-4 text-muted-foreground" colSpan={3}>No local metrics yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2 xl:grid-cols-3">
        {STAGE_ORDER.map((stage) => (
          <article key={stage} className={`rounded-2xl border p-4 ${latest?.stage === stage ? "border-primary bg-primary/10" : "border-border/70 bg-card/60"}`}>
            <h3 className="font-semibold text-foreground">{STAGE_LABELS[stage].title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{STAGE_LABELS[stage].summary}</p>
            <p className="mt-3 text-xs text-muted-foreground"><span className="text-foreground">Threshold:</span> {STAGE_LABELS[stage].threshold}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function ChartCard({ title, helper, children }: { title: string; helper: string; children: React.ReactNode }) {
  return <article className="rounded-2xl border border-border/70 bg-card/70 p-4"><h3 className="font-semibold text-foreground">{title}</h3><p className="mb-3 mt-1 text-sm text-muted-foreground">{helper}</p>{children}</article>;
}

function EmptyChart({ message = "Start or step the simulator to populate this chart." }: { message?: string }) {
  return <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-border/70 p-6 text-center text-sm text-muted-foreground">{message}</div>;
}

function snapshotRows(metrics: SimulationMetrics) {
  return [
    ["Stage", metrics.stage.replace("_", " "), "Current conceptual stage inferred from density, hierarchy, institutions, and distribution."],
    ["Survival rate", `${metrics.survivalRate.toFixed(0)}%`, "Share of original agents still alive."],
    ["Average trust", `${metrics.averageTrust.toFixed(0)}%`, "Trust makes edges persist and memory move."],
    ["Communication edges", String(metrics.communicationEdges), "Active relationships between living agents."],
    ["Network density", `${metrics.networkDensity.toFixed(0)}%`, "Actual edges divided by possible living-agent edges."],
    ["Hierarchy Index", `${metrics.hierarchyIndex.toFixed(0)}%`, "Centrality dominance: max node degree divided by total edges."],
    ["Distribution Index", `${metrics.distributionIndex.toFixed(0)}%`, "Density × trust × low dominance: the mesh score."],
    ["Collective intelligence", `${metrics.collectiveIntelligenceScore.toFixed(0)}%`, "Survival, memory, energy, trust, density, discoveries, and fragmentation."],
    ["Civilisation stability", `${metrics.civilisationStabilityScore.toFixed(0)}%`, "Survival, institutions, trust, density, hunger, deaths, and excess hierarchy."],
  ].map(([metric, value, meaning]) => ({ metric, value, meaning }));
}
