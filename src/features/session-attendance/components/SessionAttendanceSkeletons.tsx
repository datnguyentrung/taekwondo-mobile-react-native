import { StyleSheet, View } from "react-native";

import {
  SkeletonAvatar,
  SkeletonBlock,
  SkeletonCard,
  SkeletonText,
} from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export function AttendanceListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải danh sách điểm danh"
    >
      {Array.from({ length: count }, (_, idx) => (
        <SkeletonCard key={idx} padding={14} borderRadius={radii.lg}>
          <View style={styles.row}>
            <SkeletonAvatar size={42} />
            <View style={styles.flexLines}>
              <SkeletonBlock width="58%" height={15} borderRadius={6} />
              <SkeletonBlock width="38%" height={12} borderRadius={6} />
            </View>
            <SkeletonBlock width={72} height={26} borderRadius={radii.pill} />
          </View>
        </SkeletonCard>
      ))}
    </View>
  );
}

export function AttendanceSessionSkeleton() {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải dữ liệu buổi tập"
    >
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={3} lineHeight={14} gap={8} lastLineWidth="64%" />
      </SkeletonCard>
      <AttendanceListSkeleton count={4} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  flexLines: {
    flex: 1,
    gap: 8,
  },
});
