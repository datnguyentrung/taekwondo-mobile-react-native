import { onlineManager } from '@tanstack/react-query';
import { useNetworkState } from 'expo-network';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { connectivity } from './connectivity';
import { connectionRecovery } from './connectionRecovery';

/** Single owner of TanStack Query's online state and the shared connectivity store. */
export function useNetworkStatusRuntime(): void {
  const network = useNetworkState();
  useEffect(() => {
    const online = network.isConnected !== false && network.isInternetReachable !== false;
    onlineManager.setOnline(online);
    connectivity.setDeviceOnline(online);
    connectionRecovery.onDeviceOnlineChanged(online);
  }, [network.isConnected, network.isInternetReachable]);
}

export function isDeviceOnline(): boolean {
  return onlineManager.isOnline();
}

/**
 * Coordinates foreground/background lifecycle for automatic connection recovery.
 * All backoff & retry scheduling lives in `connectionRecovery`.
 */
export function useBackendProbeRuntime(): void {
  useEffect(() => {
    connectionRecovery.setAppActive(AppState.currentState === 'active');
    const subscription = AppState.addEventListener('change', (state) => {
      connectionRecovery.setAppActive(state === 'active');
    });
    return () => subscription.remove();
  }, []);
}
