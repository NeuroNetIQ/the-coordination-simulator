export type CoordinationStageId =
  | 'nodes'
  | 'edges'
  | 'coordination'
  | 'hierarchy'
  | 'civilisation'
  | 'distributed_intelligence';

export interface StageExplanation {
  id: CoordinationStageId;
  title: string;
  shortLabel: string;
  caption: string;
  transition: string;
  definition: string;
  strengths: string;
  limits: string;
  callouts: string[];
}

export const stageExplanations: readonly StageExplanation[] = [
  {
    id: 'nodes',
    title: 'Stage 1 — Isolated Nodes',
    shortLabel: 'Nodes',
    caption:
      'Each glowing point is a living agent trying to survive with only its own memory. At this stage, knowledge is local and fragile.',
    transition:
      'The next shift begins when two agents come close enough, trust enough, and exchange a useful signal. A relationship becomes an edge.',
    definition:
      'A node is the smallest meaningful unit in the simulation: one agent with hunger, energy, memory, trust, and a limited view of the world.',
    strengths:
      'Isolation is simple and independent. No agent must wait for permission from another.',
    limits:
      'Isolation wastes discoveries. One agent may find food while another starves nearby because information cannot travel.',
    callouts: [
      'Watch for agents discovering food or danger alone.',
      'A lone discovery helps one node, but it does not yet help the group.',
      'Low trust or short communication range keeps the world fragmented.'
    ]
  },
  {
    id: 'edges',
    title: 'Stage 2 — Edges Form',
    shortLabel: 'Edges',
    caption:
      'Lines appear when agents communicate. An edge means information can move between two nodes instead of remaining trapped inside one memory.',
    transition:
      'When several edges persist, the network stops being a set of isolated lives and starts becoming a coordination system.',
    definition:
      'An edge is a relationship channel. It can carry remembered food, remembered danger, and changes in trust.',
    strengths:
      'Edges let useful discoveries spread faster than individual movement.',
    limits:
      'Edges can decay. Distance, danger, scarcity, and falling trust can break the channel.',
    callouts: [
      'Cyan lines show active communication paths.',
      'Stronger relationships carry memory more reliably.',
      'Edges are not automatically good; bad information and panic can travel too.'
    ]
  },
  {
    id: 'coordination',
    title: 'Stage 3 — Coordination Emerges',
    shortLabel: 'Coordination',
    caption:
      'Agents begin acting on shared knowledge. They move toward known resources, avoid known danger, and conserve energy through cooperation.',
    transition:
      'If one agent repeatedly gathers or routes the most useful information, the network may begin to depend on that centre.',
    definition:
      'Coordination means the group uses relationships to make individual survival decisions more effective than isolated action.',
    strengths:
      'Coordination improves survival by turning private discoveries into group advantage.',
    limits:
      'Coordination requires trust and communication capacity. Under heavy danger or scarcity, the network can still fragment.',
    callouts: [
      'Shared memory should raise survival and lower wasted movement.',
      'Network density shows how connected the living group has become.',
      'Collective intelligence rises when many agents can use discoveries, not just collect them.'
    ]
  },
  {
    id: 'hierarchy',
    title: 'Stage 4 — Hierarchy Concentrates',
    shortLabel: 'Hierarchy',
    caption:
      'A coordinator becomes central when many paths route through one node. The group gains focus, but dependency also rises.',
    transition:
      'If central coordination remains stable long enough, roles and repeated practices can harden into institutions.',
    definition:
      'Hierarchy is centrality made durable: one node or role controls an unusually large share of information flow.',
    strengths:
      'Hierarchy can accelerate decisions, preserve scarce knowledge, and focus action during danger.',
    limits:
      'Hierarchy creates a bottleneck. If the central node fails, withholds information, or is overwhelmed, the group becomes fragile.',
    callouts: [
      'The Hierarchy Index measures how much the network depends on the most connected node.',
      'A high coordinator centrality can be useful in crisis and risky over time.',
      'Hierarchy is shown as a tradeoff, not as purely good or bad.'
    ]
  },
  {
    id: 'civilisation',
    title: 'Stage 5 — Civilisation Accumulates',
    shortLabel: 'Civilisation',
    caption:
      'Stable coordination leaves traces: roles, shelters, builders, elders, and institutional nodes. Survival becomes organized across time.',
    transition:
      'The inversion begins when tools, trust, memory, and communication let intelligence spread through the mesh instead of remaining concentrated at the top.',
    definition:
      'Civilisation is accumulated coordination: repeated relationships and roles that outlast a single moment of survival.',
    strengths:
      'Institutions can store knowledge, reduce repeated discovery costs, and protect the group against short shocks.',
    limits:
      'Institutions can become rigid. If they depend too heavily on a narrow centre, they may resist adaptation or fail under disruption.',
    callouts: [
      'Institution count marks durable coordination structures.',
      'Civilisation stability balances survival, trust, energy, memory, distribution, and danger pressure.',
      'The strongest system is not always the most centralized one.'
    ]
  },
  {
    id: 'distributed_intelligence',
    title: 'Stage 6 — The Distributed Inversion',
    shortLabel: 'Distributed Intelligence',
    caption:
      'Intelligence spreads across the network. Many agents can discover, remember, interpret, and respond without waiting for one dominant centre.',
    transition:
      'The mesh does not erase coordination. It changes where intelligence lives: less in a single peak, more in the shared field.',
    definition:
      'Distributed intelligence means problem-solving capacity is held by many connected nodes rather than concentrated in one authority point.',
    strengths:
      'Distributed cognition improves resilience, parallel discovery, and peer-to-peer adaptation under danger.',
    limits:
      'A mesh still needs trust, communication, and shared standards. Without them, decentralisation can become noise or fragmentation.',
    callouts: [
      'The Distribution Index compares mesh strength against central dependency.',
      'High tool access is simulated locally as better discovery and sharing, not as an external AI service.',
      'The key comparison is pyramid versus mesh: Hierarchy Index against Distribution Index.'
    ]
  }
] as const;

