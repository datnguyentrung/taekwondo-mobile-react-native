import { useEffect } from 'react';
import { useNetworkState } from 'expo-network';
import { AppState } from 'react-native';
import { onlineManager } from '@tanstack/react-query';
import { fetch as expoFetch } from 'expo/fetch';
import { env } from '@/config/env';
import { useAuthStore } from '@/features/authentication';
import { javaApi } from '@/infrastructure/http/httpClient';
import { parseSseFrame } from '@/infrastructure/http/sseFrame';
import { queryClient } from '@/infrastructure/query/queryClient';
import { acceptFeatureSnapshot, featureFlagsKey, registerFeatureFlagRetry, resetFeatureFlagSession } from '../featureFlags';
import { featureSnapshotIsFresh, type FeatureSnapshot } from '../domain/featureSnapshot';
import { readFeatureSnapshot } from './featureSnapshotStorage';

export function useFeatureFlagRuntime() {
  const network = useNetworkState();
  useEffect(() => {
    onlineManager.setOnline(network.isConnected !== false && network.isInternetReachable !== false);
  }, [network.isConnected, network.isInternetReachable]);
  const userId = useAuthStore(state => state.user?.userId);
  const tenantId = useAuthStore(state => state.activeTenant?.tenantId);
  const status = useAuthStore(state => state.status);
  useEffect(() => {
    resetFeatureFlagSession();
    if (status !== 'authenticated' || !userId || !tenantId) return;
    let disposed = false;
    const lifetime = new AbortController();
    let controller: AbortController | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let freshness: ReturnType<typeof setTimeout> | undefined;
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let attempt = 0;
    let sync: Promise<void> | undefined;
    const active = () => !disposed && (AppState.currentState === 'active' || AppState.currentState == null) && onlineManager.isOnline();
    const armFreshness = () => {
      clearTimeout(freshness);
      const value = queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey);
      if (!value || value.verifiedAt <= 0) return;
      const remaining = Math.max(0, Math.min(60000, value.verifiedAt + 60000 - Date.now()));
      freshness = setTimeout(() => {
        if (disposed) return;
        queryClient.setQueryData<FeatureSnapshot>(featureFlagsKey, current => current ? { ...current, verifiedAt: 0 } : current);
      }, remaining);
    };
    const accept = (value: unknown) => {
      const current = useAuthStore.getState();
      if (!disposed && current.user?.userId === userId && current.activeTenant?.tenantId === tenantId && current.status === status) {
        acceptFeatureSnapshot(value); armFreshness();
      }
    };
    const synchronize = (signal: AbortSignal) => {
      if (!sync) {
        const currentAttempt = attempt;
        const pending = javaApi.get('/activity-features/snapshot', { signal }).then(response => {
          if (!signal.aborted && currentAttempt === attempt) accept(response.data);
        }).finally(() => { if (sync === pending) sync = undefined; });
        sync = pending;
      }
      return sync;
    };
    const stop = () => {
      attempt++;
      sync = undefined;
      controller?.abort(); controller = undefined;
      clearTimeout(retry); clearTimeout(watchdog);
    };
    const start = () => {
      if (!active() || controller) return;
      controller = new AbortController();
      const connection = controller;
      const currentAttempt = ++attempt;
      void (async () => {
        let received = false;
        const opening = setTimeout(() => connection.abort(), 15000);
        try {
          // A fallback request covers proxies/runtimes which never produce a stream body.
          watchdog = setTimeout(() => {
            if (!received) void synchronize(connection.signal).catch(() => undefined);
          }, 5000);
          const token = useAuthStore.getState().accessToken;
          const response = await expoFetch(env.javaApiUrl + '/activity-features/events', {
            signal: connection.signal,
            headers: { Accept: 'text/event-stream', Authorization: 'Bearer ' + token,
              'ngrok-skip-browser-warning': 'true' },
          });
          clearTimeout(opening);
          if (response.status === 401) {
            // javaApi owns refresh deduplication and session invalidation.
            await synchronize(connection.signal);
            received = true;
            throw new Error('Feature stream token renewed');
          }
          if (!response.ok || !response.body) throw new Error('Feature stream unavailable: ' + response.status);
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          const touch = () => {
            clearTimeout(watchdog);
            watchdog = setTimeout(() => connection.abort(), 45000);
          };
          touch();
          try {
            while (!connection.signal.aborted) {
              const { done, value } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              if (buffer.length > 1024 * 1024) throw new Error('Feature stream frame too large');
              const frames = buffer.split(/\r?\n\r?\n/); buffer = frames.pop() ?? '';
              for (const raw of frames) {
                const frame = parseSseFrame(raw);
                if (frame?.event !== 'feature-flags' || !frame.data) continue;
                if (currentAttempt !== attempt || disposed) return;
                accept(JSON.parse(frame.data)); received = true; failures = 0; touch();
              }
            }
          } finally { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
        } catch (error) {
          if (currentAttempt === attempt && !disposed) {
            failures++;
            if (!received && !connection.signal.aborted) await synchronize(connection.signal).catch(() => undefined);
          }
        } finally {
          clearTimeout(opening);
          if (currentAttempt === attempt && !disposed) {
            clearTimeout(watchdog); connection.abort(); controller = undefined;
            // Network events pause offline retries; transient server failures keep a bounded backoff.
            if (active()) {
              retry = setTimeout(start, Math.min(30000, 1000 * 2 ** Math.min(failures, 5)) * (0.75 + Math.random() * 0.5));
            }
          }
        }
      })();
    };
    void readFeatureSnapshot().then(value => {
      if (disposed) return;
      if (value && featureSnapshotIsFresh(value) && !queryClient.getQueryData(featureFlagsKey)) accept(value);
    }).catch(error => console.warn('[FeatureFlags] Hydration failed', error));
    const app = AppState.addEventListener('change', () => { stop(); failures = 0; armFreshness(); start(); });
    const online = onlineManager.subscribe(() => { stop(); failures = 0; start(); });
    const retryListener = javaApi.interceptors.response.use(response => response, error => {
      const code = error?.response?.data?.code ?? error?.response?.data?.errorCode;
      if (code === 'FEATURE_DISABLED' && active()) {
        const signal = controller?.signal ?? lifetime.signal;
        void synchronize(signal).catch(() => undefined);
      }
      return Promise.reject(error);
    });
    const unsubscribeCache = queryClient.getQueryCache().subscribe(event => {
      if (event.type === 'updated' && event.action.type === 'success' && event.query.queryKey[0] === featureFlagsKey[0]) armFreshness();
    });
    const unregisterRetry = registerFeatureFlagRetry(() => { stop(); failures = 0; start(); });
    start();
    return () => {
      disposed = true; lifetime.abort(); stop(); clearTimeout(freshness);
      unsubscribeCache(); unregisterRetry(); app.remove(); online(); javaApi.interceptors.response.eject(retryListener);
      resetFeatureFlagSession();
    };
  }, [userId, tenantId, status]);
}
