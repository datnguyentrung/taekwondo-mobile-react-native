import { StyleSheet, View } from "react-native";

import {
  SkeletonBlock,
  SkeletonCard,
  SkeletonList,
  SkeletonText,
} from "@/shared/ui/skeleton";
import { radii } from "@/theme";

/** Course schedule row: weekday/time lines + meta. */
export function CourseScheduleListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <SkeletonList
      count={count}
      gap={12}
      accessibilityLabel="Đang tải danh sách lịch"
      renderItem={() => (
        <SkeletonCard padding={16} borderRadius={radii.xl}>
          <SkeletonBlock width="50%" height={18} borderRadius={radii.sm} />
          <View style={styles.gap} />
          <SkeletonText lines={2} lineHeight={14} gap={8} lastLineWidth="65%" />
        </SkeletonCard>
      )}
    />
  );
}

/** Course detail: header card + info card + schedule card. */
export function CourseDetailSkeleton() {
  return (
    <View style={styles.detail} accessibilityLabel="Đang tải khóa học">
      <SkeletonCard padding={16} borderRadius={radii.xl}>
        <SkeletonBlock width="70%" height={22} borderRadius={radii.sm} />
        <View style={styles.gap} />
        <SkeletonText lines={2} lineHeight={14} gap={8} lastLineWidth="50%" />
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.xl}>
        <SkeletonText lines={4} lineHeight={14} gap={10} lastLineWidth="60%" />
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.xl}>
        <SkeletonText lines={3} lineHeight={14} gap={10} lastLineWidth="45%" />
      </SkeletonCard>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { height: 12 },
  detail: { gap: 16 },
});