export const thesisCopy = {
  whatYouAreWatchingTitle: 'What You Are Watching',
  whatYouAreWatching:
    'Primitive agents begin as isolated survival nodes. They search for food, avoid danger, remember discoveries, and communicate when trust and distance allow it. Communication creates edges. Edges move information. Information improves survival. Repeated coordination creates roles, leaders, and institutions. When intelligence spreads broadly through the network, dependence on concentrated authority begins to fall.',
  thesisTitle: 'The Thesis',
  thesis:
    'Civilisation begins when nodes form edges and edges become coordination. Hierarchy appears when one node controls an unusually large share of the information flow. That concentration can help a group act quickly, but it can also create fragility. Distributed cognition begins the inversion: intelligence moves from a single peak into a resilient mesh of agents, memories, tools, and trust.',
  hierarchyVsDistribution:
    'Read the Hierarchy Index and Distribution Index together. A rising hierarchy score means the network is becoming pyramid-like. A rising distribution score means useful knowledge is spreading through a mesh without one dominant bottleneck.',
  neutralTradeoff:
    'No stage is treated as purely good or bad. Isolation protects independence but wastes discovery. Hierarchy creates focus but adds dependency. Institutions preserve coordination but may become rigid. Distributed intelligence improves resilience but requires trust and shared communication.'
} as const;

export const conceptDefinitions = {
  centrality:
    'Centrality means one agent sits on many of the communication paths. High centrality can make that agent influential because information repeatedly passes through it.',
  hierarchy:
    'Hierarchy means centrality has become a pattern of authority or dependency. The group starts relying on a coordinator or institution to route decisions.',
  resilience:
    'Resilience means the group can keep functioning when food is scarce, danger rises, or one agent fails.',
  distributedIntelligence:
    'Distributed intelligence means many agents hold and exchange useful knowledge, so problem solving is shared across the network.',
  institution:
    'An institution is a durable coordination structure: a repeated role, shelter, rule, or memory hub that helps the group act across time.',
  fragmentation:
    'Fragmentation means the network breaks into weak or isolated pieces. Information stops travelling, and survival becomes local again.'
} as const;

export function getStageExplanation(stage: CoordinationStageId): StageExplanation {
  return stageExplanations.find((entry) => entry.id === stage) ?? stageExplanations[0];
}

export interface MetricHelper {
  label: string;
  helper: string;
}

export const metricHelpers: Record<string, MetricHelper> = {
  survivalRate: {
    label: 'Survival Rate',
    helper: 'The share of original agents still alive. Dead agents no longer move, eat, or communicate.'
  },
  averageHunger: {
    label: 'Average Hunger',
    helper: 'The average need level among living agents. Lower hunger usually means coordination is finding food.'
  },
  averageTrust: {
    label: 'Average Trust',
    helper: 'How willing the living network is to share information. Trust supports edges and memory exchange.'
  },
  communicationEdges: {
    label: 'Communication Edges',
    helper: 'Active relationship links between living agents. Edges are the channels where information moves.'
  },
  networkDensity: {
    label: 'Network Density',
    helper: 'Actual living edges divided by all possible living edges. Returns zero when fewer than two agents survive.'
  },
  hierarchyIndex: {
    label: 'Hierarchy Index',
    helper: 'A centrality dominance score. High values mean one node controls a large share of communication paths.'
  },
  distributionIndex: {
    label: 'Distribution Index',
    helper: 'A mesh strength score. It rises when trust and density are high but central dominance is low.'
  },
  coordinatorCentrality: {
    label: 'Coordinator Centrality',
    helper: 'How connected the most central coordinator is compared with the largest possible number of living links.'
  },
  collectiveIntelligence: {
    label: 'Collective Intelligence',
    helper: 'An educational score combining survival, shared memory, density, energy, discoveries, and tool access.'
  },
  institutionCount: {
    label: 'Institutions',
    helper: 'Durable coordination structures such as builders, elders, shelters, or institutional nodes.'
  },
  civilisationStability: {
    label: 'Civilisation Stability',
    helper: 'A bounded score for whether coordination is durable under hunger, danger, fragmentation, and dependency.'
  }
};
