import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, type PropsWithChildren } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { useFeatureFlagRuntime } from '@/features/activities';
import { useAuthenticationRuntime } from '@/features/authentication';
import { initializeDatabase } from '@/infrastructure/database/database';
import { useMqttRuntime } from '@/infrastructure/mqtt';
import { useKioskCheckInCommand } from '@/features/sensor';
import { useBackendProbeRuntime, useNetworkStatusRuntime } from '@/infrastructure/query/networkStatus';
import { queryClient } from '@/infrastructure/query/queryClient';
import { purgeQueryCache } from '@/infrastructure/query/queryCacheStore';
import { ToastProvider } from '@/shared/ui/Toast';
import { OrientationRuntime } from './OrientationRuntime';

function DatabaseRuntime({ children }: PropsWithChildren) {
  useEffect(() => {
    void initializeDatabase()
      .then(() => purgeQueryCache())
      .catch((error: unknown) => {
        console.error('[Database] initialize failed', error);
      });
  }, []);

  return children;
}

function AuthRuntime({ children }: PropsWithChildren) {
  useNetworkStatusRuntime();
  useBackendProbeRuntime();
  useAuthenticationRuntime();
  useFeatureFlagRuntime();
  useMqttRuntime();
  useKioskCheckInCommand();
  return children;
}

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <QueryClientProvider client={queryClient}>
      <KeyboardProvider>
        <OrientationRuntime>
          <DatabaseRuntime>
            <AuthRuntime>
              <ToastProvider>{children}</ToastProvider>
            </AuthRuntime>
          </DatabaseRuntime>
        </OrientationRuntime>
      </KeyboardProvider>
    </QueryClientProvider>
  );
}
