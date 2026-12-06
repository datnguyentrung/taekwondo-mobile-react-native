import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/shared/ui/ThemedText";
import { formatVnd } from "@/shared/utils/currency";
import {
  activeEffect,
  Colors,
  fontFamilies,
  hexToRgba,
  radii,
} from "@/theme";

import type { TrainingPlanSimpleResponse } from "../api/trainingPlan.dto";

export function PlanCard({
  plan,
  onPress,
}: {
  plan: TrainingPlanSimpleResponse;
  onPress?: () => void;
}) {
  const durationLabel = String(plan.durationMonths).padStart(2, "0");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${plan.course.name}, ${plan.durationMonths} tháng, ${plan.includedSessionCount} buổi, ${formatVnd(plan.finalPrice)}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        activeEffect(pressed, "pressedScale"),
      ]}
    >
      <View style={styles.durationBadge}>
        <ThemedText style={styles.durationNumber}>{durationLabel}</ThemedText>
        <ThemedText style={styles.durationUnit}>THÁNG</ThemedText>
      </View>

      <View style={styles.content}>
        <View style={styles.headerGroup}>
          <ThemedText type="title" numberOfLines={1} style={styles.title}>
            {plan.course.name}
          </ThemedText>
          <ThemedText type="bodySmall" numberOfLines={1} style={styles.subtitle}>
            {plan.requiredSessionsPerWeek} bắt buộc · {plan.standardSessionsPerWeek} tiêu chuẩn/tuần
          </ThemedText>
        </View>

        <View style={styles.footerRow}>
          <View style={styles.sessionPill}>
            <ThemedText type="bodySmall" style={styles.sessionPillText}>
              {plan.includedSessionCount} buổi
            </ThemedText>
          </View>
          <ThemedText selectable style={styles.price}>
            {formatVnd(plan.finalPrice)}
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 14,
    padding: 16,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    boxShadow: "0 1px 4px rgba(0, 0, 0, 0.04)",
  },
  durationBadge: {
    width: 78,
    minHeight: 88,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: hexToRgba(Colors.light.primary, 0.08),
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    gap: 2,
  },
  durationNumber: {
    fontFamily: fontFamilies.robotoExtraBold,
    fontWeight: "800",
    fontSize: 32,
    lineHeight: 36,
    color: Colors.light.primaryPressed,
    fontVariant: ["tabular-nums"],
  },
  durationUnit: {
    fontFamily: fontFamilies.robotoMedium,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    color: Colors.light.primaryPressed,
  },
  content: {
    flex: 1,
    minWidth: 0,
    justifyContent: "space-between",
    gap: 12,
  },
  headerGroup: {
    gap: 4,
  },
  title: {
    color: Colors.light.text,
  },
  subtitle: {
    color: Colors.light.textSecondary,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sessionPill: {
    backgroundColor: hexToRgba(Colors.light.divider, 0.28),
    borderRadius: radii.md,
    borderCurve: "continuous",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  sessionPillText: {
    fontFamily: fontFamilies.robotoMedium,
    color: Colors.light.text,
    fontVariant: ["tabular-nums"],
  },
  price: {
    fontFamily: fontFamilies.robotoExtraBold,
    fontWeight: "800",
    fontSize: 20,
    lineHeight: 26,
    color: Colors.light.primaryPressed,
    fontVariant: ["tabular-nums"],
  },
});
