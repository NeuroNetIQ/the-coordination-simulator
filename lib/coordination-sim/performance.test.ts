import {
  clampSimulatorWorkload,
  detectBrowserClass,
  possibleUndirectedEdges,
  shouldRenderEdge,
} from './performance';

const baseSettings = {
  population: 3,
  communicationRange: 120,
  trust: 0.5,
  leadershipBias: 0.5,
  cooperationBias: 0.5,
  decentralisationPressure: 0.5,
  aiToolAccess: 0.5,
};

describe('coordination simulator performance safeguards', () => {
  it('caps extreme population and slider values to safe desktop bounds', () => {
    const result = clampSimulatorWorkload(
      {
        ...baseSettings,
        population: 5000,
        communicationRange: 9999,
        trust: 42,
        leadershipBias: -10,
      },
      'desktop',
    );

    expect(result.settings.population).toBe(50);
    expect(result.settings.communicationRange).toBe(240);
    expect(result.settings.trust).toBe(1);
    expect(result.settings.leadershipBias).toBe(0);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('uses stricter population caps on mobile budgets', () => {
    const result = clampSimulatorWorkload({ ...baseSettings, population: 50 }, 'mobile');

    expect(result.settings.population).toBe(34);
    expect(result.budget.targetFps).toBe(30);
    expect(result.budget.maxRenderedEdges).toBeLessThan(200);
  });

  it('safely calculates possible edges for low or invalid node counts', () => {
    expect(possibleUndirectedEdges(0)).toBe(0);
    expect(possibleUndirectedEdges(1)).toBe(0);
    expect(possibleUndirectedEdges(Number.NaN)).toBe(0);
    expect(possibleUndirectedEdges(4)).toBe(6);
  });

  it('enters dense graph mode and hides expensive overlays for high-connectivity scenes', () => {
    const result = clampSimulatorWorkload(
      {
        ...baseSettings,
        population: 50,
        communicationRange: 240,
        trust: 1,
        cooperationBias: 1,
        showMemory: true,
        showRoles: true,
        showDistributionMesh: true,
      },
      'desktop',
    );

    expect(result.denseGraphMode).toBe(true);
    expect(result.settings.showLabels).toBe(false);
    expect(result.settings.showMemory).toBe(false);
    expect(result.estimatedRenderedEdges).toBeLessThanOrEqual(result.budget.maxRenderedEdges);
  });

  it('samples weak edges when a graph exceeds the render budget', () => {
    const budget = clampSimulatorWorkload(baseSettings, 'desktop').budget;

    expect(shouldRenderEdge(0.9, 0, 1000, budget)).toBe(true);
    expect(shouldRenderEdge(Number.NaN, 0, 1000, budget)).toBe(false);
  });

  it('classifies browser budgets from viewport constraints', () => {
    expect(detectBrowserClass(390, true)).toBe('mobile');
    expect(detectBrowserClass(900, false)).toBe('tablet');
    expect(detectBrowserClass(1440, false)).toBe('desktop');
  });
});
