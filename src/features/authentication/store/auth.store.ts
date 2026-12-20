import { create } from 'zustand';

import type { PermissionValue } from '@/features/authorization/domain/permissions';
import { buildPermissionSignature } from '@/infrastructure/query/sqliteQueryCache';

import type { AuthResponse } from '../api/auth.dto';
import { deriveAuthStatus } from '../domain/deriveAuthStatus';
import type {
  AuthSnapshot,
  AuthStatus,
  AuthUser,
  TenantInfo,
  UserContext,
} from '../domain/auth.types';

export type AuthzStatus = 'unknown' | 'loading' | 'ready' | 'stale';

type AuthState = {
  accessToken: string | null;
  user: AuthUser | null;
  permissionSet: ReadonlySet<PermissionValue>;
  permissionSignature: string;
  authzStatus: AuthzStatus;
  platformOwner: boolean;
  lastVerifiedAt: number | null;
  activeTenant: TenantInfo | null;
  availableTenants: TenantInfo[];
  requiresTenantSelection: boolean;
  activeContext: UserContext | null;
  availableContexts: UserContext[];
  requiresContextSelection: boolean;
  status: AuthStatus;
  recoveryMessage: string | null;
  /** True while running from the stored snapshot without server confirmation (opened offline). */
  offlineSession: boolean;
  setOfflineSession: (offlineSession: boolean) => void;
  applyResponse: (response: AuthResponse, accessToken?: string) => void;
  hydrate: (accessToken: string, snapshot: AuthSnapshot) => void;
  updatePersonFaceImage: (personId: string, faceImagePath: string | null) => void;
  setAnonymous: () => void;
  setRecoverableError: (message: string) => void;
  setBootstrapping: () => void;
};

const EMPTY_PERMISSION_SET: ReadonlySet<PermissionValue> = new Set();

function deriveAuthzFields(
  user: AuthUser | null,
  authzStatus: AuthzStatus,
  lastVerifiedAt: number | null,
) {
  const permissions = user?.permissions ?? [];
  return {
    permissionSet:
      permissions.length > 0
        ? new Set<PermissionValue>(permissions)
        : EMPTY_PERMISSION_SET,
    permissionSignature: buildPermissionSignature(permissions),
    authzStatus,
    platformOwner: Boolean(
      (user as (AuthUser & { platformOwner?: boolean }) | null)?.platformOwner,
    ),
    lastVerifiedAt,
  };
}

const EMPTY_AUTH = {
  accessToken: null,
  user: null,
  permissionSet: EMPTY_PERMISSION_SET,
  permissionSignature: 'none',
  authzStatus: 'unknown' as AuthzStatus,
  platformOwner: false,
  lastVerifiedAt: null as number | null,
  activeTenant: null,
  availableTenants: [] as TenantInfo[],
  requiresTenantSelection: false,
  activeContext: null,
  availableContexts: [] as UserContext[],
  requiresContextSelection: false,
  recoveryMessage: null,
  offlineSession: false,
};

export const useAuthStore = create<AuthState>()((set, get) => ({
  ...EMPTY_AUTH,
  status: 'bootstrapping',

  applyResponse: (response, nextAccessToken) => {
    const accessToken = nextAccessToken ?? response.accessToken ?? get().accessToken;
    const activeTenant = response.activeTenant ?? null;
    const requiresTenantSelection = response.requiresTenantSelection ?? !activeTenant;
    const status = deriveAuthStatus(
      accessToken,
      response.user,
      response.activeContext,
      response.requiresContextSelection,
      activeTenant,
      requiresTenantSelection,
    );
    set({
      accessToken,
      user: response.user,
      ...deriveAuthzFields(response.user, 'ready', Date.now()),
      activeTenant,
      availableTenants: response.availableTenants ?? [],
      requiresTenantSelection,
      activeContext: response.activeContext,
      availableContexts: response.availableContexts ?? [],
      requiresContextSelection: response.requiresContextSelection,
      status,
      recoveryMessage: null,
      offlineSession: false,
    });
  },

  hydrate: (accessToken, snapshot) => {
    const activeTenant = snapshot.activeTenant ?? null;
    const requiresTenantSelection = snapshot.requiresTenantSelection ?? !activeTenant;
    set({
      accessToken,
      user: snapshot.user,
      ...deriveAuthzFields(snapshot.user, 'stale', null),
      activeTenant,
      availableTenants: snapshot.availableTenants ?? [],
      requiresTenantSelection,
      activeContext: snapshot.activeContext,
      availableContexts: snapshot.availableContexts,
      requiresContextSelection: snapshot.requiresContextSelection,
      status: deriveAuthStatus(
        accessToken,
        snapshot.user,
        snapshot.activeContext,
        snapshot.requiresContextSelection,
        activeTenant,
        requiresTenantSelection,
      ),
      recoveryMessage: null,
    });
  },

  updatePersonFaceImage: (personId, faceImagePath) => {
    const updateContext = (context: UserContext | null) =>
      context?.personId === personId ? { ...context, faceImagePath } : context;
    set((state) => ({
      activeContext: updateContext(state.activeContext),
      availableContexts: state.availableContexts.map((context) =>
        updateContext(context)!,
      ),
    }));
  },

  setOfflineSession: (offlineSession) =>
    set((state) => ({
      offlineSession,
      authzStatus: offlineSession && state.user ? 'stale' : state.authzStatus,
    })),
  setAnonymous: () =>
    set({ ...EMPTY_AUTH, status: 'anonymous', authzStatus: 'ready' }),
  setRecoverableError: (recoveryMessage) =>
    set({ status: 'recoverable-error', recoveryMessage }),
  setBootstrapping: () =>
    set({ status: 'bootstrapping', authzStatus: 'loading', recoveryMessage: null }),
}));

export const authStore = {
  getAccessToken: () => useAuthStore.getState().accessToken,
  getState: () => useAuthStore.getState(),
};

export const selectIsAuthenticated = (state: AuthState) =>
  state.status === 'authenticated'
  || state.status === 'selecting-context'
  || state.status === 'selecting-tenant';
export const selectCurrentUserId = (state: AuthState) => state.user?.userId ?? null;
export const selectCurrentTenantId = (state: AuthState) => state.activeTenant?.tenantId ?? null;
export const selectCurrentPersonId = (state: AuthState) =>
  state.activeContext?.personId ?? null;
export const selectCurrentContextType = (state: AuthState) =>
  state.activeContext?.relationshipType ?? null;
export const selectCurrentUserCode = (state: AuthState) =>
  state.activeContext?.personCode ?? undefined;
export const selectPermissionSet = (state: AuthState) => state.permissionSet;
export const selectPermissionSignature = (state: AuthState) =>
  state.permissionSignature;
export const selectAuthzStatus = (state: AuthState) => state.authzStatus;
export const selectPlatformOwner = (state: AuthState) => state.platformOwner;
