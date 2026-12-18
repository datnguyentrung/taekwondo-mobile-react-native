import { StyleSheet, View } from "react-native";

import {
  SkeletonBlock,
  SkeletonCard,
  SkeletonList,
  SkeletonText,
} from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export function AnnouncementHistorySkeleton({ count = 4 }: { count?: number }) {
  return (
    <SkeletonList
      count={count}
      gap={12}
      accessibilityLabel="Đang tải thông báo đã gửi"
      renderItem={() => (
        <SkeletonCard padding={16} borderRadius={radii.lg}>
          <SkeletonText lines={2} lineHeight={16} gap={6} lastLineWidth="60%" />
          <View style={styles.row}>
            <SkeletonBlock width={72} height={22} borderRadius={radii.pill} />
            <SkeletonBlock width={96} height={14} borderRadius={radii.sm} />
          </View>
        </SkeletonCard>
      )}
    />
  );
}

export function AnnouncementDetailSkeleton() {
  return (
    <View style={styles.detail} accessibilityLabel="Đang tải chi tiết thông báo">
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={4} lineHeight={16} gap={8} lastLineWidth="50%" />
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <View style={styles.row}>
          <SkeletonBlock width={120} height={120} borderRadius={60} />
          <View style={styles.grow}>
            <SkeletonText lines={3} lineHeight={14} gap={8} />
          </View>
        </View>
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <View style={styles.row}>
          <SkeletonBlock width="30%" height={64} borderRadius={radii.md} />
          <SkeletonBlock width="30%" height={64} borderRadius={radii.md} />
          <SkeletonBlock width="30%" height={64} borderRadius={radii.md} />
        </View>
      </SkeletonCard>
    </View>
  );
}

export function ScheduledAnnouncementListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <SkeletonList
      count={count}
      gap={12}
      accessibilityLabel="Đang tải danh sách thông báo hẹn giờ"
      renderItem={() => (
        <SkeletonCard padding={16} borderRadius={radii.lg}>
          <SkeletonText lines={2} lineHeight={16} gap={6} lastLineWidth="65%" />
          <View style={styles.row}>
            <SkeletonBlock width={84} height={22} borderRadius={radii.pill} />
            <SkeletonBlock width={110} height={14} borderRadius={radii.sm} />
          </View>
        </SkeletonCard>
      )}
    />
  );
}

export function ScheduledAnnouncementDetailSkeleton() {
  return (
    <View style={styles.detail} accessibilityLabel="Đang tải chi tiết thông báo hẹn giờ">
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={4} lineHeight={16} gap={8} lastLineWidth="55%" />
      </SkeletonCard>
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={3} lineHeight={14} gap={8} lastLineWidth="70%" />
      </SkeletonCard>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 10,
  },
  grow: { flex: 1 },
  detail: { gap: 14 },
});
