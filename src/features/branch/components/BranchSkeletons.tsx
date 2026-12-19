import { StyleSheet, View } from "react-native";

import { SkeletonBlock, SkeletonCard, SkeletonText } from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export function BranchDetailSkeleton() {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải thông tin cơ sở"
    >
      <SkeletonCard padding={18} borderRadius={radii.lg}>
        <View style={styles.headerBlock}>
          <SkeletonBlock width="60%" height={20} borderRadius={7} />
          <SkeletonBlock width="42%" height={14} borderRadius={6} />
        </View>
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={4} lineHeight={14} gap={10} lastLineWidth="62%" />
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
});
