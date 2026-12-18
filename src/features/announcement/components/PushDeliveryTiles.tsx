import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";

import type { AnnouncementPushStats } from "../api/announcement.dto";
import { PUSH_STATUS_LABELS } from "../domain/announcementFormat";

type PushDeliveryTilesProps = {
  stats: AnnouncementPushStats;
};

type Tile = {
  key: string;
  label: string;
  value: number;
  color: string;
  background: string;
};

/**
 * Push results. `ACCEPTED` means only that FCM accepted the message for
 * delivery — it is labelled "FCM tiếp nhận", never "đã nhận".
 */
export function PushDeliveryTiles({ stats }: PushDeliveryTilesProps) {
  const tiles: Tile[] = [
    {
      key: "accepted",
      label: PUSH_STATUS_LABELS.ACCEPTED,
      value: stats.accepted,
      color: Colors.light.success,
      background: Colors.light.successSoft,
    },
    {
      key: "failed",
      label: PUSH_STATUS_LABELS.FAILED,
      value: stats.failed,
      color: Colors.light.error,
      background: Colors.light.errorSoft,
    },
    {
      key: "skipped",
      label: PUSH_STATUS_LABELS.SKIPPED,
      value: stats.skipped,
      color: Colors.light.textSecondary,
      background: Colors.light.backgroundSelected,
    },
  ];
  const inFlight = stats.pending + stats.processing;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {tiles.map((tile) => (
          <View
            key={tile.key}
            style={[styles.tile, { backgroundColor: tile.background }]}
            accessible
            accessibilityLabel={`${tile.label}: ${tile.value}`}
          >
            <ThemedText type="heading" style={{ color: tile.color }}>
              {tile.value.toLocaleString("vi-VN")}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {tile.label}
            </ThemedText>
          </View>
        ))}
      </View>
      {inFlight > 0 ? (
        <ThemedText type="bodySmall" themeColor="textSecondary">
          {inFlight} tài khoản đang chờ hoặc đang gửi push.
        </ThemedText>
      ) : null}
      <ThemedText type="caption" themeColor="textSecondary">
        Tính theo tài khoản. &ldquo;FCM tiếp nhận&rdquo; nghĩa là hệ thống push đã
        nhận yêu cầu, chưa chắc thiết bị đã hiển thị.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { flexDirection: "row", gap: 10 },
  tile: {
    flex: 1,
    gap: 2,
    padding: 12,
    borderRadius: radii.md,
  },
});
