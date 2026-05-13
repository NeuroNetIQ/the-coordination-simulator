"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createPublicSimulatorRun,
  getPublicSimulatorConfig,
  getPublicSimulatorRun,
  getPublicSimulatorStats,
  sendPublicSimulatorEvent,
  sendPublicSimulatorSnapshot,
  type PublicApiResult,
  type PublicEventRequest,
  type PublicMetricsSnapshot,
  type PublicRunCreateRequest,
  type PublicRunCreateResponse,
  type PublicRunResponse,
  type PublicSimulatorConfig,
  type PublicSnapshotResponse,
  type PublicStatsResponse,
} from "@/lib/coordination-sim/public-api-client";

interface PublicSimulatorClientState {
  config?: PublicSimulatorConfig;
  stats?: PublicStatsResponse;
  configMessage?: string;
  statsMessage?: string;
  lastMessage?: string;
  loadingConfig: boolean;
  loadingStats: boolean;
}

interface PublicSimulatorClient {
  config?: PublicSimulatorConfig;
  stats?: PublicStatsResponse;
  configMessage?: string;
  statsMessage?: string;
  lastMessage?: string;
  loadingConfig: boolean;
  loadingStats: boolean;
  refreshConfig(): Promise<PublicApiResult<PublicSimulatorConfig>>;
  refreshStats(): Promise<PublicApiResult<PublicStatsResponse>>;
  createRun(payload: PublicRunCreateRequest): Promise<PublicApiResult<PublicRunCreateResponse>>;
  getRun(runId: string): Promise<PublicApiResult<PublicRunResponse>>;
  sendSnapshot(payload: { runId?: string; tick: number; elapsedMs: number; metrics: PublicMetricsSnapshot; final?: boolean }): Promise<PublicApiResult<PublicSnapshotResponse>>;
  sendEvent(payload: PublicEventRequest): Promise<PublicApiResult<{ accepted: boolean }>>;
  clearMessage(): void;
}

export function usePublicCoordinationSimulator(): PublicSimulatorClient {
  const mountedRef = useRef(false);
  const [state, setState] = useState<PublicSimulatorClientState>({
    loadingConfig: true,
    loadingStats: true,
  });

  const safeSetState = useCallback((updater: (current: PublicSimulatorClientState) => PublicSimulatorClientState) => {
    if (mountedRef.current) setState(updater);
  }, []);

  const refreshConfig = useCallback(async () => {
    safeSetState((current) => ({ ...current, loadingConfig: true }));
    const result = await getPublicSimulatorConfig();
    safeSetState((current) => ({
      ...current,
      config: result.data ?? current.config,
      configMessage: result.ok ? undefined : result.message,
      loadingConfig: false,
    }));
    return result;
  }, [safeSetState]);

  const refreshStats = useCallback(async () => {
    safeSetState((current) => ({ ...current, loadingStats: true }));
    const result = await getPublicSimulatorStats();
    safeSetState((current) => ({
      ...current,
      stats: result.data ?? current.stats,
      statsMessage: result.ok ? undefined : result.message,
      loadingStats: false,
    }));
    return result;
  }, [safeSetState]);

  useEffect(() => {
    mountedRef.current = true;
    void refreshConfig();
    void refreshStats();

    return () => {
      mountedRef.current = false;
    };
  }, [refreshConfig, refreshStats]);

  const createRun = useCallback(async (payload: PublicRunCreateRequest) => {
    const result = await createPublicSimulatorRun(payload);
    safeSetState((current) => ({ ...current, lastMessage: result.ok ? undefined : result.message }));
    return result;
  }, [safeSetState]);

  const getRun = useCallback(async (runId: string) => {
    const result = await getPublicSimulatorRun(runId);
    safeSetState((current) => ({ ...current, lastMessage: result.ok ? undefined : result.message }));
    return result;
  }, [safeSetState]);

  const sendSnapshot = useCallback(async (payload: { runId?: string; tick: number; elapsedMs: number; metrics: PublicMetricsSnapshot; final?: boolean }) => {
    const result = await sendPublicSimulatorSnapshot(payload);
    safeSetState((current) => ({ ...current, lastMessage: result.ok ? current.lastMessage : result.message }));
    return result;
  }, [safeSetState]);

  const sendEvent = useCallback(async (payload: PublicEventRequest) => {
    const result = await sendPublicSimulatorEvent(payload);
    safeSetState((current) => ({ ...current, lastMessage: result.ok ? current.lastMessage : result.message }));
    return result;
  }, [safeSetState]);

  const clearMessage = useCallback(() => {
    safeSetState((current) => ({ ...current, lastMessage: undefined, configMessage: undefined, statsMessage: undefined }));
  }, [safeSetState]);

  return {
    config: state.config,
    stats: state.stats,
    configMessage: state.configMessage,
    statsMessage: state.statsMessage,
    lastMessage: state.lastMessage,
    loadingConfig: state.loadingConfig,
    loadingStats: state.loadingStats,
    refreshConfig,
    refreshStats,
    createRun,
    getRun,
    sendSnapshot,
    sendEvent,
    clearMessage,
  };
}
