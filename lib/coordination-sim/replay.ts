export type ReplayStage =
  | "nodes"
  | "edges"
  | "coordination"
  | "hierarchy"
  | "civilisation"
  | "distributed_intelligence";

export type ReplayAgentSnapshot = {
  id: string;
  x: number;
  y: number;
  role: string;
  alive: boolean;
  centrality: number;
};

export type ReplayEdgeSnapshot = {
  from: string;
  to: string;
  strength: number;
};

export type ReplayKpis = {
  survivalRate: number;
  networkDensity: number;
  hierarchyIndex: number;
  distributionIndex: number;
  collectiveIntelligence: number;
  civilisationStability: number;
};

export type ReplaySnapshot = {
  t: number;
  stage: ReplayStage;
  agents: ReplayAgentSnapshot[];
  edges: ReplayEdgeSnapshot[];
  kpis: ReplayKpis;
};

export type ReplayRun = {
  runId: string;
  seed: string;
  simulatorVersion: string;
  scenario: string;
  createdAt: string;
  timeline: ReplaySnapshot[];
  report: {
    title: string;
    summary: string;
    sections: Array<{ heading: string; body: string }>;
  };
};

const STAGES: ReplayStage[] = [
  "nodes",
  "edges",
  "coordination",
  "hierarchy",
  "civilisation",
  "distributed_intelligence",
];

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
}

function safeRunId(runId: string): string | null {
  const trimmed = decodeURIComponent(runId || "").trim();
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(trimmed)) return null;
  return trimmed;
}

export async function getPublicReplayRun(runId: string): Promise<ReplayRun | null> {
  const safe = safeRunId(runId);
  if (!safe) return null;

  // V1 public replay is deterministic and read-only. If a future approved endpoint
  // is available, this function can swap the generated fixture for a fetch without
  // changing the route or leaking private simulator state.
  return generateDeterministicReplay(safe);
}

export function generateDeterministicReplay(runId: string): ReplayRun {
  const seed = `first-coordination:${runId}`;
  const rand = mulberry32(hashSeed(seed));
  const agentCount = 9 + Math.floor(rand() * 8);
  const baseAgents = Array.from({ length: agentCount }, (_, i) => ({
    id: `node-${i + 1}`,
    x: 8 + rand() * 84,
    y: 12 + rand() * 76,
  }));

  const timeline: ReplaySnapshot[] = STAGES.map((stage, index) => {
    const progress = index / (STAGES.length - 1);
    const hierarchyWave = stage === "hierarchy" || stage === "civilisation" ? 1 : stage === "distributed_intelligence" ? 0.34 : progress * 0.42;
    const distributionWave = stage === "distributed_intelligence" ? 0.9 : progress * 0.52;
    const agents = baseAgents.map((agent, agentIndex) => {
      const leaderPull = hierarchyWave * (agentIndex === 0 ? 18 : -2);
      const meshSpread = distributionWave * Math.sin(agentIndex * 1.7) * 5;
      return {
        id: agent.id,
        x: clamp(agent.x + leaderPull + meshSpread, 4, 96),
        y: clamp(agent.y + distributionWave * Math.cos(agentIndex * 1.2) * 7, 4, 96),
        role:
          index < 1
            ? "isolated"
            : index < 2
              ? "forager"
              : index < 3
                ? agentIndex === 0
                  ? "coordinator"
                  : "follower"
                : index < 5
                  ? agentIndex === 0
                    ? "institutional_node"
                    : agentIndex % 3 === 0
                      ? "builder"
                      : "follower"
                  : agentIndex % 4 === 0
                    ? "scout"
                    : "builder",
        alive: !(stage === "hierarchy" && agentIndex === agentCount - 1),
        centrality: clamp((agentIndex === 0 ? hierarchyWave * 92 : distributionWave * 48 + rand() * 10), 0, 100),
      };
    });

    const edges: ReplayEdgeSnapshot[] = [];
    for (let i = 0; i < agentCount; i += 1) {
      for (let j = i + 1; j < agentCount; j += 1) {
        const leaderEdge = i === 0 && progress > 0.25 && rand() < 0.78 * hierarchyWave;
        const meshEdge = progress > 0.12 && rand() < distributionWave * 0.55;
        if (leaderEdge || meshEdge) {
          edges.push({ from: `node-${i + 1}`, to: `node-${j + 1}`, strength: clamp(35 + rand() * 65) });
        }
      }
    }

    const possibleEdges = (agentCount * (agentCount - 1)) / 2;
    const density = possibleEdges ? (edges.length / possibleEdges) * 100 : 0;
    const hierarchyIndex = clamp(hierarchyWave * 86 - distributionWave * 24);
    const distributionIndex = clamp(density * 0.8 + distributionWave * 45 - hierarchyIndex * 0.28);
    const survivalRate = clamp(100 - (stage === "hierarchy" ? 8 : 0) + distributionWave * 4);

    return {
      t: index * 12,
      stage,
      agents,
      edges,
      kpis: {
        survivalRate,
        networkDensity: clamp(density),
        hierarchyIndex,
        distributionIndex,
        collectiveIntelligence: clamp(18 + distributionIndex * 0.55 + density * 0.25 + survivalRate * 0.16),
        civilisationStability: clamp(20 + survivalRate * 0.32 + distributionIndex * 0.36 - hierarchyIndex * 0.14),
      },
    };
  });

  return {
    runId,
    seed,
    simulatorVersion: "first-coordination-v1",
    scenario: "Public replay: The Great Inversion arc",
    createdAt: new Date(0).toISOString(),
    timeline,
    report: {
      title: "From isolated nodes to distributed intelligence",
      summary:
        "This replay is a privacy-safe deterministic reconstruction. It shows how communication creates edges, edges move information, hierarchy concentrates coordination, and distributed cognition reduces dependency on any single node.",
      sections: [
        {
          heading: "What changed",
          body: "Early nodes survive alone. Edges appear as trust and communication increase. Centrality rises around a coordinator, then the mesh widens as tools and shared memory distribute intelligence.",
        },
        {
          heading: "KPI deltas",
          body: "The important comparison is hierarchy versus distribution: a pyramid is efficient but brittle, while a dense peer mesh improves resilience when no single node controls the map.",
        },
        {
          heading: "Privacy note",
          body: "The replay contains only seed, version, stage snapshots, aggregate metrics, and educational report text. It does not require authentication, personal data, or private workspace state.",
        },
      ],
    },
  };
}

export function privacySafeReplayExport(run: ReplayRun): ReplayRun {
  return JSON.parse(JSON.stringify(run)) as ReplayRun;
}
