import { StyleSheet, View } from "react-native";

import { SkeletonBlock, SkeletonCard, SkeletonText } from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export function WalletDetailSkeleton() {
  return (
    <View style={styles.container} accessibilityLabel="Đang tải số dư học phí">
      <SkeletonCard padding={18} borderRadius={radii.lg}>
        <View style={styles.cardBody}>
          <SkeletonBlock width={110} height={14} borderRadius={6} />
          <SkeletonBlock width={180} height={32} borderRadius={8} />
          <SkeletonBlock width={130} height={12} borderRadius={6} />
        </View>
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={3} lineHeight={14} gap={10} lastLineWidth="62%" />
      </SkeletonCard>
    </View>
  );
}

export function WalletListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View style={styles.container} accessibilityLabel="Đang tải danh sách">
      {Array.from({ length: count }, (_, idx) => (
        <SkeletonCard key={idx} padding={16} borderRadius={radii.lg}>
          <View style={styles.cardBody}>
            <View style={styles.rowBetween}>
              <SkeletonBlock width="54%" height={15} borderRadius={6} />
              <SkeletonBlock width={76} height={22} borderRadius={radii.pill} />
            </View>
            <SkeletonBlock width="40%" height={13} borderRadius={6} />
          </View>
        </SkeletonCard>
      ))}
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
