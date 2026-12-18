import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { StatusBadge, type StatusBadgeTone } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, effects, radii } from "@/theme";

import type {
  AnnouncementPushStatus,
  AnnouncementRecipientItem,
} from "../api/announcement.dto";
import {
  PUSH_STATUS_LABELS,
  formatAudiences,
  formatServerDateTime,
  pushErrorLabel,
} from "../domain/announcementFormat";

const PUSH_TONE: Record<AnnouncementPushStatus, StatusBadgeTone> = {
  ACCEPTED: "success",
  FAILED: "primary",
  SKIPPED: "neutral",
  PENDING: "warning",
  PROCESSING: "warning",
  COALESCED: "neutral",
};

type AnnouncementRecipientRowProps = {
  item: AnnouncementRecipientItem;
};

/** Shows only display names and states; never phone numbers or tokens. */
function AnnouncementRecipientRowComponent({
  item,
}: AnnouncementRecipientRowProps) {
  const errorLabel = item.pushStatus === "FAILED" ? pushErrorLabel(item.pushErrorCode) : null;
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${item.recipientDisplayName ?? "Người nhận"}, ${item.read ? "đã đọc" : "chưa đọc"}`}
    >
      <View style={styles.top}>
        <ThemedText type="featureLabel" numberOfLines={1} style={styles.name}>
          {item.recipientDisplayName ?? "Tài khoản"}
        </ThemedText>
        <StatusBadge
          label={item.read ? "Đã đọc" : "Chưa đọc"}
          tone={item.read ? "success" : "neutral"}
        />
      </View>
      {item.contextPersonName ? (
        <ThemedText type="bodySmall" themeColor="textSecondary" numberOfLines={1}>
          Học viên: {item.contextPersonName}
        </ThemedText>
      ) : null}
      <ThemedText type="caption" themeColor="textSecondary">
        {formatAudiences(item.audienceTypes)}
        {item.readAt ? ` · đọc lúc ${formatServerDateTime(item.readAt)}` : ""}
      </ThemedText>
      {item.pushStatus ? (
        <View style={styles.push}>
          <StatusBadge
            label={`Push: ${PUSH_STATUS_LABELS[item.pushStatus] ?? item.pushStatus}`}
            tone={PUSH_TONE[item.pushStatus] ?? "neutral"}
          />
          {errorLabel ? (
            <ThemedText type="caption" style={styles.error}>
              {errorLabel}
            </ThemedText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export const AnnouncementRecipientRow = memo(AnnouncementRecipientRowComponent);

const styles = StyleSheet.create({
  row: {
    gap: 4,
    padding: 14,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  top: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { flex: 1 },
  push: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  error: { color: Colors.light.error, flexShrink: 1 },
});
