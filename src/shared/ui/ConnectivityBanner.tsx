import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useMemo, type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  useConnectivityMode,
  type ConnectivityMode,
} from '@/infrastructure/query/connectivity';
import { connectionRecovery } from '@/infrastructure/query/connectionRecovery';
import { useTheme } from '@/shared/hooks/useTheme';
import { ThemedText } from '@/shared/ui/ThemedText';

const MESSAGES: Record<Exclude<ConnectivityMode, 'online'>, string> = {
  offline: 'Không có kết nối mạng',
  'backend-unreachable': 'Mất kết nối máy chủ. Hệ thống sẽ tự động kết nối lại',
  reconnecting: 'Đang kết nối lại...',
  'unverified-session': 'Đang xác minh phiên đăng nhập',
  reconnected: 'Đã kết nối lại',
};

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatUpdatedAt(timestamp: number): string {
  const date = new Date(timestamp);
  return `${pad(date.getHours())}:${pad(date.getMinutes())} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

/** Newest successful fetch among queries that currently show data. */
export function latestActiveDataUpdatedAt(queryClient: QueryClient): number | null {
  let latest = 0;
  for (const query of queryClient.getQueryCache().findAll({ type: 'active' })) {
    if (query.state.data !== undefined && query.state.dataUpdatedAt > latest) {
      latest = query.state.dataUpdatedAt;
    }
  }
  return latest > 0 ? latest : null;
}

type BannerProps = {
  /** Screen-specific timestamp (e.g. `query.dataUpdatedAt`). Falls back to the newest active query. */
  updatedAt?: number | null;
  /** Adds the status-bar inset; used by the global host only. */
  withTopInset?: boolean;
};

/** Offline / unreachable-backend / unverified-session notice. Renders nothing when online. */
export function ConnectivityBanner({ updatedAt, withTopInset = false }: BannerProps) {
  const mode = useConnectivityMode();
  const queryClient = useQueryClient();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const last = useMemo(
    () => (mode === 'online' ? null : updatedAt ?? latestActiveDataUpdatedAt(queryClient)),
    // Recomputed whenever the mode changes; the timestamp only matters while degraded.
    [mode, updatedAt, queryClient],
  );

  if (mode === 'online') return null;

  const showTimestamp = mode !== 'reconnected' && Boolean(last);
  const canManualRetry = mode === 'backend-unreachable' || mode === 'unverified-session';
  const backgroundColor = mode === 'reconnected' ? theme.successSoft : theme.warningSoft;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        { backgroundColor, paddingTop: withTopInset ? insets.top + 6 : 6 },
      ]}>
      <View style={styles.row}>
        <View style={styles.copy}>
          <ThemedText type="caption">{MESSAGES[mode]}</ThemedText>
          {showTimestamp ? (
            <ThemedText type="caption" themeColor="textSecondary">
              Cập nhật gần nhất: {formatUpdatedAt(last!)}
            </ThemedText>
          ) : null}
        </View>
        {canManualRetry ? (
          <Pressable
            testID="connectivity-retry-button"
            accessibilityRole="button"
            accessibilityLabel="Thử kết nối lại"
            hitSlop={8}
            onPress={() => {
              void connectionRecovery.trigger('manual');
            }}
            style={({ pressed }) => [styles.retryButton, pressed && styles.retryButtonPressed]}
          >
            <ThemedText type="caption" style={[styles.retryText, { color: theme.primary }]}>
              Thử lại
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Mounts the banner once above the app. While it is visible it already covers the
 * status bar, so children see a zero top inset to avoid a double gap.
 */
export function ConnectivityBannerHost({ children }: PropsWithChildren) {
  const mode = useConnectivityMode();
  const insets = useSafeAreaInsets();
  const childInsets = useMemo(() => ({ ...insets, top: 0 }), [insets]);
  const visible = mode !== 'online';

  return (
    <View style={styles.host}>
      <ConnectivityBanner withTopInset />
      {/* Stable tree: toggling the banner must never remount the navigator. */}
      <SafeAreaInsetsContext.Provider value={visible ? childInsets : insets}>
        <View style={styles.host}>{children}</View>
      </SafeAreaInsetsContext.Provider>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { flex: 1 },
  container: { paddingHorizontal: 16, paddingBottom: 6, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  copy: { flex: 1, gap: 2 },
  retryButton: { paddingHorizontal: 8, paddingVertical: 4 },
  retryButtonPressed: { opacity: 0.7 },
  retryText: { fontWeight: '700' },
});
