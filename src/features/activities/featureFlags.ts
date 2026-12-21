import { useSyncExternalStore } from 'react';
import {
  onlineManager,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { javaApi } from '@/infrastructure/http/httpClient';
import { queryClient } from '@/infrastructure/query/queryClient';
import {
  compareFeatureVersions,
  isFeatureSnapshot,
  mergeFeatureSnapshot,
  type FeatureFlags,
  type FeatureSnapshot,
  type FeatureStatus,
  type FeatureSyncStatus,
} from './domain/featureSnapshot';
import { persistFeatureSnapshot } from './services/featureSnapshotStorage';

export type { FeatureFlags, FeatureStatus, FeatureSyncStatus } from './domain/featureSnapshot';

export const featureFlagsKey = ['activity-feature-flags'] as const;
const mutationKey = ['activity-feature-flags', 'update'] as const;
const FOREGROUND_COOLDOWN_MS = 60_000;
const VERSION_PATTERN = /^(0|[1-9][0-9]*)$/;

type FeatureUpdate = { id: string; enabled: boolean };
export type FeatureFlagSession = { userId: string; tenantId: string };
export type FeatureFlagSyncReason =
  | 'startup'
  | 'foreground'
  | 'reconnect'
  | 'version-header'
  | 'feature-disabled'
  | 'manual';

export type FeatureFlagSyncOptions = {
  force?: boolean;
  reason?: FeatureFlagSyncReason;
};

type RuntimeStoreSnapshot = {
  syncStatus: FeatureSyncStatus;
  overrideVersion: number;
};

let sessionGeneration = 0;
let activeSession: FeatureFlagSession | null = null;
let sessionAbortController: AbortController | null = null;
let lastSyncedAt = 0;
let lastEtag: string | undefined;
let inFlightSync: Promise<void> | null = null;
let pendingForceSync = false;
let pendingForceReason: FeatureFlagSyncReason | undefined;

const locallyDisabledFeatures = new Set<string>();
const storeListeners = new Set<() => void>();
let storeSnapshot: RuntimeStoreSnapshot = { syncStatus: 'IDLE', overrideVersion: 0 };

function emitStoreChange(): void {
  storeSnapshot = {
    syncStatus: storeSnapshot.syncStatus,
    overrideVersion: storeSnapshot.overrideVersion + 1,
  };
  for (const listener of storeListeners) {
    listener();
  }
}

function setSyncStatus(next: FeatureSyncStatus): void {
  if (storeSnapshot.syncStatus === next) return;
  storeSnapshot = {
    syncStatus: next,
    overrideVersion: storeSnapshot.overrideVersion,
  };
  for (const listener of storeListeners) {
    listener();
  }
}

function subscribeRuntimeStore(listener: () => void): () => void {
  storeListeners.add(listener);
  return () => {
    storeListeners.delete(listener);
  };
}

function getRuntimeStoreSnapshot(): RuntimeStoreSnapshot {
  return storeSnapshot;
}

function extractEtagHeader(headers: unknown): string | undefined {
  if (!headers || typeof headers !== 'object') return undefined;
  const getter = (headers as { get?: (name: string) => unknown }).get;
  if (typeof getter === 'function') {
    const value = getter.call(headers, 'etag');
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  for (const [key, value] of Object.entries(headers as Record<string, unknown>)) {
    if (key.toLowerCase() === 'etag' && typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return undefined;
}

function buildFallbackEtag(version: string): string {
  return `W/"activity-features-${version}"`;
}

export function getFeatureFlagSessionGeneration(): number {
  return sessionGeneration;
}

export function startFeatureFlagSession(session: FeatureFlagSession): number {
  resetFeatureFlagSession();
  activeSession = session;
  sessionAbortController = new AbortController();
  return sessionGeneration;
}

export function resetFeatureFlagSession(): void {
  sessionGeneration++;
  activeSession = null;
  sessionAbortController?.abort();
  sessionAbortController = null;
  lastSyncedAt = 0;
  lastEtag = undefined;
  inFlightSync = null;
  pendingForceSync = false;
  pendingForceReason = undefined;
  locallyDisabledFeatures.clear();
  queryClient.removeQueries({ queryKey: featureFlagsKey });
  setSyncStatus('IDLE');
  emitStoreChange();
}

export function acceptFeatureSnapshot(
  value: unknown,
  client: QueryClient = queryClient,
): FeatureSnapshot {
  if (!isFeatureSnapshot(value)) throw new Error('Invalid feature snapshot');
  const current = client.getQueryData<FeatureSnapshot>(featureFlagsKey);
  const serverTime = (value as FeatureSnapshot & { serverTime?: unknown }).serverTime;
  const normalized: FeatureSnapshot =
    typeof serverTime === 'number' && Number.isFinite(serverTime)
      ? {
          scope: value.scope,
          version: value.version,
          updatedAt: value.updatedAt,
          features: value.features,
          verifiedAt: Date.now() - Math.max(0, serverTime - value.verifiedAt),
        }
      : value;
  const next = mergeFeatureSnapshot(current, normalized);
  if (next !== current) {
    client.setQueryData(featureFlagsKey, next);
    void persistFeatureSnapshot(next).catch((error) =>
      console.warn('[FeatureFlags] Persistence failed', error),
    );
  }
  return next;
}

export function syncFeatureFlags(options?: FeatureFlagSyncOptions): Promise<void> {
  if (!activeSession) return Promise.resolve();

  const reason = options?.reason ?? 'manual';
  const force = options?.force ?? reason !== 'foreground';

  if (
    !force &&
    reason === 'foreground' &&
    lastSyncedAt > 0 &&
    Date.now() - lastSyncedAt < FOREGROUND_COOLDOWN_MS
  ) {
    return Promise.resolve();
  }

  if (!onlineManager.isOnline()) {
    if (!queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey) || force) {
      setSyncStatus('ERROR');
    }
    return Promise.resolve();
  }

  if (inFlightSync) {
    if (force) {
      pendingForceSync = true;
      pendingForceReason = reason;
    }
    return inFlightSync;
  }

  const generation = sessionGeneration;
  const signal = sessionAbortController?.signal;
  const current = queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey);
  const ifNoneMatch =
    lastEtag ?? (current ? buildFallbackEtag(current.version) : undefined);

  setSyncStatus('SYNCING');

  const request = javaApi
    .get('/activity-features/snapshot', {
      signal,
      headers: ifNoneMatch ? { 'If-None-Match': ifNoneMatch } : undefined,
      validateStatus: (status) => (status >= 200 && status < 300) || status === 304,
    })
    .then((response) => {
      if (generation !== sessionGeneration) return;
      const responseEtag = extractEtagHeader(response.headers);
      if (response.status === 304) {
        if (responseEtag) lastEtag = responseEtag;
        lastSyncedAt = Date.now();
        setSyncStatus('IDLE');
        return;
      }
      const next = acceptFeatureSnapshot(response.data, queryClient);
      locallyDisabledFeatures.clear();
      lastEtag = responseEtag ?? buildFallbackEtag(next.version);
      lastSyncedAt = Date.now();
      setSyncStatus('IDLE');
      emitStoreChange();
    })
    .catch(() => {
      if (generation !== sessionGeneration) return;
      setSyncStatus('ERROR');
    })
    .finally(() => {
      if (generation !== sessionGeneration) return;
      if (inFlightSync === request) {
        inFlightSync = null;
      }
      if (pendingForceSync) {
        const followUpReason = pendingForceReason ?? 'manual';
        pendingForceSync = false;
        pendingForceReason = undefined;
        void syncFeatureFlags({ force: true, reason: followUpReason });
      }
    });

  inFlightSync = request;
  return request;
}

export function retryFeatureFlagSync(): void {
  void syncFeatureFlags({ force: true, reason: 'manual' });
}

export function handleFeatureVersionHeader(version: string): void {
  if (!activeSession || !VERSION_PATTERN.test(version)) return;
  const current = queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey);
  if (!current || compareFeatureVersions(version, current.version) > 0) {
    void syncFeatureFlags({ force: true, reason: 'version-header' });
  }
}

export function handleFeatureDisabled(featureId: string | null): void {
  if (!activeSession) return;
  if (featureId) {
    locallyDisabledFeatures.add(featureId);
    const current = queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey);
    if (current && current.features[featureId] !== false) {
      queryClient.setQueryData<FeatureSnapshot>(featureFlagsKey, {
        ...current,
        features: { ...current.features, [featureId]: false },
      });
    }
    emitStoreChange();
  }
  void syncFeatureFlags({ force: true, reason: 'feature-disabled' });
}

