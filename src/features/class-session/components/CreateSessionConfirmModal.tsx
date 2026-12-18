import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Calendar } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, hexToRgba, radii } from "@/theme";

type CreateSessionConfirmModalProps = {
  visible: boolean;
  courseName: string;
  sessionDate: string;
  timeRange: string;
  coachCount: number;
  studentCount: number;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function CreateSessionConfirmModal({
  visible,
  courseName,
  sessionDate,
  timeRange,
  coachCount,
  studentCount,
  pending,
  onCancel,
  onConfirm,
}: CreateSessionConfirmModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.card} onPress={() => undefined}>
          <View style={styles.iconCircle}>
            <AppIcon
              icon={<Calendar />}
              size={26}
              color={Colors.light.primary}
            />
          </View>
          <ThemedText type="subtitle" style={styles.title}>
            Xác nhận tạo buổi tập
          </ThemedText>
          <ThemedText
            type="bodySmall"
            themeColor="textSecondary"
            style={styles.subtitle}
          >
            Kiểm tra thông tin trước khi xác nhận
          </ThemedText>

          <View style={styles.summaryBox}>
            <SummaryRow label="Khóa học" value={courseName} />
            <SummaryRow label="Ngày tập" value={sessionDate} />
            <SummaryRow label="Thời gian" value={timeRange} />
            <SummaryRow label="Huấn luyện viên" value={`${coachCount} người`} />
            <SummaryRow label="Học viên" value={`${studentCount} người`} last />
          </View>

          <FloatingActionBar
            placement="inline"
            actions={[
              {
                key: "back",
                label: "Quay lại",
                variant: "outline",
                disabled: pending,
                onPress: onCancel,
              },
              {
                key: "confirm",
                label: "Xác nhận tạo",
                variant: "primary",
                loading: pending,
                disabled: pending,
                onPress: onConfirm,
              },
            ]}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function SummaryRow({
  label,
  value,
  last,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, !last && styles.rowDivider]}>
      <ThemedText type="bodySmall" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="bodySmall" style={styles.rowValue} numberOfLines={1}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(18, 20, 26, 0.56)",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.xl,
    padding: 20,
    gap: 12,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: radii.pill,
    backgroundColor: hexToRgba(Colors.light.primary, 0.12),
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  title: { textAlign: "center" },
  subtitle: { textAlign: "center" },
  summaryBox: {
    backgroundColor: Colors.light.background,
    borderRadius: radii.md,
    paddingHorizontal: 14,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    gap: 12,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  rowValue: { fontWeight: "700", flexShrink: 1, textAlign: "right" },
});
