import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";

import type { NotificationRecipientMine } from "../api/notification.dto";
import { getNotificationTypeLabel } from "../constants/notification.constants";
import { formatNotificationDate } from "../utils/formatNotificationDate";

export type NotificationDetailInfoPanelProps = {
  detail: NotificationRecipientMine;
  onBackToList: () => void;
  onOpenTarget?: () => void;
};

const timeOptions: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
};

const dateOptions: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
};

export function NotificationDetailInfoPanel({
  detail,
}: NotificationDetailInfoPanelProps) {
  const categoryLabel = getNotificationTypeLabel(
    detail.notificationType,
  ).toUpperCase();
  const kicker = detail.urgent ? `KHẨN · ${categoryLabel}` : categoryLabel;
  const timeText = formatNotificationDate(detail.createdAt, timeOptions);
  const dateText = formatNotificationDate(detail.createdAt, dateOptions);
  const timestamp =
    timeText !== "—" && dateText !== "—"
      ? `${timeText} · ${dateText}`
      : formatNotificationDate(detail.createdAt, { ...timeOptions, ...dateOptions });

  return (
    <View style={styles.article}>
      <View style={styles.header}>
        <ThemedText type="caption" style={styles.kicker}>
          {kicker}
        </ThemedText>

        {detail.title ? (
          <ThemedText type="heading" selectable style={styles.headline}>
            {detail.title}
          </ThemedText>
        ) : null}

        <ThemedText type="caption" themeColor="textSecondary">
          {timestamp}
        </ThemedText>
      </View>

      <View style={styles.divider} />

      {detail.body ? (
        <ThemedText type="body" selectable style={styles.body}>
          {detail.body}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  article: {
    gap: 16,
  },
  header: {
    gap: 10,
  },
  kicker: {
    color: Colors.light.primary,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  headline: {
    color: Colors.light.text,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: "700",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  body: {
    color: Colors.light.text,
    fontSize: 15,
    lineHeight: 24,
  },
});
