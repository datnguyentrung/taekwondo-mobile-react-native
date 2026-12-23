import { StyleSheet, View } from "react-native";
import { CheckCircle, Clock } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { Colors, Spacing, colorPrimitives, hexToRgba, radii } from "@/theme";

import type {
  HistoryRecordTone,
  HistoryRecordViewModel,
} from "../domain/historyMappers";

type HistoryRecordCardProps = {
  record: HistoryRecordViewModel;
  showDivider?: boolean;
};

const AVATAR_SIZE = 42;
const AVATAR_GAP = Spacing.three;

const evaluationToneColors: Record<HistoryRecordTone, string> = {
  success: colorPrimitives.green[700],
  warning: colorPrimitives.amber[700],
  error: Colors.light.error,
  neutral: Colors.light.textSecondary,
};

const attendanceDotColors: Record<HistoryRecordTone, string> = {
  success: colorPrimitives.green[500],
  warning: colorPrimitives.amber[500],
  error: Colors.light.error,
  neutral: colorPrimitives.neutral[200],
};

export function HistoryRecordCard({
  record,
  showDivider = false,
}: HistoryRecordCardProps) {
  const evalColor = evaluationToneColors[record.tone];
  const dotColor = attendanceDotColors[record.attendanceTone ?? record.tone];
  const badgeIcon = record.tone === "success" ? <CheckCircle /> : <Clock />;

  return (
    <View style={styles.rowContainer}>
      <View style={styles.row}>
        <UserAvatar
          name={record.name}
          imageUrl={record.avatarUrl}
          gender={record.gender}
          size={AVATAR_SIZE}
          style={styles.avatar}
        />

        <View style={styles.mainContent}>
          <ThemedText type="action" numberOfLines={1} style={styles.nameText}>
            {record.name || "Chưa có tên"}
          </ThemedText>

          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: dotColor }]} />
            <ThemedText
              type="bodySmall"
              numberOfLines={1}
              style={styles.statusText}
            >
              {record.statusLabel}
            </ThemedText>
          </View>
        </View>

        <View style={styles.rightMeta}>
          <AppIcon icon={badgeIcon} size={16} color={evalColor} />
          <ThemedText
            type="bodySmall"
            numberOfLines={1}
            style={[styles.badgeText, { color: evalColor }]}
          >
            {record.badgeLabel}
          </ThemedText>
        </View>
      </View>

      {record.note && record.note !== "Không có ghi chú" ? (
        <View style={styles.noteRow}>
          <ThemedText type="caption" style={styles.noteText} numberOfLines={2}>
            {`${record.noteTitle}: ${record.note}`}
          </ThemedText>
        </View>
      ) : null}

      {showDivider ? <View style={styles.divider} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  rowContainer: {
    backgroundColor: Colors.light.surface,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: AVATAR_GAP,
    paddingVertical: 12,
  },
  avatar: {
    backgroundColor: Colors.light.backgroundElement,
  },
  mainContent: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  nameText: {
    color: Colors.light.text,
    fontWeight: "600",
    fontSize: 15,
    lineHeight: 20,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
  },
  statusText: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  rightMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 0,
  },
  badgeText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "500",
  },
  noteRow: {
    paddingLeft: AVATAR_SIZE + AVATAR_GAP,
    paddingBottom: 10,
  },
  noteText: {
    color: Colors.light.textSecondary,
    fontWeight: "400",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: AVATAR_SIZE + AVATAR_GAP,
    backgroundColor: hexToRgba(Colors.light.divider, 0.8),
  },
});
