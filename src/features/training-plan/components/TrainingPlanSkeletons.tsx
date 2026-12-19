import { StyleSheet, View } from "react-native";

import { SkeletonBlock, SkeletonCard, SkeletonText } from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export function TrainingPlanListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải danh sách gói học"
    >
      {Array.from({ length: count }, (_, idx) => (
        <SkeletonCard key={idx} padding={16} borderRadius={radii.lg}>
          <View style={styles.cardBody}>
            <View style={styles.rowBetween}>
              <SkeletonBlock width="56%" height={16} borderRadius={6} />
              <SkeletonBlock width={74} height={22} borderRadius={radii.pill} />
            </View>
            <SkeletonBlock width="42%" height={13} borderRadius={6} />
            <SkeletonBlock width="68%" height={13} borderRadius={6} />
          </View>
        </SkeletonCard>
      ))}
    </View>
  );
}

export function TrainingPlanDetailSkeleton() {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải chi tiết gói học"
    >
      <SkeletonCard padding={18} borderRadius={radii.lg}>
        <View style={styles.cardBody}>
          <SkeletonBlock width="64%" height={20} borderRadius={7} />
          <SkeletonBlock width="40%" height={14} borderRadius={6} />
        </View>
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={4} lineHeight={14} gap={10} lastLineWidth="58%" />
      </SkeletonCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  cardBody: {
    gap: 10,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
});
