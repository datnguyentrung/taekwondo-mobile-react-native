import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { StatusBadge } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, effects, radii } from "@/theme";

import type { ScheduledAnnouncement } from "../api/announcement.dto";
import { formatServerDateTime } from "../domain/announcementFormat";
import {
  SCHEDULED_STATUS_LABELS,
  SCHEDULED_STATUS_TONES,
  scheduleFailureLabel,
} from "../domain/announcementSchedule";

type Props = {
  item: ScheduledAnnouncement;
  onPress: (item: ScheduledAnnouncement) => void;
};

function ScheduledAnnouncementCardComponent({ item, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.title}
      onPress={() => onPress(item)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <ThemedText type="title" numberOfLines={2}>
        {item.urgent ? "Khẩn · " : ""}
        {item.title}
      </ThemedText>
      <ThemedText type="bodySmall" themeColor="textSecondary">
        Hẹn gửi: {formatServerDateTime(item.scheduledAt)}
      </ThemedText>
      <View style={styles.meta}>
        <StatusBadge
          label={SCHEDULED_STATUS_LABELS[item.status] ?? item.status}
          tone={SCHEDULED_STATUS_TONES[item.status] ?? "neutral"}
        />
        {item.status === "FAILED" && item.failureReason ? (
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {scheduleFailureLabel(item.failureReason)}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

export const ScheduledAnnouncementCard = memo(ScheduledAnnouncementCardComponent);

const styles = StyleSheet.create({
  card: {
    gap: 6,
    padding: 16,
    borderRadius: radii.lg,
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  pressed: { opacity: 0.78 },
  meta: { flexDirection: "row", alignItems: "center", gap: 8 },
});
