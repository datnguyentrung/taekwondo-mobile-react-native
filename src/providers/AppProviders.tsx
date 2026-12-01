import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, type PropsWithChildren } from 'react';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { useFeatureFlagRuntime } from '@/features/activities';
import { useAuthenticationRuntime } from '@/features/authentication';
import { initializeDatabase } from '@/infrastructure/database/database';
import { useMqttRuntime } from '@/infrastructure/mqtt';
import { useKioskCheckInCommand } from '@/features/sensor';
import { queryClient } from '@/infrastructure/query/queryClient';
import { ToastProvider } from '@/shared/ui/Toast';
import { OrientationRuntime } from './OrientationRuntime';

function DatabaseRuntime({ children }: PropsWithChildren) {
  useEffect(() => {
    void initializeDatabase().catch((error: unknown) => {
      console.error('[Database] initialize failed', error);
    });
  }, []);

  return children;
}

function AuthRuntime({ children }: PropsWithChildren) {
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
