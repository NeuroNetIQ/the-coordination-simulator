'use client';

import { useMemo } from 'react';
import { STAGE_LABELS, type StageId } from '../simulation/validation';
import type { SelectedEntity } from '../simulation/evidence';

export interface NetworkNode {
  id: string;
  label: string;
  x: number;
  y: number;
  role: 'primitive' | 'coordinator' | 'institution' | 'sensor' | 'builder';
  visible?: boolean;
  centrality?: number;
}

export interface NetworkEdge {
  id: string;
  source: string;
  target: string;
  strength: number;
  kind: 'memory' | 'trust' | 'command' | 'redundant';
}

interface ReactFlowNetworkPanelProps {
  stage: StageId;
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  onSelect: (entity: SelectedEntity) => void;
}

function nodeClass(role: NetworkNode['role']): string {
  if (role === 'coordinator') return 'fill-amber-200 stroke-amber-50';
  if (role === 'institution') return 'fill-violet-200 stroke-violet-50';
  if (role === 'sensor') return 'fill-cyan-200 stroke-cyan-50';
  if (role === 'builder') return 'fill-emerald-200 stroke-emerald-50';
  return 'fill-white stroke-cyan-100';
}

function edgeClass(kind: NetworkEdge['kind']): string {
  if (kind === 'command') return 'stroke-amber-300';
  if (kind === 'redundant') return 'stroke-emerald-300';
  if (kind === 'memory') return 'stroke-cyan-300';
  return 'stroke-blue-300';
}

export function ReactFlowNetworkPanel({ stage, nodes, edges, onSelect }: ReactFlowNetworkPanelProps) {
  const visibleNodes = useMemo(() => nodes.filter((node) => node.visible !== false), [nodes]);
  const nodeMap = useMemo(() => new Map(visibleNodes.map((node) => [node.id, node])), [visibleNodes]);
  const visibleEdges = useMemo(() => edges.filter((edge) => nodeMap.has(edge.source) && nodeMap.has(edge.target)), [edges, nodeMap]);
  const showClusters = stage === 'coordination' || stage === 'hierarchy' || stage === 'civilisation' || stage === 'distributed_intelligence';
  const showCivilisation = stage === 'civilisation' || stage === 'distributed_intelligence';
  const showMesh = stage === 'distributed_intelligence';

  return (
    <section className="rounded-3xl border border-cyan-200/20 bg-[radial-gradient(circle_at_center,rgba(8,47,73,0.55),rgba(2,6,23,0.95))] p-4 shadow-2xl shadow-cyan-950/40" aria-labelledby="network-panel-title">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-cyan-100/70">Network workbench</p>
          <h2 id="network-panel-title" className="text-xl font-semibold text-white">{STAGE_LABELS[stage]}</h2>
        </div>
        <p className="max-w-sm text-right text-sm text-slate-300">Keyboard users can inspect the graph with the list below the visual panel.</p>
      </div>
      <svg viewBox="0 0 900 520" role="img" aria-label={`Graph visualization for ${STAGE_LABELS[stage]}`} className="h-[420px] w-full rounded-2xl bg-slate-950/70">
        <defs>
          <filter id="glow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        {showClusters ? <ellipse cx="450" cy="255" rx="285" ry="155" className="fill-cyan-300/5 stroke-cyan-300/25" strokeDasharray="8 10" /> : null}
        {showCivilisation ? <rect x="210" y="355" width="480" height="82" rx="18" className="fill-violet-300/8 stroke-violet-200/30" /> : null}
        {showMesh ? <path d="M160 120 C300 50 600 60 740 130 M150 380 C330 470 580 470 750 370" className="fill-none stroke-emerald-300/35" strokeWidth="2" strokeDasharray="5 8" /> : null}
        {visibleEdges.map((edge) => {
          const source = nodeMap.get(edge.source)!;
          const target = nodeMap.get(edge.target)!;
          return (
            <g key={edge.id}>
              <line x1={source.x} y1={source.y} x2={target.x} y2={target.y} className={`${edgeClass(edge.kind)} opacity-70`} strokeWidth={1 + Math.max(0, Math.min(1, edge.strength)) * 4} />
              <title>{`${source.label} to ${target.label}: ${edge.kind}, strength ${Math.round(edge.strength * 100)} percent`}</title>
            </g>
          );
        })}
        {visibleNodes.map((node) => (
          <g key={node.id} role="button" tabIndex={0} onClick={() => onSelect({ kind: node.role === 'institution' ? 'civilisation' : 'node', id: node.id, label: node.label, stage, metrics: { role: node.role, centrality: Math.round((node.centrality ?? 0) * 100) } })} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') onSelect({ kind: 'node', id: node.id, label: node.label, stage, metrics: { role: node.role, centrality: Math.round((node.centrality ?? 0) * 100) } }); }} className="cursor-pointer outline-none">
            <circle cx={node.x} cy={node.y} r={node.role === 'institution' ? 18 : 12 + Math.max(0, Math.min(1, node.centrality ?? 0)) * 10} className={nodeClass(node.role)} strokeWidth="2" filter="url(#glow)" />
            <text x={node.x} y={node.y + 32} textAnchor="middle" className="fill-slate-100 text-[12px]">{node.label}</text>
          </g>
        ))}
      </svg>
      <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2" aria-label="Keyboard navigable graph summary">
        {visibleNodes.map((node) => (
          <button key={node.id} type="button" onClick={() => onSelect({ kind: 'node', id: node.id, label: node.label, stage, metrics: { role: node.role, centrality: Math.round((node.centrality ?? 0) * 100) } })} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left text-sm text-slate-200 outline-none hover:bg-white/[0.07] focus-visible:ring-2 focus-visible:ring-amber-300">
            {node.label}: {node.role}, centrality {Math.round((node.centrality ?? 0) * 100)}%
          </button>
        ))}
      </div>
    </section>
  );
}
