import { StyleSheet, View } from "react-native";

import {
  SkeletonAvatar,
  SkeletonBlock,
  SkeletonCard,
  SkeletonList,
  SkeletonText,
} from "@/shared/ui/skeleton";
import { Colors, hexToRgba, radii } from "@/theme";

/**
 * Matches `CourseCatalogCard` geometry (minHeight 168, 16px padding, radii.xl,
 * 60px icon box, 2-line title + 2 meta rows, 40px chevron pill) to prevent layout shift.
 */
export function CourseCatalogListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <SkeletonList
      count={count}
      gap={16}
      accessibilityLabel="Đang tải danh sách khóa học"
      renderItem={() => (
        <SkeletonCard padding={16} borderRadius={radii.xl} style={styles.catalogCard}>
          <View pointerEvents="none" style={styles.courseArc} />
          <View style={styles.catalogHeaderRow}>
            <SkeletonAvatar size={60} shape="rounded" borderRadius={radii.lg} />
            <View style={styles.catalogInfo}>
              <SkeletonText lines={2} lineHeight={18} gap={6} lastLineWidth="72%" />
              <View style={styles.metaRow}>
                <SkeletonBlock width={22} height={22} borderRadius={6} />
                <SkeletonBlock width="66%" height={14} borderRadius={radii.sm} />
              </View>
              <View style={styles.metaRow}>
                <SkeletonBlock width={22} height={22} borderRadius={6} />
                <SkeletonBlock width="52%" height={14} borderRadius={radii.sm} />
              </View>
            </View>
            <SkeletonAvatar size={40} shape="circle" />
          </View>
        </SkeletonCard>
      )}
    />
  );
}

/**
 * Matches `MyCoursePurchaseGroupCard` geometry (header band + grouped purchase rows).
 */
export function MyCoursePurchaseListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <SkeletonList
      count={count}
      gap={16}
      accessibilityLabel="Đang tải khóa học của tôi"
      renderItem={() => (
        <SkeletonCard padding={0} borderRadius={radii.xl}>
          <View style={styles.purchaseHeader}>
            <SkeletonBlock width="62%" height={20} borderRadius={radii.sm} />
            <SkeletonBlock width={18} height={18} borderRadius={4} />
          </View>
          <View style={styles.purchaseRows}>
            {[0, 1].map((rowIndex) => (
              <View
                key={rowIndex}
                style={[
                  styles.purchaseRow,
                  rowIndex === 0 ? styles.purchaseRowBorder : null,
                ]}
              >
                <View style={styles.purchaseCopy}>
                  <SkeletonBlock width="72%" height={15} borderRadius={radii.sm} />
                  <SkeletonBlock width="46%" height={13} borderRadius={radii.sm} />
                </View>
                <SkeletonBlock width={76} height={26} borderRadius={radii.pill} />
              </View>
            ))}
          </View>
        </SkeletonCard>
      )}
    />
  );
}

const styles = StyleSheet.create({
  catalogCard: {
    minHeight: 168,
  },
  courseArc: {
    position: "absolute",
    right: -106,
    bottom: -122,
    width: 256,
    height: 256,
    borderRadius: 128,
    backgroundColor: hexToRgba(Colors.light.primary, 0.05),
  },
  catalogHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 16,
  },
  catalogInfo: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  purchaseHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.light.primarySoft,
  },
  purchaseRows: {
    paddingHorizontal: 16,
  },
  purchaseRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 12,
  },
  purchaseRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  purchaseCopy: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
});
