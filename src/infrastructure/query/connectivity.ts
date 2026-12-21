import { useSyncExternalStore } from 'react';

/**
 * Single source of truth for "can we talk to the backend right now".
 * Pure module (no React Native imports) so the HTTP client can use it.
 *
 * - deviceOnline: the OS reports a usable network.
 * - backendReachable: the last HTTP exchange reached the server (any status code).
 * - sessionVerified: false while the app runs from the stored session snapshot
 *   (opened offline) and the server has not yet confirmed it.
 */
export type ConnectivitySnapshot = {
  deviceOnline: boolean;
  backendReachable: boolean;
  sessionVerified: boolean;
  reconnecting: boolean;
  reconnectedAt: number | null;
};

export type ConnectivityMode =
  | 'online'
  | 'offline'
  | 'backend-unreachable'
  | 'reconnecting'
  | 'unverified-session'
  | 'reconnected';

let snapshot: ConnectivitySnapshot = {
  deviceOnline: true,
  backendReachable: true,
  sessionVerified: true,
  reconnecting: false,
  reconnectedAt: null,
};
const listeners = new Set<() => void>();

function update(partial: Partial<ConnectivitySnapshot>): void {
  const next = { ...snapshot, ...partial };
  if (
    next.deviceOnline === snapshot.deviceOnline &&
    next.backendReachable === snapshot.backendReachable &&
    next.sessionVerified === snapshot.sessionVerified &&
    next.reconnecting === snapshot.reconnecting &&
    next.reconnectedAt === snapshot.reconnectedAt
  ) {
    return;
  }
  snapshot = next;
  listeners.forEach((listener) => listener());
}

export const connectivity = {
  getSnapshot: (): ConnectivitySnapshot => snapshot,
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  setDeviceOnline(deviceOnline: boolean): void {
    // Regaining the network invalidates the old "unreachable" verdict.
    update(
      deviceOnline
        ? { deviceOnline, backendReachable: true }
        : { deviceOnline, reconnecting: false, reconnectedAt: null },
    );
  },
  setBackendReachable: (backendReachable: boolean): void =>
    update(backendReachable ? { backendReachable } : { backendReachable, reconnectedAt: null }),
  setSessionVerified: (sessionVerified: boolean): void =>
    update(sessionVerified ? { sessionVerified } : { sessionVerified, reconnectedAt: null }),
  setReconnecting: (reconnecting: boolean): void =>
    update(reconnecting ? { reconnecting, reconnectedAt: null } : { reconnecting }),
  markReconnected: (at: number = Date.now()): void =>
    update({ reconnecting: false, backendReachable: true, reconnectedAt: at }),
  clearReconnected: (): void => update({ reconnectedAt: null }),
  reset(): void {
    update({
      deviceOnline: true,
      backendReachable: true,
      sessionVerified: true,
      reconnecting: false,
      reconnectedAt: null,
    });
  },
};

export function needsRecovery(state: ConnectivitySnapshot = snapshot): boolean {
  return !state.backendReachable || !state.sessionVerified;
}

export function getConnectivityMode(state: ConnectivitySnapshot = snapshot): ConnectivityMode {
  if (!state.deviceOnline) return 'offline';
  if (state.reconnecting) return 'reconnecting';
  if (!state.sessionVerified) return 'unverified-session';
  if (!state.backendReachable) return 'backend-unreachable';
  if (state.reconnectedAt !== null) return 'reconnected';
  return 'online';
}

/** Writes are refused locally when the device is offline or the session is unverified. */
export function isWriteBlocked(state: ConnectivitySnapshot = snapshot): boolean {
  return !state.deviceOnline || !state.sessionVerified;
}

export function useConnectivity(): ConnectivitySnapshot {
  return useSyncExternalStore(connectivity.subscribe, connectivity.getSnapshot, connectivity.getSnapshot);
}

export function useConnectivityMode(): ConnectivityMode {
  return getConnectivityMode(useConnectivity());
}

/** True when the UI should disable actions that need the server. */
export function useIsReadOnly(): boolean {
  return isWriteBlocked(useConnectivity());
}

export class OfflineWriteError extends Error {
  readonly isOfflineWrite = true;
  constructor() {
    super('Ứng dụng đang ở chế độ ngoại tuyến. Thao tác này cần kết nối mạng.');
    this.name = 'OfflineWriteError';
  }
}

export function isOfflineWriteError(error: unknown): error is OfflineWriteError {
  return error instanceof OfflineWriteError;
}

/**
 * Offline condition for one action. Shared primitives call this with their
 * `requiresNetwork` prop and OR the result into their existing `disabled` state,
 * so business/permission conditions can later be OR-ed in the same place.
 */
export function useNetworkBlocked(requiresNetwork: boolean | undefined): boolean {
  const readOnly = useIsReadOnly();
  return Boolean(requiresNetwork) && readOnly;
}
