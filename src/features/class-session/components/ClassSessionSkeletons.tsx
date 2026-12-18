import { StyleSheet, View } from "react-native";

import {
  SkeletonBlock,
  SkeletonCard,
  SkeletonList,
  SkeletonText,
} from "@/shared/ui/skeleton";
import { radii } from "@/theme";

/** Session detail: header card + info + attendance summary. */
export function ClassSessionDetailSkeleton() {
  return (
    <View style={styles.stack} accessibilityLabel="Đang tải chi tiết buổi tập">
      <SkeletonCard padding={16} borderRadius={radii.xl}>
        <SkeletonBlock width="65%" height={22} borderRadius={radii.sm} />
        <View style={styles.gap} />
        <SkeletonText lines={3} lineHeight={14} gap={10} lastLineWidth="55%" />
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.xl}>
        <SkeletonText lines={3} lineHeight={14} gap={10} lastLineWidth="40%" />
      </SkeletonCard>
    </View>
  );
}

/** Session schedule list: session cards under the calendar strip. */
export function SessionScheduleSkeleton({ count = 3 }: { count?: number }) {
  return (
    <SkeletonList
      count={count}
      gap={12}
      accessibilityLabel="Đang tải lịch học"
      renderItem={() => (
        <SkeletonCard padding={16} borderRadius={radii.xl}>
          <SkeletonBlock width="45%" height={16} borderRadius={radii.sm} />
          <View style={styles.gap} />
          <SkeletonText lines={2} lineHeight={14} gap={8} lastLineWidth="60%" />
        </SkeletonCard>
      )}
    />
  );
}

const styles = StyleSheet.create({
  stack: { gap: 16 },
  gap: { height: 12 },
});

export function SessionCreationContextSkeleton() {
  return (
    <View style={styles.stack} accessibilityLabel="Đang tải dữ liệu khóa học">
      <SkeletonCard padding={16} borderRadius={radii.xl}>
        <SkeletonBlock width="40%" height={14} borderRadius={radii.sm} />
        <View style={styles.gap} />
        <SkeletonBlock width="100%" height={44} borderRadius={radii.pill} />
        <View style={styles.gap} />
        <SkeletonBlock width="100%" height={72} borderRadius={radii.md} />
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.xl}>
        <SkeletonBlock width="35%" height={14} borderRadius={radii.sm} />
        <View style={styles.gap} />
        <SkeletonText lines={2} lineHeight={18} gap={12} lastLineWidth="85%" />
      </SkeletonCard>
    </View>
  );
}
