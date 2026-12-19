import { StyleSheet, View } from "react-native";

import {
  SkeletonAvatar,
  SkeletonBlock,
  SkeletonCard,
  SkeletonText,
} from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export function UserListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải danh sách người dùng"
    >
      {Array.from({ length: count }, (_, idx) => (
        <SkeletonCard key={idx} padding={14} borderRadius={radii.lg}>
          <View style={styles.row}>
            <SkeletonAvatar size={40} />
            <View style={styles.flexLines}>
              <SkeletonBlock width="54%" height={15} borderRadius={6} />
              <SkeletonBlock width="38%" height={12} borderRadius={6} />
            </View>
            <SkeletonBlock width={68} height={22} borderRadius={radii.pill} />
          </View>
        </SkeletonCard>
      ))}
    </View>
  );
}

export function UserDetailSkeleton() {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải thông tin người dùng"
    >
      <SkeletonCard padding={18} borderRadius={radii.lg}>
        <View style={styles.row}>
          <SkeletonAvatar size={52} />
          <View style={styles.flexLines}>
            <SkeletonBlock width="62%" height={18} borderRadius={7} />
            <SkeletonBlock width="42%" height={13} borderRadius={6} />
          </View>
        </View>
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={4} lineHeight={14} gap={10} lastLineWidth="60%" />
      </SkeletonCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  flexLines: { flex: 1, gap: 8 },
});
