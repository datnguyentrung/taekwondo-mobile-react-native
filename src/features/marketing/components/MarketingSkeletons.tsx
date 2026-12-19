import { StyleSheet, View } from "react-native";

import {
  SkeletonAvatar,
  SkeletonBlock,
  SkeletonCard,
  SkeletonText,
} from "@/shared/ui/skeleton";
import { radii } from "@/theme";

export function MarketingOverviewSkeleton() {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải tổng quan marketing"
    >
      <SkeletonCard padding={18} borderRadius={radii.lg}>
        <View style={styles.heroSkeleton}>
          <SkeletonBlock width={140} height={14} borderRadius={6} />
          <SkeletonBlock width={96} height={34} borderRadius={8} />
          <SkeletonBlock width="72%" height={12} borderRadius={6} />
        </View>
      </SkeletonCard>

      <View style={styles.kpiGrid}>
        {[0, 1, 2, 3].map((idx) => (
          <SkeletonCard
            key={idx}
            padding={14}
            borderRadius={radii.md}
            style={styles.kpiCard}
          >
            <View style={styles.kpiInner}>
              <SkeletonBlock width="58%" height={12} borderRadius={6} />
              <SkeletonBlock width="42%" height={24} borderRadius={7} />
            </View>
          </SkeletonCard>
        ))}
      </View>

      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <View style={styles.chartSkeleton}>
          <SkeletonBlock width={160} height={16} borderRadius={7} />
          <SkeletonBlock width="100%" height={160} borderRadius={radii.md} />
        </View>
      </SkeletonCard>

      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={3} lineHeight={14} gap={10} lastLineWidth="68%" />
      </SkeletonCard>
    </View>
  );
}

export function MarketingTrendSkeleton() {
  return (
    <SkeletonCard padding={16} borderRadius={radii.lg}>
      <SkeletonBlock width="100%" height={160} borderRadius={radii.md} />
    </SkeletonCard>
  );
}

export function MarketingEnrollmentSkeleton() {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải tuyển sinh"
    >
      <View style={styles.kpiGrid}>
        {[0, 1, 2, 3].map((idx) => (
          <SkeletonCard
            key={idx}
            padding={14}
            borderRadius={radii.md}
            style={styles.kpiCard}
          >
            <View style={styles.kpiInner}>
              <SkeletonBlock width="62%" height={12} borderRadius={6} />
              <SkeletonBlock width="46%" height={24} borderRadius={7} />
            </View>
          </SkeletonCard>
        ))}
      </View>

      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <View style={styles.funnelSkeleton}>
          {[0, 1, 2, 3].map((idx) => (
            <View key={idx} style={styles.funnelRow}>
              <View style={styles.rowBetween}>
                <SkeletonBlock width="48%" height={13} borderRadius={6} />
                <SkeletonBlock width={54} height={13} borderRadius={6} />
              </View>
              <SkeletonBlock width="100%" height={10} borderRadius={radii.pill} />
            </View>
          ))}
        </View>
      </SkeletonCard>

      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={3} lineHeight={14} gap={10} lastLineWidth="70%" />
      </SkeletonCard>
    </View>
  );
}

export function MarketingContentSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải danh sách nội dung"
    >
      {Array.from({ length: count }, (_, idx) => (
        <SkeletonCard key={idx} padding={16} borderRadius={radii.lg}>
          <View style={styles.contentRow}>
            <SkeletonBlock width={48} height={48} borderRadius={radii.md} />
            <View style={styles.flexLines}>
              <SkeletonBlock width="76%" height={15} borderRadius={6} />
              <SkeletonBlock width="52%" height={12} borderRadius={6} />
              <View style={styles.rowBetween}>
                <SkeletonBlock width={72} height={12} borderRadius={6} />
                <SkeletonBlock width={64} height={18} borderRadius={radii.pill} />
              </View>
            </View>
          </View>
        </SkeletonCard>
      ))}
    </View>
  );
}

export function MarketingTeamSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải danh sách đội ngũ"
    >
      {Array.from({ length: count }, (_, idx) => (
        <SkeletonCard key={idx} padding={16} borderRadius={radii.lg}>
          <View style={styles.teamRow}>
            <SkeletonAvatar size={40} />
            <View style={styles.flexLines}>
              <View style={styles.rowBetween}>
                <SkeletonBlock width="48%" height={15} borderRadius={6} />
                <SkeletonBlock width={58} height={20} borderRadius={radii.pill} />
              </View>
              <SkeletonBlock width="38%" height={12} borderRadius={6} />
            </View>
          </View>
        </SkeletonCard>
      ))}
    </View>
  );
}

export function MarketingDetailSkeleton() {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải chi tiết"
    >
      <SkeletonCard padding={18} borderRadius={radii.lg}>
        <View style={styles.heroSkeleton}>
          <SkeletonBlock width="68%" height={20} borderRadius={7} />
          <SkeletonBlock width="44%" height={14} borderRadius={6} />
        </View>
      </SkeletonCard>

      <View style={styles.kpiGrid}>
        {[0, 1].map((idx) => (
          <SkeletonCard
            key={idx}
            padding={14}
            borderRadius={radii.md}
            style={styles.kpiCard}
          >
            <View style={styles.kpiInner}>
              <SkeletonBlock width="54%" height={12} borderRadius={6} />
              <SkeletonBlock width="40%" height={22} borderRadius={7} />
            </View>
          </SkeletonCard>
        ))}
      </View>

      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={4} lineHeight={14} gap={10} lastLineWidth="62%" />
      </SkeletonCard>
    </View>
  );
}

export function MarketingGrowthHistorySkeleton() {
  return (
    <View
      style={styles.container}
      accessibilityLabel="Đang tải lịch sử tăng trưởng"
    >
      <SkeletonBlock width={140} height={14} borderRadius={6} />
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={3} lineHeight={14} gap={10} lastLineWidth="60%" />
      </SkeletonCard>
      <SkeletonBlock width={140} height={14} borderRadius={6} />
      <View style={styles.pillsRow}>
        {[0, 1, 2, 3].map((idx) => (
          <SkeletonBlock
            key={idx}
            width={74}
            height={32}
            borderRadius={radii.pill}
          />
        ))}
      </View>
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonBlock width="100%" height={180} borderRadius={radii.md} />
      </SkeletonCard>
      <SkeletonBlock width={140} height={14} borderRadius={6} />
      <SkeletonCard padding={16} borderRadius={radii.lg}>
        <SkeletonText lines={3} lineHeight={14} gap={10} lastLineWidth="72%" />
      </SkeletonCard>
    </View>
  );
}

export function SettingRowSubtitleSkeleton() {
  return <SkeletonBlock width={148} height={12} borderRadius={6} />;
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  heroSkeleton: {
    gap: 10,
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  kpiCard: {
    width: "48%",
    flexGrow: 1,
  },
  kpiInner: {
    gap: 8,
  },
  chartSkeleton: {
    gap: 12,
  },
  funnelSkeleton: {
    gap: 14,
  },
  funnelRow: {
    gap: 6,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  teamRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  flexLines: {
    flex: 1,
    gap: 8,
  },
  pillsRow: {
    flexDirection: "row",
    gap: 8,
  },
});
