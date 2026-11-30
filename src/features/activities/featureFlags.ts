import { useMutation, useMutationState, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { javaApi } from '@/infrastructure/http/httpClient';
import { queryClient } from '@/infrastructure/query/queryClient';
import { featureSnapshotIsFresh, isFeatureSnapshot, mergeFeatureSnapshot, type FeatureSnapshot } from './domain/featureSnapshot';
import { persistFeatureSnapshot } from './services/featureSnapshotStorage';
export type { FeatureFlags } from './domain/featureSnapshot';
export const featureFlagsKey = ['activity-feature-flags'] as const;
const mutationKey = ['activity-feature-flags', 'update'] as const;
type FeatureUpdate = { id: string; enabled: boolean };
let sessionGeneration = 0;
let retryRuntime: (() => void) | undefined;
export function registerFeatureFlagRetry(callback: () => void): () => void {
  retryRuntime = callback;
  return () => { if (retryRuntime === callback) retryRuntime = undefined; };
}
export function retryFeatureFlagSync(): void { retryRuntime?.(); }
export function resetFeatureFlagSession() {
  sessionGeneration++;
  queryClient.removeQueries({ queryKey: featureFlagsKey });
}
export function acceptFeatureSnapshot(value: unknown, client: QueryClient = queryClient): FeatureSnapshot {
  if (!isFeatureSnapshot(value)) throw new Error('Invalid feature snapshot');
  const current = client.getQueryData<FeatureSnapshot>(featureFlagsKey);
  const serverTime = (value as FeatureSnapshot & { serverTime?: unknown }).serverTime;
  const normalized: FeatureSnapshot = typeof serverTime === 'number' && Number.isFinite(serverTime)
    ? { scope: value.scope, version: value.version, updatedAt: value.updatedAt, features: value.features,
        verifiedAt: Date.now() - Math.max(0, serverTime - value.verifiedAt) }
    : value;
  const next = mergeFeatureSnapshot(current, normalized);
  if (next !== current) {
    client.setQueryData(featureFlagsKey, next);
    void persistFeatureSnapshot(next).catch(error => console.warn('[FeatureFlags] Persistence failed', error));
  }
  return next;
}
const noopFeatureFlagsQueryFn = (): Promise<FeatureSnapshot> =>
  Promise.reject(new Error('Feature flags are populated via acceptFeatureSnapshot'));

export function useFeatureFlags() {
  const result = useQuery<FeatureSnapshot>({
    queryKey: featureFlagsKey,
    queryFn: noopFeatureFlagsQueryFn,
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const fresh = featureSnapshotIsFresh(result.data);
  return { data: fresh ? result.data?.features : undefined,
    isError: result.isError || (!!result.data && !fresh) };
}
export function useFeatureFlag(id: string | undefined): boolean | undefined {
  const result = useQuery<FeatureSnapshot, Error, boolean | undefined>({
    queryKey: featureFlagsKey,
    queryFn: noopFeatureFlagsQueryFn,
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
    select: snapshot => featureSnapshotIsFresh(snapshot) && id ? snapshot.features[id] !== false : undefined,
  });
  return result.data;
}
export function getFeatureFlag(id: string): boolean | undefined {
  const value = queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey);
  return featureSnapshotIsFresh(value) ? value!.features[id] !== false : undefined;
}
export function useUpdateFeatureFlag() {
  const client = useQueryClient();
  const pendingUpdates = useMutationState({ filters: { mutationKey, status: 'pending' },
    select: mutation => mutation.state.variables as FeatureUpdate });
  const mutation = useMutation({ mutationKey,
    mutationFn: async ({ id, enabled }: FeatureUpdate) => {
      const generation = sessionGeneration;
      const response = await javaApi.put('/activity-features/' + encodeURIComponent(id), { enabled });
      if (generation === sessionGeneration) acceptFeatureSnapshot(response.data, client);
    },
  });
  return { mutateAsync: mutation.mutateAsync, pendingUpdates };
}
