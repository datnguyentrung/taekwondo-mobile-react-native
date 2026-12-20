import { useCallback, useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import {
  Eye,
  Heart,
  Message,
  Plus,
  Share,
  Tuning,
  VideoPlay,
} from "reicon-react-native";
import { useFocusEffect, useRouter, type Href } from "expo-router";

import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { FloatingActionButton } from "@/shared/ui/FloatingActionButton";
import { StatusBadge, type StatusBadgeTone } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import { AdminEmptyState } from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";
import type { AppIconElement } from "@/theme/icons";
import { MarketingFilterSheet } from "../components/MarketingFilterSheet";
import { formatCompactVi } from "../components/MarketingPrimitives";
import {
  PLATFORM_OPTIONS,
  TIME_PERIOD_OPTIONS,
} from "../constants/marketing.constants";
import type {
  MarketingContentItem,
  ContentPlatform,
  MarketingTimePeriod,
} from "../domain/marketing.types";
import { useMarketingStore } from "../store/marketing.store";
import { MarketingContentSkeleton } from "../components/MarketingSkeletons";

type ContentSortFilter = "all" | "high" | "latest";

const SORT_OPTIONS: readonly { value: ContentSortFilter; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "high", label: "Hiệu quả cao" },
  { value: "latest", label: "Mới nhất" },
];

function getSyncBadge(
  item: MarketingContentItem,
): { label: string; tone: StatusBadgeTone } | null {
  if (item.syncStatus === "synced") return null;
  if (item.syncStatus === "failed") {
    return { label: "Đồng bộ lỗi", tone: "warning" };
  }
  if (item.syncStatus === "unsupported") {
    return { label: "Chưa hỗ trợ đồng bộ", tone: "neutral" };
  }
  const hasMetrics =
    item.views != null ||
    item.likes != null ||
    item.comments != null ||
    item.shares != null;
  return {
    label: hasMetrics ? "Đang đồng bộ lại" : "Chờ đồng bộ số liệu",
    tone: "neutral",
  };
}

