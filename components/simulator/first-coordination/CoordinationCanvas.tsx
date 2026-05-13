"use client";

import { useEffect, useRef, useState } from "react";
import type { Edge, SimulationState } from "@/lib/coordination-sim/types";

type Props = {
  state: SimulationState;
  paused: boolean;
  overlays: Record<"edges" | "memory" | "danger" | "roles" | "hierarchy" | "distributionMesh", boolean>;
  selectedAgentId?: string;
  onSelectAgent: (id: string | undefined) => void;
  onHoverEdge: (edge: Edge | undefined) => void;
  onResizeWorld: (size: { width: number; height: number }) => void;
};

export function CoordinationCanvas({ state, paused, overlays, selectedAgentId, onSelectAgent, onHoverEdge, onResizeWorld }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 960, height: 560 });

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const update = () => {
      const rect = wrapper.getBoundingClientRect();
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(320, Math.floor(Math.min(620, Math.max(360, rect.width * 0.58))));
      setCanvasSize({ width, height });
      onResizeWorld({ width, height });
    };
    update();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : undefined;
    observer?.observe(wrapper);
    window.addEventListener("resize", update);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [onResizeWorld]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(canvasSize.width * dpr);
    canvas.height = Math.floor(canvasSize.height * dpr);
    canvas.style.width = `${canvasSize.width}px`;
    canvas.style.height = `${canvasSize.height}px`;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    render(ctx, state, canvasSize, overlays, selectedAgentId, paused);
  }, [canvasSize, overlays, paused, selectedAgentId, state]);

  const pointerToWorld = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  return (
    <div ref={wrapperRef} className="relative overflow-hidden rounded-3xl border border-border/70 bg-card/70 shadow-2xl shadow-primary/10">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Canvas simulation of agents forming communication edges, hierarchy, institutions, and a distributed intelligence mesh."
        className="block max-w-full touch-manipulation"
        onPointerDown={(event) => {
          try {
            const point = pointerToWorld(event);
            const agent = state.agents.find((candidate) => Math.hypot(candidate.position.x - point.x, candidate.position.y - point.y) < 16);
            onSelectAgent(agent?.id);
          } catch {
            onSelectAgent(undefined);
          }
        }}
        onPointerMove={(event) => {
          try {
            const point = pointerToWorld(event);
            const edge = state.edges.find((candidate) => {
              const a = state.agents.find((node) => node.id === candidate.a);
              const b = state.agents.find((node) => node.id === candidate.b);
              if (!a || !b) return false;
              return distanceToSegment(point, a.position, b.position) < 7;
            });
            onHoverEdge(edge);
          } catch {
            onHoverEdge(undefined);
          }
        }}
        onPointerLeave={() => onHoverEdge(undefined)}
      />
      {paused ? <div className="absolute right-4 top-4 rounded-full border border-border bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">Paused</div> : null}
    </div>
  );
}

function render(ctx: CanvasRenderingContext2D, state: SimulationState, size: { width: number; height: number }, overlays: Props["overlays"], selectedAgentId?: string, paused?: boolean) {
  const gradient = ctx.createRadialGradient(size.width * 0.5, size.height * 0.35, 20, size.width * 0.5, size.height * 0.5, size.width * 0.8);
  gradient.addColorStop(0, "hsl(var(--card))");
  gradient.addColorStop(1, "hsl(var(--background))");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size.width, size.height);

  for (const resource of state.resources) {
    if (resource.amount <= 0) continue;
    ctx.beginPath();
    ctx.fillStyle = "hsl(var(--primary) / 0.75)";
    ctx.shadowColor = "hsl(var(--primary))";
    ctx.shadowBlur = 14;
    ctx.arc(resource.position.x, resource.position.y, 3 + Math.min(7, resource.amount / 12), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  if (overlays.danger) {
    for (const danger of state.dangerZones) {
      ctx.beginPath();
      ctx.fillStyle = "hsl(var(--destructive) / 0.16)";
      ctx.strokeStyle = "hsl(var(--destructive) / 0.55)";
      ctx.lineWidth = 1.5;
      ctx.arc(danger.position.x, danger.position.y, danger.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  for (const shelter of state.shelters) {
    ctx.beginPath();
    ctx.strokeStyle = "hsl(var(--primary) / 0.35)";
    ctx.fillStyle = "hsl(var(--primary) / 0.08)";
    ctx.lineWidth = 1;
    ctx.arc(shelter.position.x, shelter.position.y, shelter.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (overlays.edges || overlays.distributionMesh || overlays.hierarchy) {
    for (const edge of state.edges) {
      const a = state.agents.find((node) => node.id === edge.a);
      const b = state.agents.find((node) => node.id === edge.b);
      if (!a || !b || !a.alive || !b.alive) continue;
      ctx.beginPath();
      const alpha = overlays.distributionMesh ? 0.18 + edge.strength * 0.35 : 0.12 + edge.strength * 0.45;
      ctx.strokeStyle = overlays.hierarchy && (a.role === "coordinator" || b.role === "coordinator") ? "hsl(var(--primary) / 0.72)" : `hsl(var(--accent) / ${alpha})`;
      ctx.lineWidth = 0.8 + edge.strength * 2.2;
      ctx.moveTo(a.position.x, a.position.y);
      ctx.lineTo(b.position.x, b.position.y);
      ctx.stroke();
    }
  }

  for (const agent of state.agents) {
    const selected = agent.id === selectedAgentId;
    const radius = selected ? 9 : agent.alive ? 6 : 4;
    ctx.beginPath();
    ctx.shadowColor = agent.alive ? "hsl(var(--foreground))" : "hsl(var(--muted-foreground))";
    ctx.shadowBlur = agent.alive ? 12 : 2;
    ctx.fillStyle = agent.alive ? roleColor(agent.role) : "hsl(var(--muted-foreground) / 0.45)";
    ctx.arc(agent.position.x, agent.position.y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = "hsl(var(--primary))";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (overlays.memory && agent.alive) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "hsl(var(--accent) / 0.22)";
      ctx.beginPath();
      ctx.arc(agent.position.x, agent.position.y, 16 + agent.memory.length * 1.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (overlays.roles && agent.alive) {
      ctx.shadowBlur = 0;
      ctx.fillStyle = "hsl(var(--muted-foreground))";
      ctx.font = "11px ui-sans-serif, system-ui";
      ctx.fillText(agent.role.replace("institutional_node", "institution"), agent.position.x + 9, agent.position.y - 9);
    }
  }
  ctx.shadowBlur = 0;
  if (paused) {
    ctx.fillStyle = "hsl(var(--background) / 0.18)";
    ctx.fillRect(0, 0, size.width, size.height);
  }
}

function roleColor(role: string) {
  if (role === "coordinator" || role === "institutional_node") return "hsl(var(--primary))";
  if (role === "scout") return "hsl(var(--accent))";
  if (role === "elder" || role === "builder") return "hsl(var(--secondary-foreground))";
  return "hsl(var(--foreground))";
}

function distanceToSegment(p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) {
  const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  if (l2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2));
  return Math.hypot(p.x - (a.x + t * (b.x - a.x)), p.y - (a.y + t * (b.y - a.y)));
}
