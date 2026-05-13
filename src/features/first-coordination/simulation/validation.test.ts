import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS,
  clampParam,
  encodeParamsForUrl,
  paramsFromSearchParams,
  sanitizePlainText,
  sanitizeSeed,
  sanitizeParams,
  validateMode,
  validateStage,
} from './validation';

describe('first coordination validation utilities', () => {
  it('clamps slider values to documented bounds', () => {
    expect(clampParam('population', 500)).toBe(50);
    expect(clampParam('population', -10)).toBe(3);
    expect(clampParam('trust', 4)).toBe(1);
    expect(clampParam('trust', -1)).toBe(0);
  });

  it('accepts typed and stringified numeric values', () => {
    expect(clampParam('population', '12.8')).toBe(13);
    expect(clampParam('communicationRange', '220')).toBe(220);
    expect(clampParam('aiToolAccess', '0.75')).toBe(0.75);
  });

  it('falls back for malformed, missing, infinite, NaN, and devtools-edited values', () => {
    expect(clampParam('dangerLevel', Number.NaN)).toBe(DEFAULT_PARAMS.dangerLevel);
    expect(clampParam('dangerLevel', Infinity)).toBe(DEFAULT_PARAMS.dangerLevel);
    expect(clampParam('dangerLevel', '<script>1</script>')).toBe(DEFAULT_PARAMS.dangerLevel);
    expect(clampParam('dangerLevel', undefined)).toBe(DEFAULT_PARAMS.dangerLevel);
    expect(clampParam('dangerLevel', { value: 90 })).toBe(DEFAULT_PARAMS.dangerLevel);
  });

  it('sanitizes query-derived values', () => {
    const params = paramsFromSearchParams(new URLSearchParams('population=999&trust=-4&memoryDepth=8.2&dangerLevel=70'));
    expect(params.population).toBe(50);
    expect(params.trust).toBe(0);
    expect(params.memoryDepth).toBe(8);
    expect(params.dangerLevel).toBe(70);
  });

  it('sanitizes pasted and storage-like payloads', () => {
    const params = sanitizeParams({
      population: '6',
      resourceAbundance: '100000000000',
      communicationSpeed: '-999',
      decentralisationPressure: '0.3333333',
    });
    expect(params.population).toBe(6);
    expect(params.resourceAbundance).toBe(100);
    expect(params.communicationSpeed).toBe(1);
    expect(params.decentralisationPressure).toBe(0.3333);
  });

  it('validates stage and mode allowlists', () => {
    expect(validateStage('hierarchy')).toBe('hierarchy');
    expect(validateStage('admin')).toBe('nodes');
    expect(validateMode('compare')).toBe('compare');
    expect(validateMode('dangerous-mode')).toBe('guided');
  });

  it('keeps malicious strings inert as plain text', () => {
    const text = sanitizePlainText('<img src=x onerror=alert(1)> Distributed Tribe');
    expect(text).toBe('<img src=x onerror=alert(1)> Distributed Tribe');
  });

  it('normalizes malformed seeds and URL output safely', () => {
    expect(sanitizeSeed('<script>alert(1)</script>')).toBe('-script-alert-1---script-');
    const encoded = encodeParamsForUrl({ population: 999 }, 'seed with spaces<script>', 'bad-stage');
    expect(encoded).toContain('population=50');
    expect(encoded).toContain('stage=nodes');
    expect(encoded).toContain('seed=seed-with-spaces-script-');
  });
});
