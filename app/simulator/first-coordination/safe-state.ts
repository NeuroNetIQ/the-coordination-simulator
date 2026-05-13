'use client';

import {
  SafeShareState,
  SafeSimulatorSettings,
  defaultSettings,
  encodeShareState,
  parseShareStateFromSearch,
  safeJsonForDownload,
  safeLocalRead,
  safeLocalWrite,
  sanitizePlainText,
  sanitizePresetName,
  sanitizeSeed,
  sanitizeSettings,
} from '@/lib/coordination-sim/input-safety';

const LOCAL_STATE_KEY = 'first-coordination-simulator:v1';

export type VisitorLocalSimulatorState = SafeShareState & {
  lastUpdatedAt: number;
};

export function loadInitialSimulatorState(search: string | URLSearchParams): VisitorLocalSimulatorState {
  const urlState = parseShareStateFromSearch(search);
  const stored = safeLocalRead<VisitorLocalSimulatorState>(LOCAL_STATE_KEY, buildState(urlState), (value) => {
    if (!value || typeof value !== 'object') return buildState(urlState);
    const record = value as Record<string, unknown>;
    return buildState({
      seed: sanitizeSeed(record.seed, urlState.seed),
      preset: sanitizePresetName(record.preset, urlState.preset),
      settings: sanitizeSettings(record.settings),
    });
  });

  return buildState({
    seed: urlState.seed || stored.seed,
    preset: urlState.preset || stored.preset,
    settings: Object.keys(urlState.settings).length ? urlState.settings : stored.settings,
  });
}

export function persistVisitorLocalState(state: SafeShareState): boolean {
  return safeLocalWrite(LOCAL_STATE_KEY, buildState(state));
}

export function buildState(state: Partial<SafeShareState>): VisitorLocalSimulatorState {
  return {
    seed: sanitizeSeed(state.seed),
    preset: sanitizePresetName(state.preset),
    settings: sanitizeSettings(state.settings ?? defaultSettings()),
    lastUpdatedAt: Date.now(),
  };
}

export function buildShareUrl(origin: string, pathname: string, state: SafeShareState): string {
  const safeOrigin = sanitizePlainText(origin, '', 200);
  const safePath = pathname.startsWith('/simulator/first-coordination') ? pathname : '/simulator/first-coordination';
  const query = encodeShareState(buildState(state));
  return `${safeOrigin}${safePath}?${query}`;
}

export function buildResultSummary(state: SafeShareState, metrics: Record<string, unknown>): string {
  const safeState = buildState(state);
  const safeMetrics = JSON.parse(safeJsonForDownload(metrics)) as Record<string, unknown>;
  const lines = [
    'The First Coordination Simulator result',
    `Preset: ${safeState.preset}`,
    `Seed: ${safeState.seed}`,
    `Population: ${safeState.settings.population}`,
    `Trust: ${safeState.settings.trust}`,
    `Communication range: ${safeState.settings.communicationRange}`,
    `Hierarchy index: ${safeMetricValue(safeMetrics.hierarchyIndex)}`,
    `Distribution index: ${safeMetricValue(safeMetrics.distributionIndex)}`,
    `Civilisation stability: ${safeMetricValue(safeMetrics.civilisationStabilityScore)}`,
  ];
  return lines.join('\n');
}

export function buildDownloadJson(state: SafeShareState, metrics: Record<string, unknown>, timeline: unknown[] = []): string {
  return safeJsonForDownload({
    version: 1,
    state: buildState(state),
    metrics,
    timeline,
    exportedAt: new Date().toISOString(),
  });
}

export async function copyPlainText(text: string): Promise<{ ok: boolean; message: string }> {
  const safeText = sanitizePlainText(text, '', 5000);
  if (!safeText) return { ok: false, message: 'There was nothing safe to copy.' };
  if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
    return { ok: false, message: 'Clipboard access is unavailable in this browser.' };
  }
  try {
    await navigator.clipboard.writeText(safeText);
    return { ok: true, message: 'Summary copied.' };
  } catch {
    return { ok: false, message: 'Clipboard permission was denied.' };
  }
}

export function downloadJsonFile(filename: string, json: string): { ok: boolean; message: string } {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') {
    return { ok: false, message: 'File download is unavailable in this browser.' };
  }
  const safeFilename = sanitizePlainText(filename, 'coordination-result', 80).replace(/[^a-zA-Z0-9._-]/g, '-');
  try {
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = safeFilename.endsWith('.json') ? safeFilename : `${safeFilename}.json`;
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    return { ok: true, message: 'Result JSON downloaded.' };
  } catch {
    return { ok: false, message: 'Download could not be started.' };
  }
}

function safeMetricValue(value: unknown): string {
  const numeric = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return `${Math.max(0, Math.min(100, numeric)).toFixed(1)} / 100`;
}
