import { connectivity, needsRecovery } from './connectivity';

export type RecoveryTriggerReason =
  | 'network-restored'
  | 'app-foreground'
  | 'http-response'
  | 'pull-to-refresh'
  | 'manual'
  | 'auto-retry';

export type VerifySessionOutcome = 'verified' | 'retry' | 'auth-invalid';

export type ConnectionRecoveryDeps = {
  hasSession: () => boolean;
  verifySession: () => Promise<VerifySessionOutcome>;
  syncCapabilities?: () => Promise<void>;
  refetchActiveQueries?: () => Promise<void>;
};

const BACKOFF_DELAYS_MS = [0, 2_000, 4_000, 8_000, 16_000, 30_000, 60_000] as const;
const RECONNECTED_BANNER_MS = 2_500;

let deps: ConnectionRecoveryDeps | null = null;
let appActive = true;
let attempt = 0;
let generation = 0;
let inFlight: Promise<boolean> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectedTimer: ReturnType<typeof setTimeout> | null = null;
let wasDegraded = false;

function clearRetryTimer(): void {
  if (retryTimer !== null) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
}

function clearReconnectedTimer(): void {
  if (reconnectedTimer !== null) {
    clearTimeout(reconnectedTimer);
    reconnectedTimer = null;
  }
}

function computeDelayMs(currentAttempt: number): number {
  const index = Math.min(currentAttempt, BACKOFF_DELAYS_MS.length - 1);
  const base = BACKOFF_DELAYS_MS[index];
  if (base === 0) return 0;
  return Math.round(base * (0.8 + Math.random() * 0.4));
}

function canAttemptRecovery(): boolean {
  const state = connectivity.getSnapshot();
  if (!state.deviceOnline || !appActive) return false;
  if (!deps?.hasSession()) return false;
  return needsRecovery(state);
}

function scheduleNextRetry(): void {
  clearRetryTimer();
  if (!canAttemptRecovery()) return;

  const delay = computeDelayMs(attempt);
  const scheduledGeneration = generation;
  attempt += 1;

  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (scheduledGeneration !== generation) return;
    void connectionRecovery.trigger('auto-retry');
  }, delay);
}

async function executeRecovery(): Promise<boolean> {
  if (!deps) return false;
  const activeGeneration = generation;
  const stateBefore = connectivity.getSnapshot();
  if (needsRecovery(stateBefore) || !stateBefore.deviceOnline) {
    wasDegraded = true;
  }

  connectivity.setReconnecting(true);

  try {
    const outcome = await deps.verifySession();
    if (activeGeneration !== generation) {
      return false;
    }

    if (outcome === 'auth-invalid') {
      clearRetryTimer();
      attempt = 0;
      wasDegraded = false;
      connectivity.setReconnecting(false);
      return false;
    }

    if (outcome === 'retry') {
      connectivity.setReconnecting(false);
      if (attempt === 0) attempt = 1;
      if (attempt === 0) attempt = 1;
    scheduleNextRetry();
      return false;
    }

    // Verified successfully.
    clearRetryTimer();
    attempt = 0;
    connectivity.setReconnecting(false);
    connectivity.setBackendReachable(true);

    if (wasDegraded) {
      wasDegraded = false;
      clearReconnectedTimer();
      connectivity.markReconnected();
      reconnectedTimer = setTimeout(() => {
        reconnectedTimer = null;
        connectivity.clearReconnected();
      }, RECONNECTED_BANNER_MS);
    }

    await Promise.allSettled([
      deps.syncCapabilities?.() ?? Promise.resolve(),
      deps.refetchActiveQueries?.() ?? Promise.resolve(),
    ]);

    return true;
  } catch {
    if (activeGeneration !== generation) return false;
    connectivity.setReconnecting(false);
    if (attempt === 0) attempt = 1;
    scheduleNextRetry();
    return false;
  } finally {
    inFlight = null;
  }
}

export const connectionRecovery = {
  configure(nextDeps: ConnectionRecoveryDeps): () => void {
    deps = nextDeps;
    return () => {
      if (deps === nextDeps) {
        deps = null;
      }
    };
  },

  trigger(reason: RecoveryTriggerReason): Promise<boolean> {
    if (inFlight) return inFlight;

    if (!canAttemptRecovery()) {
      return Promise.resolve(false);
    }

    // Immediate triggers cancel any pending backoff timer and run now.
    if (reason !== 'auto-retry') {
      clearRetryTimer();
      if (reason === 'manual' || reason === 'pull-to-refresh') {
        attempt = 0;
      }
    }

    inFlight = executeRecovery();
    return inFlight;
  },

  onDeviceOnlineChanged(online: boolean): void {
    if (!online) {
      wasDegraded = true;
      clearRetryTimer();
      connectivity.setReconnecting(false);
      return;
    }
    if (needsRecovery()) {
      attempt = 0;
      void connectionRecovery.trigger('network-restored');
    }
  },

  onBackendUnreachable(): void {
    wasDegraded = true;
    if (connectivity.getSnapshot().deviceOnline && appActive && !inFlight && retryTimer === null) {
      // Attempt 0 is immediate (0ms) or next backoff if already retrying.
      scheduleNextRetry();
    }
  },

  setAppActive(active: boolean): void {
    appActive = active;
    if (!active) {
      clearRetryTimer();
      connectivity.setReconnecting(false);
      return;
    }
    if (needsRecovery()) {
      attempt = 0;
      void connectionRecovery.trigger('app-foreground');
    }
  },

  cancel(): void {
    generation += 1;
    attempt = 0;
    wasDegraded = false;
    clearRetryTimer();
    clearReconnectedTimer();
    connectivity.setReconnecting(false);
    connectivity.clearReconnected();
  },

  reset(): void {
    connectionRecovery.cancel();
    appActive = true;
    inFlight = null;
    deps = null;
  },
};
