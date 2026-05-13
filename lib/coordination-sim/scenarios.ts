import { DEFAULT_SETTINGS, ScenarioPreset, SimSettings, clampSettings } from './types';

function preset(id: string, label: string, seed: string, settings: Partial<SimSettings>, summary: string): ScenarioPreset {
  return { id, label, seed, settings: clampSettings({ ...DEFAULT_SETTINGS, ...settings }), summary };
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  preset('three-isolated-nodes', 'Three Isolated Nodes', 'three-isolated-nodes', {
    population: 3,
    resourceAbundance: 44,
    dangerLevel: 20,
    communicationRange: 55,
    trust: 22,
    memoryDepth: 4,
    leadershipBias: 12,
    cooperationBias: 15,
    decentralisationPressure: 10,
    aiToolAccess: 0,
    communicationSpeed: 24,
    centralisation: 10,
  }, 'Three agents mostly survive alone. Edges are rare, so knowledge does not travel far.'),
  preset('first-leader', 'The First Leader', 'first-leader', {
    population: 12,
    resourceAbundance: 50,
    dangerLevel: 28,
    communicationRange: 120,
    trust: 52,
    memoryDepth: 8,
    leadershipBias: 72,
    cooperationBias: 48,
    centralisation: 72,
    communicationSpeed: 52,
  }, 'One informed node becomes useful. Followers route through it because it reduces uncertainty.'),
  preset('pyramid-rises', 'The Pyramid Rises', 'pyramid-rises', {
    population: 24,
    resourceAbundance: 42,
    dangerLevel: 36,
    communicationRange: 150,
    trust: 60,
    memoryDepth: 10,
    leadershipBias: 90,
    cooperationBias: 50,
    centralisation: 88,
    failurePressure: 34,
  }, 'Coordination scales, but the network begins to rely on a concentrated information hub.'),
  preset('trust-collapse', 'Trust Collapse', 'trust-collapse', {
    population: 26,
    resourceAbundance: 30,
    dangerLevel: 65,
    communicationRange: 105,
    trust: 18,
    memoryDepth: 5,
    leadershipBias: 45,
    cooperationBias: 14,
    centralisation: 55,
    failurePressure: 76,
  }, 'Scarcity and danger break relationships. Paths are disrupted and clusters fragment.'),
  preset('distributed-tribe', 'Distributed Tribe', 'distributed-tribe', {
    population: 30,
    resourceAbundance: 68,
    dangerLevel: 34,
    communicationRange: 170,
    trust: 78,
    memoryDepth: 14,
    leadershipBias: 26,
    cooperationBias: 82,
    decentralisationPressure: 72,
    aiToolAccess: 35,
    centralisation: 18,
    communicationSpeed: 76,
  }, 'Many peers share memory. Coordination improves without a single dominant coordinator.'),
  preset('great-inversion', 'The Great Inversion', 'great-inversion', {
    population: 38,
    resourceAbundance: 70,
    dangerLevel: 50,
    communicationRange: 210,
    trust: 86,
    memoryDepth: 20,
    intelligenceVariance: 48,
    leadershipBias: 18,
    cooperationBias: 90,
    decentralisationPressure: 92,
    aiToolAccess: 92,
    communicationSpeed: 90,
    failurePressure: 42,
    centralisation: 8,
  }, 'Tools and trust spread cognition through the mesh. The group becomes less dependent on a pyramid.'),
];

export function getPreset(id: string): ScenarioPreset {
  return SCENARIO_PRESETS.find((scenario) => scenario.id === id) ?? SCENARIO_PRESETS[0];
}
