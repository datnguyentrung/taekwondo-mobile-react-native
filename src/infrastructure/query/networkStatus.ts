import { onlineManager, useQueryClient } from '@tanstack/react-query';
import { useNetworkState } from 'expo-network';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { connectivity, useConnectivity } from './connectivity';

const PROBE_DELAYS_MS = [15_000, 30_000, 60_000, 120_000, 300_000];

/** Single owner of TanStack Query's online state and the shared connectivity store. */
export function useNetworkStatusRuntime(): void {
  const network = useNetworkState();
  useEffect(() => {
    const online = network.isConnected !== false && network.isInternetReachable !== false;
    onlineManager.setOnline(online);
    connectivity.setDeviceOnline(online);
  }, [network.isConnected, network.isInternetReachable]);
}

export function isDeviceOnline(): boolean {
  return onlineManager.isOnline();
}

/**
 * While the device is online but the backend failed to answer, retry the failed
 * active queries with capped, jittered backoff (no polling storm). Any successful
 * HTTP exchange flips `backendReachable` back to true and stops the loop.
 */
export function useBackendProbeRuntime(): void {
  const queryClient = useQueryClient();
  const { deviceOnline, backendReachable } = useConnectivity();

  useEffect(() => {
    if (!deviceOnline || backendReachable) return undefined;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;

    const schedule = () => {
      const base = PROBE_DELAYS_MS[Math.min(attempt, PROBE_DELAYS_MS.length - 1)];
      timer = setTimeout(run, base * (0.8 + Math.random() * 0.4));
    };
    const run = () => {
      if (disposed) return;
      if (AppState.currentState === 'active') {
        void queryClient.refetchQueries({
          type: 'active',
          predicate: (query) => query.state.status === 'error' || query.state.fetchStatus === 'paused',
        });
      }
      attempt += 1;
      schedule();
    };
    schedule();

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        clearTimeout(timer);
        attempt = 0;
        run();
      }
    });
    return () => {
      disposed = true;
      clearTimeout(timer);
      appState.remove();
    };
  }, [backendReachable, deviceOnline, queryClient]);
}
