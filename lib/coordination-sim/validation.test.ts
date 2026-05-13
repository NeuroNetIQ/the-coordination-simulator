import {
  buildSafeShareUrl,
  clampNumber,
  safeEventPayload,
  safeJsonForDownload,
  sanitizePlainText,
  sanitizeSeed,
  sanitizeSimulatorSettings,
  sanitizeUrlState,
} from './validation';

describe('coordination simulator validation', () => {
  it('clamps numeric values and falls back for invalid input', () => {
    expect(clampNumber('999', { min: 0, max: 10, fallback: 5 })).toBe(10);
    expect(clampNumber('-5', { min: 0, max: 10, fallback: 5 })).toBe(0);
    expect(clampNumber('not-a-number', { min: 0, max: 10, fallback: 5 })).toBe(5);
    expect(clampNumber('4.7', { min: 0, max: 10, integer: true, fallback: 5 })).toBe(5);
  });

  it('sanitizes simulator settings from query strings or devtools-edited values', () => {
    const settings = sanitizeSimulatorSettings({
      population: '100000',
      dangerLevel: '-100',
      trust: '<script>alert(1)</script>',
      memoryDepth: '44.2',
      communicationRange: Infinity,
    });

    expect(settings.population).toBe(50);
    expect(settings.dangerLevel).toBe(0);
    expect(settings.trust).toBe(55);
    expect(settings.memoryDepth).toBe(44);
    expect(settings.communicationRange).toBe(120);
  });

  it('renders reflected strings as plain text-safe labels', () => {
    expect(sanitizePlainText('<img src=x onerror=alert(1)> The Great Inversion')).toBe('img srcx onerroralert1 The Great Inversion');
    expect(sanitizeSeed('<script>alert(1)</script>seed')).toBe('scriptalert1scriptseed');
  });

  it('sanitizes URL state and ignores malformed encoded settings', () => {
    const state = sanitizeUrlState(
      new URLSearchParams({
        seed: '<script>bad</script>',
        preset: '<b>Pyramid</b>',
        settings: '%7Bmalformed',
        population: '2',
        trust: '1000',
      }),
    );

    expect(state.seed).toBe('scriptbadscript');
    expect(state.preset).toBe('bPyramidb');
    expect(state.settings.population).toBe(3);
    expect(state.settings.trust).toBe(100);
  });

  it('strips unsafe strings from downloadable JSON', () => {
    const json = safeJsonForDownload({
      label: '<svg onload=alert(1)>Distributed Tribe</svg>',
      score: Number.POSITIVE_INFINITY,
    });

    expect(json).toContain('svg onloadalert1Distributed Tribe/svg');
    expect(json).not.toContain('<svg');
    expect(json).toContain('"score": 0');
  });

  it('builds share URLs only from sanitized state', () => {
    const url = buildSafeShareUrl('https://example.test/simulator/first-coordination', {
      seed: '<script>seed</script>',
      preset: '<b>Trust Collapse</b>',
      settings: sanitizeSimulatorSettings({ population: '999', trust: '90' }),
    });

    expect(url).toContain('seed=scriptseedscript');
    expect(url).toContain('preset=bTrust+Collapseb');
    expect(url).not.toContain('<script>');
    expect(url).not.toContain('<b>');
  });

  it('removes personal or arbitrary raw strings from event payloads', () => {
    const payload = safeEventPayload({
      email: 'visitor@example.test',
      sessionId: 'abc123',
      preset: '<script>alert(1)</script>Great Inversion',
      hierarchyIndex: 42,
      paused: false,
    });

    expect(payload.email).toBeUndefined();
    expect(payload.sessionId).toBeUndefined();
    expect(payload.preset).toBe('scriptalert1/scriptGreat Inversion');
    expect(payload.hierarchyIndex).toBe(42);
    expect(payload.paused).toBe(false);
  });
});
