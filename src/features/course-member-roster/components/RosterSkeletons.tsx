import { StyleSheet, View } from "react-native";

import {
  SkeletonAvatar,
  SkeletonBlock,
  SkeletonCard,
  SkeletonList,
} from "@/shared/ui/skeleton";
import { radii } from "@/theme";

/** Roster/student row: avatar + name/meta lines. */
export function RosterListSkeleton({ count = 6 }: { count?: number }) {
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
              <SkeletonBlock width="58%" height={16} borderRadius={radii.sm} />
              <SkeletonBlock width="38%" height={12} borderRadius={radii.sm} />
            </View>
          </View>
        </SkeletonCard>
      )}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  info: { flex: 1, gap: 8 },
});
