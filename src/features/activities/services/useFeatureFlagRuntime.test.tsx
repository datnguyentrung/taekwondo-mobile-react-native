import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import { onlineManager } from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';
import { queryClient } from '@/infrastructure/query/queryClient';
import { javaApi } from '@/infrastructure/http/httpClient';
import {
  featureFlagsKey,
  retryFeatureFlagSync,
  useFeatureFlagState,
  useFeatureFlags,
} from '../featureFlags';
import { useFeatureFlagRuntime } from './useFeatureFlagRuntime';
import { readFeatureSnapshot } from './featureSnapshotStorage';
import type { FeatureSnapshot } from '../domain/featureSnapshot';

const mockAuth = {
  user: { userId: 'user-a' },
  activeTenant: { tenantId: 'tenant-a' },
  status: 'authenticated',
  accessToken: 'token',
};

let httpHandlers: {
  onVersionHeader?: (version: string) => void;
  onFeatureDisabled?: (featureId: string | null) => void;
} = {};

jest.mock('@/features/authentication', () => {
  const useAuthStore = (select: (state: typeof mockAuth) => unknown) => select(mockAuth);
  useAuthStore.getState = () => mockAuth;
  return { useAuthStore };
});

jest.mock('@/infrastructure/http/httpClient', () => ({
  javaApi: { get: jest.fn(), put: jest.fn() },
  configureFeatureFlagHttp: jest.fn((handlers) => {
    httpHandlers = handlers;
    return () => {
      httpHandlers = {};
    };
  }),
}));

jest.mock('./featureSnapshotStorage', () => ({
  readFeatureSnapshot: jest.fn(async () => undefined),
  persistFeatureSnapshot: jest.fn(async () => undefined),
}));

let changeState: (state: AppStateStatus) => void;

const makeSnapshot = (
  version: string,
  features: Record<string, boolean> = { sparring: true },
  verifiedAt = Date.now(),
): FeatureSnapshot => ({
  scope: 'GLOBAL',
  version,
  updatedAt: 'now',
  verifiedAt,
  features,
});

async function flush() {
  await act(async () => {
    for (let i = 0; i < 8; i++) await Promise.resolve();
  });
}

const wrapper = ({ children }: PropsWithChildren) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-20T12:00:00Z'));
  queryClient.clear();
  jest.clearAllMocks();
  httpHandlers = {};
  Object.defineProperty(AppState, 'currentState', {
    value: 'active',
    writable: true,
    configurable: true,
  });
  mockAuth.user = { userId: 'user-a' };
  mockAuth.activeTenant = { tenantId: 'tenant-a' };
  mockAuth.status = 'authenticated';
  onlineManager.setOnline(true);
  (readFeatureSnapshot as jest.Mock).mockResolvedValue(undefined);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, callback) => {
    changeState = callback as (state: AppStateStatus) => void;
    return { remove: jest.fn() };
  });
  (javaApi.get as jest.Mock).mockImplementation(async () => ({
    status: 200,
    headers: { etag: 'W/"activity-features-1"' },
    data: makeSnapshot('1'),
  }));
});

afterEach(() => {
  jest.restoreAllMocks();
  queryClient.clear();
  jest.useRealTimers();
});

it('syncs once on startup, hydrates cached SQLite snapshot without 60s expiry, and uses ETag / 304 on subsequent syncs', async () => {
  const staleTimeSnapshot = makeSnapshot('5', { sparring: true }, Date.now() - 120_000);
  (readFeatureSnapshot as jest.Mock).mockResolvedValueOnce(staleTimeSnapshot);
  (javaApi.get as jest.Mock)
    .mockResolvedValueOnce({
      status: 200,
      headers: { etag: 'W/"activity-features-5"' },
      data: makeSnapshot('5', { sparring: true }),
    })
    .mockResolvedValueOnce({
      status: 304,
      headers: { etag: 'W/"activity-features-5"' },
      data: null,
    });

  const { unmount } = await renderHook(
    () => {
      useFeatureFlagRuntime();
      return useFeatureFlags();
    },
    { wrapper },
  );
  await flush();

  expect(javaApi.get).toHaveBeenCalledTimes(1);
  expect(queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey)?.version).toBe('5');

  await act(async () => {
    retryFeatureFlagSync();
  });
  await flush();

  expect(javaApi.get).toHaveBeenCalledTimes(2);
  expect(javaApi.get).toHaveBeenLastCalledWith(
    '/activity-features/snapshot',
    expect.objectContaining({
      headers: { 'If-None-Match': 'W/"activity-features-5"' },
    }),
  );
  expect(queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey)?.version).toBe('5');
  await unmount();
});

