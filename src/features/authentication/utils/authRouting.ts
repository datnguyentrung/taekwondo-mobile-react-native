import { Platform } from 'react-native';

import type { AuthResponse } from '../api/auth.dto';

export type AuthDestination =
  | '/(auth)/login'
  | '/(context)/select'
  | '/(app)/(tabs)'
  | '/tkd';

export function getAuthenticatedHomeRoute(): '/(app)/(tabs)' | '/tkd' {
  return Platform.OS === 'web' ? '/tkd' : '/(app)/(tabs)';
}

export function routeAfterAuthResponse(response: AuthResponse): AuthDestination {
  if (response.requiresTenantSelection || !response.activeTenant) {
    return '/(context)/select';
  }
  return response.requiresContextSelection || !response.activeContext
    ? '/(context)/select'
    : getAuthenticatedHomeRoute();
}