export function PublishedContentsScreen() {
  const router = useRouter();
  const contents = useMarketingStore((s) => s.contents);
  const isLoading = useMarketingStore((s) => s.isLoading);
  const fetchContents = useMarketingStore((s) => s.fetchContents);

  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [period, setPeriod] = useState<MarketingTimePeriod>("this_week");
  const [platformFilter, setPlatformFilter] = useState<ContentPlatform | "all">("all");
  const [sortFilter, setSortFilter] = useState<ContentSortFilter>("all");

  useFocusEffect(
    useCallback(() => {
      void fetchContents();
    }, [fetchContents]),
  );

  const filteredContents = useMemo(() => {
    const base = contents.filter((item) => {
      if (platformFilter !== "all" && item.platform !== platformFilter) {
        return false;
      }
      if (sortFilter === "high" && !item.isHighPerforming) {
        return false;
      }
      return true;
    });

    if (sortFilter === "high") {
      return [...base].sort((a, b) => (b.views??-1) - (a.views??-1));
    }
    return base;
  }, [contents, platformFilter, sortFilter]);

  return (
    <>
      <StackScreenLayout
        title="Nội dung đã đăng"
        refreshing={isLoading}
        onRefresh={fetchContents}
        rightActions={[
          <HeaderActionButton
            key="filter"
            icon={<Tuning />}
            label="Bộ lọc"
            onPress={() => setFilterSheetOpen(true)}
          />,
          <DefaultHeaderActions key="default-header-actions" />,
        ]}
        floatingContent={
          <FloatingActionButton requiresNetwork
            icon={<Plus />}
            label="Khai báo"
            accessibilityLabel="Khai báo nội dung mới"
            onPress={() => router.push("/marketing/content/create" as Href)}
          />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {isLoading && filteredContents.length === 0 ? (
          <MarketingContentSkeleton />
        ) : filteredContents.length === 0 ? (
          <AdminEmptyState message="Chưa có nội dung nào phù hợp bộ lọc." />
        ) : (
          <View style={styles.contentList}>
            {filteredContents.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => router.push(`/marketing/content/${item.id}` as Href)}
                style={({ pressed }) => [
                  styles.contentCard,
                  activeEffect(pressed, "pressedScale"),
                ]}
              >
                <View style={styles.thumbBox}>
                  {item.thumbnailUrl ? (
                    <Image
                      source={{ uri: item.thumbnailUrl }}
                      style={styles.thumbImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <AppIcon
                      icon={<VideoPlay />}
                      size={24}
                      color={Colors.light.textSecondary}
                    />
                  )}
                </View>
                <View style={styles.contentBody}>
                  <ThemedText type="featureLabel" numberOfLines={2}>
                    {item.title}
                  </ThemedText>
                  <ThemedText type="caption" style={styles.mutedText}>
                    {item.platformLabel} · Phụ trách: {item.ownerName}
                  </ThemedText>
                  <View style={styles.metricsRow}>
                    <MetricInline icon={<Eye />} value={formatCompactVi(item.views)} />
                    <MetricInline icon={<Heart />} value={formatCompactVi(item.likes)} />
                    <MetricInline icon={<Message />} value={formatCompactVi(item.comments)} />
                    <MetricInline icon={<Share />} value={formatCompactVi(item.shares)} />
                  </View>
                  {(() => {
                    const syncBadge = getSyncBadge(item);
                    return syncBadge ? (
                      <StatusBadge
                        label={syncBadge.label}
                        tone={syncBadge.tone}
                        style={styles.syncBadge}
                      />
                    ) : null;
                  })()}
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </StackScreenLayout>



      <MarketingFilterSheet
        visible={filterSheetOpen}
        title="Lọc nội dung đã đăng"
        groups={[
          {
            key: "sort",
            title: "Hiển thị",
            options: SORT_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
            })),
            selectedValues: [sortFilter],
            onToggle: (val) => setSortFilter(val as ContentSortFilter),
            onSelectAll: () => setSortFilter("all"),
            onClear: () => setSortFilter("all"),
          },
          {
            key: "period",
            title: "Khoảng thời gian",
            options: TIME_PERIOD_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
            })),
            selectedValues: [period],
            onToggle: (val) => setPeriod(val as MarketingTimePeriod),
            onSelectAll: () => setPeriod("this_week"),
            onClear: () => setPeriod("this_week"),
          },
          {
            key: "platform",
            title: "Nền tảng",
            options: PLATFORM_OPTIONS.map((o) => ({
              value: o.value,
              label: o.label,
            })),
            selectedValues: [platformFilter],
            onToggle: (val) => setPlatformFilter(val as ContentPlatform | "all"),
            onSelectAll: () => setPlatformFilter("all"),
            onClear: () => setPlatformFilter("all"),
          },
        ]}
        onReset={() => {
          setSortFilter("all");
          setPeriod("this_week");
          setPlatformFilter("all");
        }}
        onApply={() => setFilterSheetOpen(false)}
        onClose={() => setFilterSheetOpen(false)}
      />
    </>
  );
}

function MetricInline({
  icon,
  value,
}: {
  icon: AppIconElement;
  value: string;
}) {
  return (
    <View style={styles.metricInline}>
      <AppIcon icon={icon} size={13} color={Colors.light.textSecondary} />
      <ThemedText type="caption" style={styles.metricInlineText}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 112,
  },
  contentList: {
    gap: 10,
  },
  contentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    padding: 12,
  },
  thumbBox: {
    width: 72,
    height: 72,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: hexToRgba(Colors.light.divider, 0.25),
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  contentBody: {
    flex: 1,
    gap: 4,
  },
  mutedText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "400",
  },
  metricsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 4,
  },
  metricInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metricInlineText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "500",
  },
  syncBadge: {
    alignSelf: "flex-start",
    marginTop: 4,
  },
});
