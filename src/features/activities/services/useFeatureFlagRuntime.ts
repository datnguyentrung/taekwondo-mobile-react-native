import { useEffect } from 'react';
import { AppState } from 'react-native';
import { onlineManager } from '@tanstack/react-query';
import { useAuthStore } from '@/features/authentication';
import { configureFeatureFlagHttp } from '@/infrastructure/http/httpClient';
import { queryClient } from '@/infrastructure/query/queryClient';
import {
  acceptFeatureSnapshot,
  featureFlagsKey,
  getFeatureFlagSessionGeneration,
  handleFeatureDisabled,
  handleFeatureVersionHeader,
  resetFeatureFlagSession,
  startFeatureFlagSession,
  syncFeatureFlags,
} from '../featureFlags';
import { readFeatureSnapshot } from './featureSnapshotStorage';

export function useFeatureFlagRuntime() {
  const userId = useAuthStore((state) => state.user?.userId);
  const tenantId = useAuthStore((state) => state.activeTenant?.tenantId);
  const status = useAuthStore((state) => state.status);

  useEffect(() => {
    if (status !== 'authenticated' || !userId || !tenantId) {
      resetFeatureFlagSession();
      return;
    }

    const generation = startFeatureFlagSession({ userId, tenantId });
    let disposed = false;
    let lastAppState: string = AppState.currentState ?? 'active';
    let wasOnline = onlineManager.isOnline();

    const unregisterHttp = configureFeatureFlagHttp({
      onVersionHeader: handleFeatureVersionHeader,
      onFeatureDisabled: handleFeatureDisabled,
    });

    void readFeatureSnapshot()
      .then((value) => {
        if (disposed || generation !== getFeatureFlagSessionGeneration()) return;
        if (value && !queryClient.getQueryData(featureFlagsKey)) {
          acceptFeatureSnapshot(value, queryClient);
        }
      })
      .catch((error) => console.warn('[FeatureFlags] Hydration failed', error));

    void syncFeatureFlags({ force: true, reason: 'startup' });

    const appSubscription = AppState.addEventListener('change', (nextState) => {
      const transitionedToForeground =
        lastAppState !== 'active' && nextState === 'active';
      lastAppState = nextState;
      if (transitionedToForeground) {
        void syncFeatureFlags({ reason: 'foreground' });
      }
    });

    const onlineSubscription = onlineManager.subscribe((isOnline) => {
      const reconnected = !wasOnline && isOnline;
      wasOnline = isOnline;
      if (reconnected) {
        void syncFeatureFlags({ force: true, reason: 'reconnect' });
      }
    });

    return () => {
      disposed = true;
      unregisterHttp();
      appSubscription.remove();
      onlineSubscription();
      resetFeatureFlagSession();
    };
  }, [userId, tenantId, status]);
}
