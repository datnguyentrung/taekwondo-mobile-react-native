import { StyleSheet, View } from "react-native";

import {
  SkeletonBlock,
  SkeletonCard,
  SkeletonList,
  SkeletonText,
} from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export function PermissionCatalogSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View style={styles.container}>
      <SkeletonBlock height={44} borderRadius={radii.md} />
      <SkeletonList
        count={count}
        gap={10}
        accessibilityLabel="Đang tải danh sách quyền"
        renderItem={() => (
          <SkeletonCard padding={14} borderRadius={radii.md}>
            <View style={styles.row}>
              <View style={styles.copy}>
                <SkeletonText lines={2} lineHeight={14} gap={8} lastLineWidth="62%" />
              </View>
              <SkeletonBlock width={38} height={18} borderRadius={radii.pill} />
            </View>
          </SkeletonCard>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  copy: {
    flex: 1,
  },
});
