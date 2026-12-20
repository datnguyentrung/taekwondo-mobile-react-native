import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useMemo, type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  SafeAreaInsetsContext,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  useConnectivityMode,
  type ConnectivityMode,
} from '@/infrastructure/query/connectivity';
import { useTheme } from '@/shared/hooks/useTheme';
import { ThemedText } from '@/shared/ui/ThemedText';

const MESSAGES: Record<Exclude<ConnectivityMode, 'online'>, string> = {
  offline: 'Không có kết nối mạng. Đang hiển thị dữ liệu đã lưu.',
  'backend-unreachable': 'Không kết nối được máy chủ. Đang hiển thị dữ liệu đã lưu.',
  'unverified-session': 'Đang xem dữ liệu đã lưu. Phiên sẽ được xác minh khi có mạng.',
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, updatedAt, queryClient],
  );

  if (mode === 'online') return null;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        { backgroundColor: theme.warningSoft, paddingTop: withTopInset ? insets.top + 6 : 6 },
      ]}>
      <ThemedText type="caption">{MESSAGES[mode]}</ThemedText>
      {last ? (
        <ThemedText type="caption" themeColor="textSecondary">
          Cập nhật gần nhất: {formatUpdatedAt(last)}
        </ThemedText>
      ) : null}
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
});
