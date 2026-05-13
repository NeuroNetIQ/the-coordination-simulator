import type { CoordinationMode, SimulationSettings } from './types';
import { defaultSettings, normalizeSettings } from './engine';

export interface ScenarioPreset {
  id: string;
  label: string;
  seed: string;
  mode: CoordinationMode;
  description: string;
  settings: SimulationSettings;
}

export const scenarioPresets: ScenarioPreset[] = [
  {
    id: 'three-isolated-nodes',
    label: 'Three Isolated Nodes',
    seed: 'three-isolated-nodes',
    mode: 'centralized',
    description: 'Three primitives begin with scarce trust and almost no edges, making isolation visible.',
    settings: normalizeSettings({ ...defaultSettings, population: 3, resourceAbundance: 0.45, dangerLevel: 0.25, communicationRange: 0.12, trust: 0.12, memoryDepth: 4, leadershipBias: 0.1, cooperationBias: 0.15, centralisation: 0.15, decentralisationPressure: 0.05, aiToolAccess: 0.02 }),
  },
  {
    id: 'the-first-leader',
    label: 'The First Leader',
    seed: 'the-first-leader',
    mode: 'centralized',
    description: 'One node becomes valuable because it routes discoveries and survival information.',
    settings: normalizeSettings({ ...defaultSettings, population: 15, resourceAbundance: 0.55, dangerLevel: 0.28, communicationRange: 0.42, trust: 0.44, memoryDepth: 8, leadershipBias: 0.78, cooperationBias: 0.45, centralisation: 0.78, decentralisationPressure: 0.12, aiToolAccess: 0.04 }),
  },
  {
    id: 'the-pyramid-rises',
    label: 'The Pyramid Rises',
    seed: 'the-pyramid-rises',
    mode: 'hierarchical',
    description: 'High centralisation turns routing advantage into levels, dependency, and authority.',
    settings: normalizeSettings({ ...defaultSettings, population: 26, resourceAbundance: 0.58, dangerLevel: 0.38, communicationRange: 0.5, trust: 0.55, memoryDepth: 12, leadershipBias: 0.88, cooperationBias: 0.58, centralisation: 0.9, decentralisationPressure: 0.18, aiToolAccess: 0.08 }),
  },
  {
    id: 'trust-collapse',
    label: 'Trust Collapse',
    seed: 'trust-collapse',
    mode: 'hierarchical',
    description: 'Scarcity, danger, disrupted edges, and low trust fragment the graph.',
    settings: normalizeSettings({ ...defaultSettings, population: 24, resourceAbundance: 0.24, dangerLevel: 0.82, communicationRange: 0.34, trust: 0.18, memoryDepth: 6, leadershipBias: 0.48, cooperationBias: 0.2, centralisation: 0.62, failurePressure: 0.7, edgeDisruption: 0.42, nodeLoss: 0.18 }),
  },
  {
    id: 'distributed-tribe',
    label: 'Distributed Tribe',
    seed: 'distributed-tribe',
    mode: 'distributed',
    description: 'Trust and cooperation create a resilient mesh with lower dominance.',
    settings: normalizeSettings({ ...defaultSettings, population: 28, resourceAbundance: 0.7, dangerLevel: 0.4, communicationRange: 0.7, trust: 0.72, memoryDepth: 15, leadershipBias: 0.25, cooperationBias: 0.78, centralisation: 0.22, decentralisationPressure: 0.72, aiToolAccess: 0.32 }),
  },
  {
    id: 'great-inversion',
    label: 'The Great Inversion',
    seed: 'great-inversion',
    mode: 'distributed',
    description: 'High tool access, communication, trust, and decentralisation reduce dependency on concentrated intelligence.',
    settings: normalizeSettings({ ...defaultSettings, population: 36, resourceAbundance: 0.68, dangerLevel: 0.55, communicationRange: 0.86, trust: 0.82, memoryDepth: 24, intelligenceVariance: 0.42, leadershipBias: 0.28, cooperationBias: 0.86, centralisation: 0.18, decentralisationPressure: 0.92, aiToolAccess: 0.9, failurePressure: 0.42, edgeDisruption: 0.15, communicationDelay: 0.08 }),
  },
];
