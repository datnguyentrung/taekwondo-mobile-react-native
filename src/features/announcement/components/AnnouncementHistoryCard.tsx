import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Bullhorn } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { StatusBadge, type StatusBadgeTone } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, effects, radii } from "@/theme";

import type { AnnouncementHistoryItem } from "../api/announcement.dto";
import {
  PUBLISH_STATUS_LABELS,
  PUBLISH_STATUS_TONES,
  formatServerDateTime,
  type StatusTone,
} from "../domain/announcementFormat";

const BADGE_TONE: Record<StatusTone, StatusBadgeTone> = {
  success: "success",
  warning: "warning",
  danger: "primary",
  info: "neutral",
  neutral: "neutral",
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.title}
      onPress={() => onPress(item)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <AppIcon icon={<Bullhorn />} size={22} color={Colors.light.primary} />
      </View>
      <View style={styles.content}>
        <ThemedText type="title" numberOfLines={2}>
          {item.urgent ? "Khẩn · " : ""}
          {item.title}
        </ThemedText>
        {item.targetSummary ? (
          <ThemedText type="bodySmall" numberOfLines={1} themeColor="textSecondary">
            {item.targetSummary}
          </ThemedText>
        ) : null}
        <View style={styles.meta}>
          {item.revokedAt ? (
            <StatusBadge label="Đã thu hồi" tone="primary" />
          ) : (
            <StatusBadge
              label={PUBLISH_STATUS_LABELS[item.status] ?? item.status}
              tone={BADGE_TONE[PUBLISH_STATUS_TONES[item.status] ?? "neutral"]}
            />
          )}
          <ThemedText type="caption" themeColor="textSecondary">
            {readLabel} · {formatServerDateTime(item.publishedAt)}
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

export const AnnouncementHistoryCard = memo(AnnouncementHistoryCardComponent);

const styles = StyleSheet.create({
  card: {
    minHeight: 96,
    flexDirection: "row",
    gap: 12,
    padding: 16,
    borderRadius: radii.lg,
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  pressed: { opacity: 0.78 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: Colors.light.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { flex: 1, gap: 6 },
  meta: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
});
