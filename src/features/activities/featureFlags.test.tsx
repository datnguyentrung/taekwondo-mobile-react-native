import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import { javaApi } from '@/infrastructure/http/httpClient';
import {
  acceptFeatureSnapshot,
  featureFlagsKey,
  getFeatureFlag,
  handleFeatureDisabled,
  resetFeatureFlagSession,
  startFeatureFlagSession,
  useFeatureFlag,
  useFeatureFlagState,
  useFeatureFlags,
  useUpdateFeatureFlag,
} from './featureFlags';
import type { FeatureSnapshot } from './domain/featureSnapshot';

jest.mock('@/infrastructure/http/httpClient', () => ({
  javaApi: { put: jest.fn(), get: jest.fn() },
  configureFeatureFlagHttp: jest.fn(() => jest.fn()),
}));
jest.mock('./services/featureSnapshotStorage', () => ({
  persistFeatureSnapshot: jest.fn(async () => undefined),
}));

function deferred() {
  let resolve!: (value: { data: FeatureSnapshot }) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<{ data: FeatureSnapshot }>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const snapshot = (
  version: string,
  features: Record<string, boolean> = { first: true, second: true },
  verifiedAt = Date.now(),
): FeatureSnapshot => ({
  scope: 'GLOBAL',
  version,
  updatedAt: 'now',
  verifiedAt,
  features,
});

function client() {
  return new QueryClient({
    defaultOptions: {
      mutations: { retry: false, gcTime: 0 },
      queries: { retry: false, gcTime: Infinity },
    },
  });
}

afterEach(() => {
  resetFeatureFlagSession();
});

it('keeps pending switches independent and applies only authoritative versioned responses', async () => {
  const first = deferred();
  const second = deferred();
  (javaApi.put as jest.Mock)
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise);
  const cache = client();
  cache.setQueryData(featureFlagsKey, snapshot('1'));

  const { result, unmount } = await renderHook(() => useUpdateFeatureFlag(), {
    wrapper: ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={cache}>{children}</QueryClientProvider>
    ),
  });

  let firstResult!: Promise<void>;
  let secondResult!: Promise<void>;
  await act(async () => {
    firstResult = result.current.mutateAsync({ id: 'first', enabled: false });
    secondResult = result.current.mutateAsync({ id: 'second', enabled: false });
    void firstResult.catch(() => undefined);
  });

  await waitFor(() => expect(result.current.pendingUpdates).toHaveLength(2));
  await act(async () => {
    second.resolve({ data: snapshot('2', { first: true, second: false }) });
    await secondResult;
  });
  await waitFor(() =>
    expect(result.current.pendingUpdates).toEqual([{ id: 'first', enabled: false }]),
  );
  expect(cache.getQueryData<FeatureSnapshot>(featureFlagsKey)?.features).toEqual({
    first: true,
    second: false,
  });

  await act(async () => {
    first.reject(new Error('offline'));
    await firstResult.catch(() => undefined);
  });
  await waitFor(() => expect(result.current.pendingUpdates).toEqual([]));
  expect(cache.getQueryData<FeatureSnapshot>(featureFlagsKey)?.version).toBe('2');
  await unmount();
  cache.clear();
});

it('read hooks never issue requests and distinguish unknown, absent and disabled', async () => {
  const cache = client();
  (javaApi.get as jest.Mock).mockClear();
  const { result, unmount } = await renderHook(
    () => [useFeatureFlag('absent'), useFeatureFlag('first')],
    {
      wrapper: ({ children }: PropsWithChildren) => (
        <QueryClientProvider client={cache}>{children}</QueryClientProvider>
      ),
    },
  );
  expect(result.current).toEqual([undefined, undefined]);
  await act(async () => {
    acceptFeatureSnapshot(snapshot('1', { first: false, second: true }), cache);
  });
  await waitFor(() => expect(result.current).toEqual([true, false]));
  expect(javaApi.get).not.toHaveBeenCalled();
  await unmount();
  cache.clear();
});

it('older responses cannot overwrite newer snapshots and cached snapshots do not expire after 60s', async () => {
  const cache = client();
  acceptFeatureSnapshot(snapshot('4'), cache);
  acceptFeatureSnapshot(snapshot('3', { first: false, second: false }), cache);
  expect(cache.getQueryData<FeatureSnapshot>(featureFlagsKey)?.version).toBe('4');

  const oldVerifiedAt = Date.now() - 120_000;
  acceptFeatureSnapshot(snapshot('5', { first: true, second: false }, oldVerifiedAt), cache);

  const { result, unmount } = await renderHook(
    () => ({
      flagState: useFeatureFlagState('first'),
      flags: useFeatureFlags(),
    }),
    {
      wrapper: ({ children }: PropsWithChildren) => (
        <QueryClientProvider client={cache}>{children}</QueryClientProvider>
      ),
    },
  );

  expect(result.current.flagState.status).toBe('ENABLED');
  expect(result.current.flagState.enabled).toBe(true);
  expect(result.current.flagState.syncStatus).toBe('IDLE');
  expect(result.current.flags.data).toEqual({ first: true, second: false });
  await unmount();
  cache.clear();
});

it('marks featureId disabled locally on 403 FEATURE_DISABLED while keeping other features unknown when uncached', async () => {
  startFeatureFlagSession({ userId: 'u1', tenantId: 't1' });
  (javaApi.get as jest.Mock).mockReturnValue(new Promise(() => undefined));

  const cache = client();
  const { result, unmount } = await renderHook(
    () => [useFeatureFlagState('sparring'), useFeatureFlagState('student-list')],
    {
      wrapper: ({ children }: PropsWithChildren) => (
        <QueryClientProvider client={cache}>{children}</QueryClientProvider>
      ),
    },
  );

  expect(result.current[0].status).toBe('UNKNOWN');
  expect(result.current[1].status).toBe('UNKNOWN');

  await act(async () => {
    handleFeatureDisabled('sparring');
  });

  expect(result.current[0].status).toBe('DISABLED');
  expect(result.current[0].enabled).toBe(false);
  expect(result.current[1].status).toBe('UNKNOWN');
  expect(result.current[1].enabled).toBeUndefined();
  expect(getFeatureFlag('sparring')).toBe(false);
  await unmount();
  cache.clear();
});
