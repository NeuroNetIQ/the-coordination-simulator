import { DEFAULT_GUIDED_PARAMETERS, type SimulatorParameters } from "./constants";
import type { Preset } from "./types";

const preset = (id: string, label: string, description: string, parameters: Partial<SimulatorParameters>): Preset => ({
  id,
  label,
  description,
  parameters: { ...DEFAULT_GUIDED_PARAMETERS, ...parameters, seed: parameters.seed ?? id },
});

export const SCENARIO_PRESETS: Preset[] = [
  preset("three-isolated-nodes", "Three Isolated Nodes", "Three nodes begin almost alone: scarce edges, fragile memory, and slow survival learning.", {
    nodeCount: 3, connectivity: 4, trust: 22, centralisation: 8, communicationSpeed: 20, failurePressure: 34, resourceAbundance: 48, dangerLevel: 28, communicationRange: 46, memoryDepth: 5, leadershipBias: 8, cooperationBias: 18, decentralisationPressure: 8, aiToolAccess: 0, comparisonMode: "distributed",
  }),
  preset("the-first-leader", "The First Leader", "One useful memory-holder becomes a coordinator because information improves group survival.", {
    nodeCount: 14, connectivity: 34, trust: 52, centralisation: 60, communicationSpeed: 48, failurePressure: 38, resourceAbundance: 52, dangerLevel: 32, communicationRange: 112, memoryDepth: 9, leadershipBias: 72, cooperationBias: 45, decentralisationPressure: 12, aiToolAccess: 4, comparisonMode: "hierarchical",
  }),
  preset("the-pyramid-rises", "The Pyramid Rises", "High leadership bias and concentrated communication make hierarchy dependency visible.", {
    nodeCount: 26, connectivity: 44, trust: 54, centralisation: 82, communicationSpeed: 55, failurePressure: 46, resourceAbundance: 54, dangerLevel: 42, communicationRange: 130, memoryDepth: 12, leadershipBias: 88, cooperationBias: 44, decentralisationPressure: 4, aiToolAccess: 6, comparisonMode: "hierarchical",
  }),
  preset("trust-collapse", "Trust Collapse", "Danger and low trust fragment the network; edges decay and survival becomes local again.", {
    nodeCount: 22, connectivity: 18, trust: 12, centralisation: 34, communicationSpeed: 28, failurePressure: 74, resourceAbundance: 32, dangerLevel: 78, communicationRange: 80, memoryDepth: 6, leadershipBias: 42, cooperationBias: 10, decentralisationPressure: 12, aiToolAccess: 0, comparisonMode: "centralized",
  }),
  preset("distributed-tribe", "Distributed Tribe", "Trust and cooperation create a dense peer mesh with lower dominance.", {
    nodeCount: 30, connectivity: 72, trust: 76, centralisation: 26, communicationSpeed: 70, failurePressure: 40, resourceAbundance: 62, dangerLevel: 36, communicationRange: 150, memoryDepth: 15, leadershipBias: 28, cooperationBias: 82, decentralisationPressure: 72, aiToolAccess: 36, comparisonMode: "distributed",
  }),
  preset("the-great-inversion", "The Great Inversion", "Tools, trust, and decentralisation spread intelligence broadly, reducing dependency on a single center.", {
    nodeCount: 34, connectivity: 82, trust: 84, centralisation: 18, communicationSpeed: 86, failurePressure: 54, resourceAbundance: 58, dangerLevel: 52, communicationRange: 178, memoryDepth: 20, leadershipBias: 22, cooperationBias: 88, decentralisationPressure: 92, aiToolAccess: 92, comparisonMode: "distributed",
  }),
];

export const getPreset = (id: string) => SCENARIO_PRESETS.find((presetItem) => presetItem.id === id) ?? SCENARIO_PRESETS[0];
