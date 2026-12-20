import { act, renderHook } from '@testing-library/react-native';
import { onlineManager } from '@tanstack/react-query';
import { AppState } from 'react-native';
import { fetch as expoFetch } from 'expo/fetch';
import { queryClient } from '@/infrastructure/query/queryClient';
import { javaApi } from '@/infrastructure/http/httpClient';
import { acceptFeatureSnapshot, featureFlagsKey } from '../featureFlags';
import { useFeatureFlagRuntime } from './useFeatureFlagRuntime';
import type { FeatureSnapshot } from '../domain/featureSnapshot';
const mockAuth = { user: { userId: 'user-a' }, activeTenant: { tenantId: 'tenant-a' }, status: 'authenticated', accessToken: 'token' };
const mockNetwork = { isConnected: true, isInternetReachable: true };
jest.mock('@/features/authentication', () => {
 const useAuthStore = (select: (state: typeof mockAuth) => unknown) => select(mockAuth);
 useAuthStore.getState = () => mockAuth;
 return { useAuthStore };
});
jest.mock('expo-network', () => ({ useNetworkState: () => mockNetwork }));
jest.mock('expo/fetch', () => ({ fetch: jest.fn() }));
jest.mock('@/infrastructure/http/httpClient', () => ({ javaApi: { get: jest.fn(), interceptors: { response: { use: jest.fn(() => 1), eject: jest.fn() } } } }));
jest.mock('./featureSnapshotStorage', () => ({ readFeatureSnapshot: jest.fn(async () => undefined), persistFeatureSnapshot: jest.fn(async () => undefined) }));
let signal: AbortSignal;
let deliver: ((value: { done: boolean; value?: Uint8Array }) => void) | undefined;
let changeState: (state: string) => void;
const fresh = (version: string) => ({ scope: 'GLOBAL', version, updatedAt: 'now', verifiedAt: Date.now(), features: { sparring: false } });
async function flush() { await act(async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); }); }
beforeEach(() => {
 jest.useFakeTimers(); queryClient.clear(); jest.clearAllMocks();
 Object.defineProperty(AppState, 'currentState', { value: 'active', writable: true, configurable: true });
 mockAuth.user = { userId: 'user-a' }; mockAuth.activeTenant = { tenantId: 'tenant-a' };
 mockNetwork.isConnected = true; mockNetwork.isInternetReachable = true; onlineManager.setOnline(true);
 jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, callback) => {
  changeState = callback as (state: string) => void;
  return { remove: jest.fn() };
 });
 (expoFetch as jest.Mock).mockImplementation(async (_url, options) => {
  signal = options.signal;
  const reader = {
   read: () => new Promise(resolve => { deliver = resolve; signal.addEventListener('abort', () => resolve({ done: true }), { once: true }); }),
   cancel: async () => { deliver?.({ done: true }); }, releaseLock: jest.fn(),
  };
  return { ok: true, status: 200, body: { getReader: () => reader } };
 });
 (javaApi.get as jest.Mock).mockImplementation(async () => ({ data: fresh('1') }));
});
afterEach(() => { jest.restoreAllMocks(); queryClient.clear(); jest.useRealTimers(); });
it('opens one stream, applies complete snapshots and expires without route requests', async () => {
 const { rerender, unmount } = await renderHook(() => useFeatureFlagRuntime());
 await flush(); await rerender({}); await flush();
 expect(expoFetch).toHaveBeenCalledTimes(1);
 expect(javaApi.get).not.toHaveBeenCalled();
 await act(async () => { deliver?.({ done: false, value: new TextEncoder().encode('event: feature-flags\ndata: ' + JSON.stringify(fresh('7')) + '\n\n') }); });
 await flush();
 expect(queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey)?.version).toBe('7');
 // Expiry is independent of whether the stream remains open.
 await act(async () => { jest.advanceTimersByTime(60000); }); await flush();
 expect(queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey)?.verifiedAt).toBe(0);
 await unmount(); expect(signal.aborted).toBe(true);
});
it('stops when offline and reconnects once the network returns', async () => {
 const { rerender, unmount } = await renderHook(() => useFeatureFlagRuntime()); await flush();
 const firstSignal = signal;
 // Network ownership lives in useNetworkStatusRuntime, which feeds onlineManager.
 await act(async () => { onlineManager.setOnline(false); }); await flush();
 expect(firstSignal.aborted).toBe(true);
 await act(async () => { jest.advanceTimersByTime(30000); }); await flush();
 expect(expoFetch).toHaveBeenCalledTimes(1);
 await act(async () => { onlineManager.setOnline(true); }); await flush();
 expect(expoFetch).toHaveBeenCalledTimes(2);
 await unmount();
});
it('rejects old-session data after tenant switch', async () => {
 const { rerender, unmount } = await renderHook(() => useFeatureFlagRuntime()); await flush();
 const oldDeliver = deliver, oldSignal = signal;
 mockAuth.activeTenant = { tenantId: 'tenant-b' };
 await rerender({}); await flush();
 expect(oldSignal.aborted).toBe(true);
 await act(async () => { oldDeliver?.({ done: false, value: new TextEncoder().encode('event: feature-flags\ndata: ' + JSON.stringify(fresh('99')) + '\n\n') }); });
 await flush(); expect(queryClient.getQueryData(featureFlagsKey)).toBeUndefined();
 await unmount();
});

it('a mutation snapshot renews the same cache freshness timer', async () => {
 const { unmount } = await renderHook(() => useFeatureFlagRuntime()); await flush();
 await act(async () => { deliver?.({ done: false, value: new TextEncoder().encode('event: feature-flags\ndata: ' + JSON.stringify(fresh('7')) + '\n\n') }); });
 await flush();
 await act(async () => { jest.advanceTimersByTime(30000); acceptFeatureSnapshot(fresh('8')); }); await flush();
 await act(async () => { jest.advanceTimersByTime(30000); }); await flush();
 expect(queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey)?.verifiedAt).toBeGreaterThan(0);
 await act(async () => { jest.advanceTimersByTime(30000); }); await flush();
 expect(queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey)?.verifiedAt).toBe(0);
 await unmount();
});
it('a hung stream opening falls back once and is aborted instead of remaining stuck', async () => {
 let openingSignal: AbortSignal | undefined;
 (expoFetch as jest.Mock).mockImplementation((_url, options) => {
  openingSignal = options.signal;
  return new Promise((_resolve, reject) => options.signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true }));
 });
 const { unmount } = await renderHook(() => useFeatureFlagRuntime()); await flush();
 await act(async () => { jest.advanceTimersByTime(5000); }); await flush();
 expect(javaApi.get).toHaveBeenCalledTimes(1);
 await act(async () => { jest.advanceTimersByTime(10000); }); await flush();
 expect(openingSignal?.aborted).toBe(true);
 await unmount();
});