it('deduplicates concurrent snapshot requests (single-flight)', async () => {
  let resolveRequest!: (value: unknown) => void;
  (javaApi.get as jest.Mock).mockImplementation(
    () =>
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
  );

  const { unmount } = await renderHook(() => useFeatureFlagRuntime());
  await act(async () => {
    retryFeatureFlagSync();
    retryFeatureFlagSync();
  });

  expect(javaApi.get).toHaveBeenCalledTimes(1);

  await act(async () => {
    resolveRequest({
      status: 200,
      headers: { etag: 'W/"activity-features-2"' },
      data: makeSnapshot('2'),
    });
  });
  await flush();
  expect(queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey)?.version).toBe('2');
  await unmount();
});

it('enforces 60s foreground cooldown (no timer, no TTL) and syncs on network reconnect', async () => {
  const { unmount } = await renderHook(() => useFeatureFlagRuntime());
  await flush();
  expect(javaApi.get).toHaveBeenCalledTimes(1);

  // Going to background and returning within 60s is skipped.
  await act(async () => {
    changeState('background');
    jest.advanceTimersByTime(30_000);
    changeState('active');
  });
  await flush();
  expect(javaApi.get).toHaveBeenCalledTimes(1);

  // Returning after 60s triggers a sync with If-None-Match.
  await act(async () => {
    changeState('background');
    jest.advanceTimersByTime(31_000);
    changeState('active');
  });
  await flush();
  expect(javaApi.get).toHaveBeenCalledTimes(2);

  // Network reconnect bypasses foreground cooldown.
  await act(async () => {
    onlineManager.setOnline(false);
    onlineManager.setOnline(true);
  });
  await flush();
  expect(javaApi.get).toHaveBeenCalledTimes(3);

  await unmount();
});

it('triggers refresh when X-Feature-Flags-Version is newer and ignores older/equal versions', async () => {
  const { unmount } = await renderHook(() => useFeatureFlagRuntime());
  await flush();
  expect(javaApi.get).toHaveBeenCalledTimes(1);

  await act(async () => {
    httpHandlers.onVersionHeader?.('1');
  });
  await flush();
  expect(javaApi.get).toHaveBeenCalledTimes(1);

  (javaApi.get as jest.Mock).mockResolvedValueOnce({
    status: 200,
    headers: { etag: 'W/"activity-features-4"' },
    data: makeSnapshot('4', { sparring: false }),
  });

  await act(async () => {
    httpHandlers.onVersionHeader?.('4');
  });
  await flush();
  expect(javaApi.get).toHaveBeenCalledTimes(2);
  expect(queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey)?.features.sparring).toBe(false);
  await unmount();
});

it('immediately disables featureId on 403 FEATURE_DISABLED and refreshes snapshot', async () => {
  const { result, unmount } = await renderHook(
    () => {
      useFeatureFlagRuntime();
      return useFeatureFlagState('sparring');
    },
    { wrapper },
  );
  await flush();
  expect(result.current.status).toBe('ENABLED');

  (javaApi.get as jest.Mock).mockResolvedValueOnce({
    status: 200,
    headers: { etag: 'W/"activity-features-2"' },
    data: makeSnapshot('2', { sparring: false }),
  });

  await act(async () => {
    httpHandlers.onFeatureDisabled?.('sparring');
  });
  expect(result.current.status).toBe('DISABLED');
  await flush();
  expect(javaApi.get).toHaveBeenCalledTimes(2);
  expect(result.current.status).toBe('DISABLED');
  await unmount();
});

it('rejects stale in-flight snapshot responses after tenant switch', async () => {
  let resolveOld!: (value: unknown) => void;
  (javaApi.get as jest.Mock)
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveOld = resolve;
        }),
    )
    .mockImplementationOnce(async () => ({
      status: 200,
      headers: { etag: 'W/"activity-features-2"' },
      data: makeSnapshot('2', { sparring: true }),
    }));

  const { rerender, unmount } = await renderHook(() => useFeatureFlagRuntime());
  await flush();

  mockAuth.activeTenant = { tenantId: 'tenant-b' };
  await rerender({});
  await flush();

  await act(async () => {
    resolveOld({
      status: 200,
      headers: {},
      data: makeSnapshot('99', { sparring: false }),
    });
  });
  await flush();

  expect(queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey)?.version).toBe('2');
  expect(queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey)?.features.sparring).toBe(true);
  await unmount();
});

it('keeps last confirmed snapshot and sets syncStatus=ERROR on refresh failure', async () => {
  const { result, unmount } = await renderHook(
    () => {
      useFeatureFlagRuntime();
      return useFeatureFlagState('sparring');
    },
    { wrapper },
  );
  await flush();
  expect(result.current.status).toBe('ENABLED');
  expect(result.current.syncStatus).toBe('IDLE');

  (javaApi.get as jest.Mock).mockRejectedValueOnce(new Error('network error'));
  await act(async () => {
    retryFeatureFlagSync();
  });
  await flush();

  expect(result.current.status).toBe('ENABLED');
  expect(result.current.syncStatus).toBe('ERROR');
  expect(queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey)?.version).toBe('1');
  await unmount();
});
