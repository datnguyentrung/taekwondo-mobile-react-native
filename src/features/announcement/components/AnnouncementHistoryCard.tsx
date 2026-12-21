import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, effects, radii } from "@/theme";

import type { AnnouncementHistoryItem } from "../api/announcement.dto";
import {
  PUBLISH_STATUS_LABELS,
  PUBLISH_STATUS_TONES,
  computeReadRatio,
  formatServerDate,
  formatServerTime,
  getAnnouncementDateSectionLabel,
  type StatusTone,
} from "../domain/announcementFormat";

const TONE_COLOR: Record<StatusTone, string> = {
  success: Colors.light.success,
  warning: Colors.light.warning,
  danger: Colors.light.error,
  info: Colors.light.info,
  neutral: Colors.light.textSecondary,
};

type AnnouncementHistoryCardProps = {
  item: AnnouncementHistoryItem;
  onPress: (item: AnnouncementHistoryItem) => void;
};

function AnnouncementHistoryCardComponent({
  item,
  onPress,
}: AnnouncementHistoryCardProps) {
  const readLabel =
    item.recipientCount > 0
      ? `${item.readCount}/${item.recipientCount} đã đọc`
      : "Chưa có người nhận";
  const progressPercent = Math.round(
    computeReadRatio(item.readCount, item.recipientCount) * 100,
  );
  const sectionLabel = getAnnouncementDateSectionLabel(item.publishedAt);
  const timeLabel =
    sectionLabel === "HÔM NAY" || sectionLabel === "HÔM QUA"
      ? formatServerTime(item.publishedAt)
      : formatServerDate(item.publishedAt);
  const subtitle = item.targetSummary
    ? `${item.targetSummary} · ${timeLabel}`
    : timeLabel;

  const statusLabel = item.revokedAt
    ? "Đã thu hồi"
    : item.status === "COMPLETED"
      ? "Đã gửi"
      : (PUBLISH_STATUS_LABELS[item.status] ?? item.status);
  const statusColor = item.revokedAt
    ? Colors.light.error
    : TONE_COLOR[PUBLISH_STATUS_TONES[item.status] ?? "neutral"];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.title}
      onPress={() => onPress(item)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.headerRow}>
        <ThemedText type="featureLabel" numberOfLines={2} style={styles.title}>
          {item.urgent ? "Khẩn · " : ""}
          {item.title}
        </ThemedText>
        <AppIcon
          icon={<ChevronRight />}
          size={18}
          color={Colors.light.textSecondary}
        />
      </View>

      <ThemedText type="bodySmall" numberOfLines={1} themeColor="textSecondary">
        {subtitle}
      </ThemedText>

      <View style={styles.progressTrack} accessibilityElementsHidden>
        <View
          style={[styles.progressFill, { width: `${progressPercent}%` }]}
        />
      </View>

      <View style={styles.footerRow}>
        <ThemedText type="caption" themeColor="textSecondary">
          {readLabel}
        </ThemedText>
        <ThemedText
          type="caption"
          style={[styles.statusText, { color: statusColor }]}
        >
          {statusLabel}
        </ThemedText>
      </View>
    </Pressable>
  );
}

export const AnnouncementHistoryCard = memo(AnnouncementHistoryCardComponent);

const styles = StyleSheet.create({
  card: {
    gap: 8,
    padding: 16,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  pressed: { opacity: 0.78 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    flex: 1,
  },
  progressTrack: {
    height: 4,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.backgroundElement,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primary,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  statusText: {
    fontWeight: "600",
  },
});
