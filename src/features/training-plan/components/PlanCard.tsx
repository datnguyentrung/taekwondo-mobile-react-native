import { Pressable, StyleSheet, View } from "react-native";
import { Layers } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, effects, radii, Spacing } from "@/theme";

import type { TrainingPlanSimpleResponse } from "../api/trainingPlan.dto";

function formatMoney(value: number) {
  return `${new Intl.NumberFormat("vi-VN").format(value)}đ`;
}

export function PlanCard({
  plan,
  onPress,
}: {
  plan: TrainingPlanSimpleResponse;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && effects.pressed]}
    >
      <View style={styles.icon}>
        <AppIcon icon={<Layers />} size={26} color={Colors.light.primary} />
      </View>
      <View style={styles.copy}>
        <ThemedText type="title" numberOfLines={1}>
          {plan.course.name} · {`${plan.durationMonths} tháng`}
        </ThemedText>
        <ThemedText type="bodySmall" style={styles.muted}>
          {plan.requiredSessionsPerWeek} bắt buộc + {plan.standardSessionsPerWeek} tiêu chuẩn/tuần · {plan.includedSessionCount} buổi
        </ThemedText>
      </View>
      <ThemedText type="title" style={styles.price}>
        {formatMoney(plan.finalPrice)}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    padding: Spacing.three,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    ...effects.soft,
  },
  icon: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.primarySoft,
  },
  copy: { flex: 1, gap: Spacing.one },
  muted: { color: Colors.light.textSecondary },
  price: { color: Colors.light.primary },
});