const noopFeatureFlagsQueryFn = (): Promise<FeatureSnapshot> =>
  Promise.reject(new Error('Feature flags are populated via syncFeatureFlags'));

function resolveFeatureStatus(
  id: string | undefined,
  snapshot: FeatureSnapshot | undefined,
): FeatureStatus {
  if (!id) return 'UNKNOWN';
  if (locallyDisabledFeatures.has(id)) return 'DISABLED';
  if (!snapshot) return 'UNKNOWN';
  return snapshot.features[id] === false ? 'DISABLED' : 'ENABLED';
}

function statusToBoolean(status: FeatureStatus): boolean | undefined {
  if (status === 'ENABLED') return true;
  if (status === 'DISABLED') return false;
  return undefined;
}

export function useFeatureFlags() {
  const runtime = useSyncExternalStore(
    subscribeRuntimeStore,
    getRuntimeStoreSnapshot,
    getRuntimeStoreSnapshot,
  );
  const result = useQuery<FeatureSnapshot>({
    queryKey: featureFlagsKey,
    queryFn: noopFeatureFlagsQueryFn,
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  let data = result.data?.features;
  if (data && locallyDisabledFeatures.size > 0) {
    const merged: FeatureFlags = { ...data };
    for (const id of locallyDisabledFeatures) {
      merged[id] = false;
    }
    data = merged;
  }

  return {
    data,
    syncStatus: runtime.syncStatus,
    isSyncing: runtime.syncStatus === 'SYNCING',
    isError: result.isError || runtime.syncStatus === 'ERROR',
    retry: retryFeatureFlagSync,
  };
}

export function useFeatureFlagState(id: string | undefined) {
  const runtime = useSyncExternalStore(
    subscribeRuntimeStore,
    getRuntimeStoreSnapshot,
    getRuntimeStoreSnapshot,
  );
  const result = useQuery<FeatureSnapshot>({
    queryKey: featureFlagsKey,
    queryFn: noopFeatureFlagsQueryFn,
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
  });
  const status = resolveFeatureStatus(id, result.data);
  return {
    status,
    enabled: statusToBoolean(status),
    syncStatus: runtime.syncStatus,
    isSyncing: runtime.syncStatus === 'SYNCING',
    isError: runtime.syncStatus === 'ERROR',
    retry: retryFeatureFlagSync,
  };
}

export function useFeatureFlag(id: string | undefined): boolean | undefined {
  return useFeatureFlagState(id).enabled;
}

export function getFeatureFlag(id: string): boolean | undefined {
  const value = queryClient.getQueryData<FeatureSnapshot>(featureFlagsKey);
  return statusToBoolean(resolveFeatureStatus(id, value));
}

export function useUpdateFeatureFlag() {
  const client = useQueryClient();
  const pendingUpdates = useMutationState({
    filters: { mutationKey, status: 'pending' },
    select: (mutation) => mutation.state.variables as FeatureUpdate,
  });
  const mutation = useMutation({
    mutationKey,
    mutationFn: async ({ id, enabled }: FeatureUpdate) => {
      const generation = sessionGeneration;
      const response = await javaApi.put(
        '/activity-features/' + encodeURIComponent(id),
        { enabled },
      );
      if (generation === sessionGeneration) {
        const next = acceptFeatureSnapshot(response.data, client);
        const responseEtag = extractEtagHeader(response.headers);
        lastEtag = responseEtag ?? buildFallbackEtag(next.version);
        lastSyncedAt = Date.now();
      }
    },
  });
  return { mutateAsync: mutation.mutateAsync, pendingUpdates };
}
