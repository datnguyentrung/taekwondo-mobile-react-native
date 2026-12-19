import { StyleSheet, View } from "react-native";

import { SkeletonBlock, SkeletonCard, SkeletonText } from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export function LeadDetailSkeleton() {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải thông tin ghi danh"
    >
      <SkeletonCard padding={18} borderRadius={radii.lg}>
        <View style={styles.headerBlock}>
          <SkeletonBlock width="62%" height={20} borderRadius={7} />
          <View style={styles.badgeRow}>
            <SkeletonBlock width={90} height={24} borderRadius={radii.pill} />
            <SkeletonBlock width={76} height={24} borderRadius={radii.pill} />
          </View>
        </View>
      </SkeletonCard>

      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={4} lineHeight={14} gap={10} lastLineWidth="55%" />
      </SkeletonCard>

      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={3} lineHeight={14} gap={10} lastLineWidth="68%" />
      </SkeletonCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  headerBlock: {
    gap: 10,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 8,
  },
});
