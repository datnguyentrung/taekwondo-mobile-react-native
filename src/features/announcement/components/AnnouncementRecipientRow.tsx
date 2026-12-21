import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { Colors, effects, radii } from "@/theme";

import type { AnnouncementRecipientItem } from "../api/announcement.dto";
import {
  PUSH_STATUS_LABELS,
  formatAudiences,
  formatServerTime,
  pushErrorLabel,
} from "../domain/announcementFormat";

type AnnouncementRecipientRowProps = {
  item: AnnouncementRecipientItem;
};

/** Shows only display names and states; never phone numbers or tokens. */
function AnnouncementRecipientRowComponent({
  item,
}: AnnouncementRecipientRowProps) {
  const displayName = item.recipientDisplayName ?? "Tài khoản";
  const audienceLabel = formatAudiences(item.audienceTypes);
  const errorLabel =
    item.pushStatus === "FAILED" ? pushErrorLabel(item.pushErrorCode) : null;
  const secondaryLine = item.contextPersonName
    ? `${audienceLabel} · ${item.contextPersonName}`
    : audienceLabel;
  const rightMeta = item.readAt
    ? formatServerTime(item.readAt)
    : errorLabel
      ? errorLabel
      : item.pushStatus
        ? (PUSH_STATUS_LABELS[item.pushStatus] ?? item.pushStatus)
        : "—";

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${displayName}, ${item.read ? "đã đọc" : "chưa đọc"}`}
    >
      <View style={styles.container}>
        <UserAvatar name={displayName} mode="initials" size={40} />
        <View style={styles.middle}>
          <ThemedText type="featureLabel" numberOfLines={1}>
            {displayName}
          </ThemedText>
          <ThemedText
            type="caption"
            themeColor="textSecondary"
            numberOfLines={1}
          >
            {secondaryLine}
          </ThemedText>
        </View>
        <View style={styles.right}>
          <ThemedText
            type="caption"
            style={[
              styles.readStatus,
              {
                color: item.read
                  ? Colors.light.success
                  : Colors.light.textSecondary,
              },
            ]}
          >
            {item.read ? "Đã đọc" : "Chưa đọc"}
          </ThemedText>
          <ThemedText
            type="caption"
            themeColor={errorLabel ? undefined : "textSecondary"}
            style={errorLabel ? styles.errorText : undefined}
            numberOfLines={1}
          >
            {rightMeta}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

export const AnnouncementRecipientRow = memo(AnnouncementRecipientRowComponent);

const styles = StyleSheet.create({
  row: {
    padding: 14,
    borderRadius: radii.md,
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  middle: {
    flex: 1,
    gap: 2,
  },
  right: {
    alignItems: "flex-end",
    gap: 2,
    maxWidth: "36%",
  },
  readStatus: {
    fontWeight: "600",
  },
  errorText: {
    color: Colors.light.error,
  },
});
