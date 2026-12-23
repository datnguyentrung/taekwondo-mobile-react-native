import { StyleSheet, View } from "react-native";
import { ChevronUp, GraduationCap, Users } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { SurfaceCard } from "@/shared/ui/commerce/CommercePrimitives";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, hexToRgba, radii, Spacing } from "@/theme";

export function CourseInformationSection({
  courseName,
  levelLabel,
  capacity,
  statusLabel,
}: {
  courseName?: string;
  levelLabel: string;
  capacity: number;
  enrolled: number;
  statusLabel?: string;
}) {
  const isEnded =
    statusLabel === "Đã đóng" ||
    statusLabel === "Đã kết thúc" ||
    statusLabel === "Đã hủy";

  return (
    <SurfaceCard soft style={styles.card}>
      <View style={styles.heroRow}>
        <View style={styles.heroIconBox}>
          <AppIcon
            icon={<GraduationCap />}
            size={21}
            color={Colors.light.primary}
          />
        </View>
        <ThemedText
          type="title"
          style={styles.courseName}
          numberOfLines={2}
        >
          {courseName || "Khóa học"}
        </ThemedText>
        {statusLabel ? (
          <View
            style={[
              styles.statusPill,
              isEnded ? styles.statusPillNeutral : styles.statusPillActive,
            ]}
          >
            <View
              style={[
                styles.statusDot,
                isEnded ? styles.statusDotNeutral : styles.statusDotActive,
              ]}
            />
            <ThemedText
              type="caption"
              style={[
                styles.statusText,
                isEnded ? styles.statusTextNeutral : styles.statusTextActive,
              ]}
            >
              {statusLabel}
            </ThemedText>
          </View>
        ) : null}
      </View>

      <View style={styles.divider} />

      <View style={styles.metricsRow}>
        <View style={styles.metricColumn}>
          <View style={styles.metricHeader}>
            <View style={styles.doubleChevron}>
              <AppIcon
                icon={<ChevronUp />}
                size={12}
                color={Colors.light.primary}
              />
              <View style={styles.doubleChevronLower}>
                <AppIcon
                  icon={<ChevronUp />}
                  size={12}
                  color={Colors.light.primary}
                />
              </View>
            </View>
            <ThemedText type="caption" style={styles.metricLabel}>
              Cấp độ
            </ThemedText>
          </View>
          <ThemedText
            type="body"
            style={styles.metricValue}
            numberOfLines={2}
          >
            {levelLabel || "Nhập môn & Cơ bản"}
          </ThemedText>
        </View>

        <View style={styles.verticalDivider} />

        <View style={styles.metricColumn}>
          <View style={styles.metricHeader}>
            <AppIcon icon={<Users />} size={16} color={Colors.light.primary} />
            <ThemedText type="caption" style={styles.metricLabel}>
              Sức chứa
            </ThemedText>
          </View>
          <View style={styles.capacityValueRow}>
            <ThemedText type="body" style={styles.metricValue}>
              {capacity}
            </ThemedText>
            <ThemedText type="caption" style={styles.capacityUnit}>
              học viên
            </ThemedText>
          </View>
        </View>
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 14,
    gap: 12,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  heroIconBox: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: Colors.light.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    borderCurve: "continuous",
  },
  courseName: {
    flex: 1,
    minWidth: 0,
    fontSize: 18,
    lineHeight: 22,
    color: Colors.light.text,
    fontWeight: "700",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  statusPillActive: {
    backgroundColor: hexToRgba(Colors.light.success, 0.12),
  },
  statusPillNeutral: {
    backgroundColor: Colors.light.backgroundElement,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: radii.pill,
  },
  statusDotActive: {
    backgroundColor: Colors.light.success,
  },
  statusDotNeutral: {
    backgroundColor: Colors.light.textSecondary,
  },
  statusText: {
    fontWeight: "700",
  },
  statusTextActive: {
    color: Colors.light.success,
  },
  statusTextNeutral: {
    color: Colors.light.textSecondary,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  metricsRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 12,
  },
  metricColumn: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  verticalDivider: {
    width: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  metricHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  doubleChevron: {
    width: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  doubleChevronLower: {
    marginTop: -7,
  },
  metricLabel: {
    fontSize: 12,
    color: Colors.light.textSecondary,
    flexShrink: 1,
  },
  metricValue: {
    fontSize: 17,
    lineHeight: 22,
    color: Colors.light.text,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  capacityValueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 5,
    flexWrap: "wrap",
  },
  capacityUnit: {
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
});
