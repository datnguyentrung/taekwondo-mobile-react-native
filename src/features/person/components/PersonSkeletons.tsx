import { StyleSheet, View } from "react-native";

import {
  SkeletonAvatar,
  SkeletonBlock,
  SkeletonCard,
  SkeletonList,
  SkeletonText,
} from "@/shared/ui/skeleton";
import { radii } from "@/theme";

/** Person row: avatar + name/meta lines + chevron. */
export function PersonListSkeleton({ count = 6 }: { count?: number }) {
  return (
    <SkeletonList
      count={count}
      gap={12}
      accessibilityLabel="Đang tải danh sách"
      renderItem={() => (
        <SkeletonCard padding={14} borderRadius={radii.xl}>
          <View style={styles.row}>
            <SkeletonAvatar size={48} shape="circle" />
            <View style={styles.info}>
              <SkeletonBlock width="60%" height={16} borderRadius={radii.sm} />
              <SkeletonBlock width="40%" height={12} borderRadius={radii.sm} />
            </View>
          </View>
        </SkeletonCard>
      )}
    />
  );
}

/** Person detail: hero card + info lines + navigation rows. */
export function PersonDetailSkeleton() {
  return (
    <View style={styles.detail} accessibilityLabel="Đang tải hồ sơ">
      <SkeletonCard padding={16} borderRadius={radii.xl}>
        <View style={styles.row}>
          <SkeletonAvatar size={72} shape="circle" />
          <View style={styles.info}>
            <SkeletonBlock width="55%" height={20} borderRadius={radii.sm} />
            <SkeletonBlock width="35%" height={14} borderRadius={radii.sm} />
          </View>
        </View>
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.xl}>
        <SkeletonText lines={4} lineHeight={14} gap={10} lastLineWidth="60%" />
      </SkeletonCard>
      <SkeletonList
        count={3}
        gap={12}
        renderItem={() => (
          <SkeletonBlock width="100%" height={56} borderRadius={radii.xl} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  info: { flex: 1, gap: 8 },
  detail: { gap: 16 },
});
