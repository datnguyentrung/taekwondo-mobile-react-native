import { StyleSheet, View } from "react-native";

import { SkeletonBlock, SkeletonCard, SkeletonText } from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export function DeviceListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải danh sách thiết bị"
    >
      {Array.from({ length: count }, (_, idx) => (
        <SkeletonCard key={idx} padding={16} borderRadius={radii.lg}>
          <View style={styles.cardBody}>
            <View style={styles.rowBetween}>
              <SkeletonBlock width="52%" height={16} borderRadius={6} />
              <SkeletonBlock width={76} height={22} borderRadius={radii.pill} />
            </View>
            <SkeletonBlock width="44%" height={13} borderRadius={6} />
          </View>
        </SkeletonCard>
      ))}
    </View>
  );
}

export function DeviceDetailSkeleton() {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải thông tin thiết bị"
    >
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={4} lineHeight={14} gap={10} lastLineWidth="58%" />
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
