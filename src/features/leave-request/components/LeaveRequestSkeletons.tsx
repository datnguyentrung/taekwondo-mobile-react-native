import { StyleSheet, View } from "react-native";

import { SkeletonBlock, SkeletonCard, SkeletonText } from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export function LeaveRequestListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải danh sách đơn xin nghỉ"
    >
      {Array.from({ length: count }, (_, idx) => (
        <SkeletonCard key={idx} padding={16} borderRadius={radii.lg}>
          <View style={styles.cardBody}>
            <View style={styles.rowBetween}>
              <SkeletonBlock width="52%" height={16} borderRadius={6} />
              <SkeletonBlock width={78} height={22} borderRadius={radii.pill} />
            </View>
            <SkeletonBlock width="68%" height={13} borderRadius={6} />
            <SkeletonBlock width="42%" height={12} borderRadius={6} />
          </View>
        </SkeletonCard>
      ))}
    </View>
  );
}

export function LeaveRequestDetailSkeleton() {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải chi tiết đơn xin nghỉ"
    >
      <SkeletonCard padding={18} borderRadius={radii.lg}>
        <View style={styles.cardBody}>
          <SkeletonBlock width="58%" height={20} borderRadius={7} />
          <SkeletonBlock width={86} height={24} borderRadius={radii.pill} />
        </View>
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={4} lineHeight={14} gap={10} lastLineWidth="60%" />
      </SkeletonCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  cardBody: { gap: 10 },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
});
