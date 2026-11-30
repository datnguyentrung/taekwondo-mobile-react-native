import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import {
  Eye,
  Heart,
  Message,
  Share,
  Video,
  VideoPlay,
} from "reicon-react-native";
import { useRouter, type Href } from "expo-router";

import { AppIcon } from "@/shared/ui/AppIcon";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  Colors,
  activeEffect,
  hexToRgba,
  radii,
} from "@/theme";
import type { AppIconElement } from "@/theme/icons";
import {
  PLATFORM_OPTIONS,
  TIME_PERIOD_OPTIONS,
} from "../constants/marketing.constants";
import type {
  ContentPlatform,
  MarketingTimePeriod,
} from "../domain/marketing.types";
import { useMarketingStore } from "../store/marketing.store";
import { DeclareContentSheet } from "../components/DeclareContentSheet";
import { MarketingFilterSheet } from "../components/MarketingFilterSheet";
import {
  KpiMetricCard,
  MarketingProgressBar,
  MarketingSectionHeader,
  formatCompactVi,
} from "../components/MarketingPrimitives";

type ContentFilterTab = "all" | "high" | "latest";

export function ContentTab({
  filterSheetOpen,
  onCloseFilterSheet,
}: {
  filterSheetOpen: boolean;
  onCloseFilterSheet: () => void;
}) {
  const router = useRouter();
  const contents = useMarketingStore((s) => s.contents);
  const weeklyContentDone = useMarketingStore((s) => s.weeklyContentDone);
  const weeklyContentTarget = useMarketingStore((s) => s.weeklyContentTarget);

  const [period, setPeriod] = useState<MarketingTimePeriod>("this_week");
  const [platformFilter, setPlatformFilter] = useState<ContentPlatform | "all">("all");
  const [filterTab, setFilterTab] = useState<ContentFilterTab>("all");
  const [declareSheetOpen, setDeclareSheetOpen] = useState(false);

  const periodLabel =
    TIME_PERIOD_OPTIONS.find((p) => p.value === period)?.label ?? "Tuần này";
  const platformLabel =
    PLATFORM_OPTIONS.find((p) => p.value === platformFilter)?.label ?? "Mọi nền tảng";

  const kpiProgress =
    weeklyContentTarget > 0 ? weeklyContentDone / weeklyContentTarget : 0;
  const kpiPercent = Math.round(kpiProgress * 100);
  const remainingContent = Math.max(0, weeklyContentTarget - weeklyContentDone);

  const filteredContents = useMemo(() => {
    const base = contents.filter((item) => {
      if (platformFilter !== "all" && item.platform !== platformFilter) {
        return false;
      }
      if (filterTab === "high" && !item.isHighPerforming) {
        return false;
      }
      return true;
    });

    if (filterTab === "high") {
      return [...base].sort((a, b) => b.views - a.views);
    }
    return base;
  }, [contents, filterTab, platformFilter]);

  const platformSummary = useMemo(() => {
    const configs = [
      { platform: "facebook" as const, label: "Facebook", color: Colors.light.info },
      { platform: "tiktok" as const, label: "TikTok", color: "#475569" },
      { platform: "youtube" as const, label: "YouTube", color: Colors.light.error },
    ];
    return configs.map((cfg) => {
      const items = contents.filter((c) => c.platform === cfg.platform);
      return {
        ...cfg,
        posts: items.length,
        views: items.reduce((acc, c) => acc + c.views, 0),
      };
    });
  }, [contents]);
  const maxPlatformViews = Math.max(...platformSummary.map((p) => p.views), 1);

  return (
    <View style={styles.container}>
      {/* Tiến độ KPI nội dung */}
      <View style={styles.card}>
        <ThemedText type="bodySmall" style={styles.mutedText}>
          Tiến độ KPI nội dung
        </ThemedText>
        <View style={styles.kpiProgressHeader}>
          <ThemedText type="heading" style={styles.bigRatio}>
            {weeklyContentDone}/{weeklyContentTarget}
          </ThemedText>
          <ThemedText type="title" style={styles.percentText}>
            {kpiPercent}%
          </ThemedText>
        </View>
        <MarketingProgressBar
          progress={kpiProgress}
          color={Colors.light.header}
          height={8}
        />
        <ThemedText type="caption" style={styles.mutedText}>
          {remainingContent > 0
            ? `Còn thiếu ${remainingContent} nội dung so với mục tiêu tuần`
            : "Đã hoàn thành mục tiêu nội dung tuần"}
        </ThemedText>
      </View>

      {/* 4 chỉ số tương tác */}
      <View style={styles.kpiGrid}>
        <KpiMetricCard
          label="Lượt xem"
          value={String(contents.reduce((acc, c) => acc + c.views, 0))}
          delta="--"
        />
        <KpiMetricCard
          label="Lượt thích"
          value={String(contents.reduce((acc, c) => acc + c.likes, 0))}
          delta="--"
        />
        <KpiMetricCard
          label="Bình luận"
          value={String(contents.reduce((acc, c) => acc + c.comments, 0))}
          delta="--"
        />
        <KpiMetricCard
          label="Chia sẻ"
          value={String(contents.reduce((acc, c) => acc + c.shares, 0))}
          delta="--"
        />
      </View>

      {/* Hiệu quả theo nền tảng */}
      <View style={styles.section}>
        <MarketingSectionHeader title="Hiệu quả theo nền tảng" />
        <View style={styles.card}>
          {platformSummary.map((row) => (
            <Pressable
              key={row.platform}
              accessibilityRole="button"
              onPress={() =>
                setPlatformFilter((prev) =>
                  prev === row.platform ? "all" : row.platform,
                )
              }
              style={({ pressed }) => [
                styles.platformRow,
                activeEffect(pressed, "pressed"),
              ]}
            >
              <View style={styles.platformHeader}>
                <View style={styles.platformLeft}>
                  <AppIcon icon={<Video />} size={18} color={row.color} />
                  <View>
                    <ThemedText type="featureLabel">{row.label}</ThemedText>
                    <ThemedText type="caption" style={styles.mutedText}>
                      {row.posts} bài đăng
                    </ThemedText>
                  </View>
                </View>
                <View style={styles.platformRight}>
                  <ThemedText type="featureLabel">
                    {formatCompactVi(row.views)}
                  </ThemedText>
                  <ThemedText type="caption" style={styles.mutedText}>
                    Lượt xem
                  </ThemedText>
                </View>
              </View>
              <MarketingProgressBar
                progress={row.views / maxPlatformViews}
                color={row.color}
                height={6}
              />
            </Pressable>
          ))}
        </View>
      </View>

      {/* Nội dung đã đăng */}
      <View style={styles.section}>
        <MarketingSectionHeader
          title="Nội dung đã đăng"
          actionLabel="Khai báo"
          actionVariant="primaryButton"
          onAction={() => setDeclareSheetOpen(true)}
        />

        <View style={styles.filterChips}>
          {(
            [
              { key: "all", label: "Tất cả" },
              { key: "high", label: "Hiệu quả cao" },
              { key: "latest", label: "Mới nhất" },
            ] as const
          ).map((chip) => {
            const active = chip.key === filterTab;
            return (
              <Pressable
                key={chip.key}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setFilterTab(chip.key)}
                style={({ pressed }) => [
                  styles.filterChip,
                  active && styles.filterChipActive,
                  activeEffect(pressed, "pressedScale"),
                ]}
              >
                <ThemedText
                  type="caption"
                  style={active ? styles.filterChipTextActive : styles.filterChipText}
                >
                  {chip.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.contentList}>
          {filteredContents.length === 0 ? (
            <View style={{ paddingVertical: 24, alignItems: "center" }}>
              <ThemedText type="bodySmall" style={styles.muted}>
                Chưa có nội dung nào
              </ThemedText>
            </View>
          ) : null}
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
                <AppIcon
                  icon={<VideoPlay />}
                  size={24}
                  color={Colors.light.textSecondary}
                />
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
                {item.syncStatus === "pending" ? (
                  <StatusBadge label="Chờ đồng bộ số liệu" tone="neutral" style={styles.syncBadge} />
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>
      </View>

      <DeclareContentSheet
        visible={declareSheetOpen}
        onClose={() => setDeclareSheetOpen(false)}
      />

      <MarketingFilterSheet
        visible={filterSheetOpen}
        title="Lọc nội dung"
        groups={[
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
          setPeriod("this_week");
          setPlatformFilter("all");
        }}
        onApply={onCloseFilterSheet}
        onClose={onCloseFilterSheet}
      />
    </View>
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
  container: {
    gap: 18,
  },
  filterRow: {
    flexDirection: "row",
    gap: 10,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    padding: 14,
    gap: 10,
  },
  kpiProgressHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  bigRatio: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "800",
    color: Colors.light.text,
  },
  percentText: {
    color: Colors.light.text,
    fontWeight: "700",
  },
  mutedText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "400",
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  section: {
    gap: 10,
  },
  platformRow: {
    gap: 6,
  },
  platformHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  platformLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  platformRight: {
    alignItems: "flex-end",
  },
  filterChips: {
    flexDirection: "row",
    gap: 8,
  },
  filterChip: {
    minHeight: 34,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    justifyContent: "center",
  },
  filterChipActive: {
    backgroundColor: Colors.light.text,
    borderColor: Colors.light.text,
  },
  filterChipText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  filterChipTextActive: {
    color: Colors.light.surface,
    fontSize: 12,
    fontWeight: "600",
  },
  contentList: {
    gap: 10,
  },
  contentCard: {
    flexDirection: "row",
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
  },
  contentBody: {
    flex: 1,
    gap: 4,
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
  sheetList: {
    gap: 4,
    paddingBottom: 16,
  },
  sheetSectionTitle: {
    marginTop: 8,
    marginBottom: 4,
    color: Colors.light.textSecondary,
  },
  sheetRow: {
    minHeight: 46,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: radii.md,
  },
  sheetRowSelected: {
    backgroundColor: hexToRgba(Colors.light.primary, 0.08),
  },
  muted: {
    color: Colors.light.textSecondary,
  },
});
