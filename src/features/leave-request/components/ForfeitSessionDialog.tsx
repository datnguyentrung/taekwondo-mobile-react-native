import { Modal, Pressable, StyleSheet, View } from "react-native";
import { AlertCircle } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  activeEffect,
  Colors,
  fontFamilies,
  radii,
} from "@/theme";

export function ForfeitSessionDialog({
  visible,
  submitting = false,
  onSelectMakeup,
  onConfirmForfeit,
  onDismiss,
}: {
  visible: boolean;
  submitting?: boolean;
  onSelectMakeup: () => void;
  onConfirmForfeit: () => void;
  onDismiss: () => void;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconBadge}>
            <AppIcon icon={<AlertCircle />} size={28} color={Colors.light.warning} />
          </View>

          <ThemedText type="heading" style={styles.title}>
            Không đăng ký tập bù?
          </ThemedText>

          <ThemedText type="bodySmall" style={styles.description}>
            Nếu đơn xin nghỉ được phê duyệt, buổi tập này sẽ không được hoàn lại.
          </ThemedText>

          <View style={styles.penaltyBox}>
            <ThemedText style={styles.penaltyValue}>−1 buổi tập</ThemedText>
            <ThemedText type="bodySmall" style={styles.penaltySub}>
              Không hoàn lại vào gói học
            </ThemedText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Chọn lịch tập bù"
            disabled={submitting}
            onPress={onSelectMakeup}
            style={({ pressed }) => [
              styles.primaryButton,
              activeEffect(pressed, "pressedScale"),
            ]}
          >
            <ThemedText type="action" style={styles.primaryButtonText}>
              Chọn lịch tập bù
            </ThemedText>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Chấp nhận mất buổi và gửi đơn"
            disabled={submitting}
            onPress={onConfirmForfeit}
            style={({ pressed }) => [
              styles.secondaryAction,
              activeEffect(pressed, "pressed"),
            ]}
          >
            <ThemedText type="bodySmall" style={styles.secondaryActionText}>
              {submitting ? "Đang gửi đơn..." : "Chấp nhận mất buổi và gửi đơn"}
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.xl,
    borderCurve: "continuous",
    padding: 24,
    alignItems: "center",
    gap: 12,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.warningSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: {
    color: Colors.light.text,
    textAlign: "center",
  },
  description: {
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  penaltyBox: {
    width: "100%",
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.warningSoft,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 2,
    marginVertical: 4,
  },
  penaltyValue: {
    fontFamily: fontFamilies.robotoExtraBold,
    fontWeight: "800",
    fontSize: 20,
    lineHeight: 26,
    color: Colors.light.warning,
  },
  penaltySub: {
    color: Colors.light.textSecondary,
  },
  primaryButton: {
    width: "100%",
    minHeight: 50,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryButtonText: {
    color: Colors.light.surface,
    fontFamily: fontFamilies.robotoSemiBold,
  },
  secondaryAction: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  secondaryActionText: {
    color: Colors.light.text,
    fontFamily: fontFamilies.robotoMedium,
  },
});
