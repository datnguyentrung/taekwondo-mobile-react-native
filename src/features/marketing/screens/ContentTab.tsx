import { sumKnown } from "../domain/marketingMetrics";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight, Plus, Video, VideoPlay } from "reicon-react-native";
import { useRouter, type Href } from "expo-router";

import { useAuthStore } from "@/features/authentication/store/auth.store";
import { Permission } from "@/features/authorization/domain/permissions";
import { useCan } from "@/features/authorization/hooks/useAccess";
import { AppIcon } from "@/shared/ui/AppIcon";
import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";
import { ThemedText } from "@/shared/ui/ThemedText";
import {
  Colors,
  activeEffect,
  hexToRgba,
  radii,
} from "@/theme";
import {
  PLATFORM_OPTIONS,
  TIME_PERIOD_OPTIONS,
} from "../constants/marketing.constants";
import type {
  ContentPlatform,
  MarketingTimePeriod,
} from "../domain/marketing.types";
import { useMarketingOverview } from "../queries/marketingOverviewQueries";
import { useSocialAccounts } from "../queries/socialAccountQueries";
import { useMarketingStore } from "../store/marketing.store";
import { MarketingFilterSheet } from "../components/MarketingFilterSheet";
import {
  SOCIAL_PLATFORM_ORDER,
  SocialPlatformBadge,
} from "../components/SocialPlatformBadge";
import {
  KpiMetricCard,
  MarketingProgressBar,
  MarketingSectionHeader,
  formatCompactVi,
} from "../components/MarketingPrimitives";
import { MarketingContentSkeleton } from "../components/MarketingSkeletons";

export function ContentTab({
  filterSheetOpen,
  onCloseFilterSheet,
}: {
  filterSheetOpen: boolean;
  onCloseFilterSheet: () => void;
}) {
  const router = useRouter();
  const contents = useMarketingStore((s) => s.contents);
  const isContentsLoading = useMarketingStore((s) => s.isLoading);
  const dashboard = useMarketingOverview({ period: "this_month" });
  const weeklyData = dashboard.weekly.data;
  const weeklyGoal = weeklyData?.kpi.find(
    (p) =>
      p.target.targetType === "CONTENT_PUBLISHED" &&
      p.target.periodType === "WEEKLY",
  );
  const weeklyContentDone = weeklyData?.content.contentCount ?? 0;
  const weeklyContentTarget = weeklyGoal?.target.targetValue ?? 0;
  const readableChannels = useCan(Permission.MARKETING_SOCIAL_ACCOUNT_READ);
  const roleAdmin = useAuthStore(
    (s) => s.user?.roles.some((r) => r === "SUPER_ADMIN" || r === "SYSTEM_ADMIN") ?? false,
  );
  const createChannelPerm = useCan(Permission.MARKETING_SOCIAL_ACCOUNT_CREATE);
  const canCreateChannel = roleAdmin && createChannelPerm;
  const socialAccountsQuery = useSocialAccounts(undefined, readableChannels);

  const channelSummary = useMemo(() => {
    const items = socialAccountsQuery.items;
    const distinct = SOCIAL_PLATFORM_ORDER.filter((p) =>
      items.some((a) => a.platform === p),
    );
    return {
      totalCount: socialAccountsQuery.totalElements ?? items.length,
      platformCount: distinct.length,
      badges: distinct.length > 0 ? distinct : SOCIAL_PLATFORM_ORDER,
    };
  }, [socialAccountsQuery.items, socialAccountsQuery.totalElements]);

  const [period, setPeriod] = useState<MarketingTimePeriod>("this_week");
  const [platformFilter, setPlatformFilter] = useState<ContentPlatform | "all">("all");

  const kpiProgress =
    weeklyContentTarget > 0 ? weeklyContentDone / weeklyContentTarget : 0;
  const kpiPercent = Math.round(kpiProgress * 100);
  const remainingContent = Math.max(0, weeklyContentTarget - weeklyContentDone);

  const platformSummary = useMemo(() => {
    const configs = [
      { platform: "instagram" as const, label: "Instagram", color: Colors.light.primary },
      { platform: "facebook" as const, label: "Facebook", color: Colors.light.info },
      { platform: "tiktok" as const, label: "TikTok", color: "#475569" },
      { platform: "youtube" as const, label: "YouTube", color: Colors.light.error },
    ];
    return configs.map((cfg) => {
      const items = contents.filter((c) => c.platform === cfg.platform);
      return {
        ...cfg,
        posts: items.length,
        views: sumKnown(items.map(c=>c.views)),
      };
    });
  }, [contents]);
  const maxPlatformViews = Math.max(...platformSummary.map((p) => p.views??0), 1);

  if (isContentsLoading && contents.length === 0) {
    return <MarketingContentSkeleton />;
  }

  return (
    <View style={styles.container}>
      {/* Kênh quản lý */}
      {readableChannels ? (
        <View style={styles.channelsCard}>
          <View style={styles.channelsHeader}>
            <ThemedText type="featureLabel">Kênh quản lý</ThemedText>
            {canCreateChannel ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Thêm kênh"
                hitSlop={8}
                onPress={() => router.push("/marketing/social-accounts/create" as Href)}
                style={({ pressed }) => [
                  styles.addChannelBtn,
                  activeEffect(pressed, "pressed"),
                ]}
              >
                <AppIcon icon={<Plus />} size={15} color={Colors.light.primary} />
                <ThemedText type="featureLabel" style={styles.addChannelText}>
                  Thêm kênh
                </ThemedText>
              </Pressable>
            ) : null}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quản lý kênh"
            onPress={() => router.push("/marketing/social-accounts" as Href)}
            style={({ pressed }) => [
              styles.channelsBody,
              activeEffect(pressed, "pressed"),
            ]}
          >
            <View style={styles.platformBadgeStrip}>
              {channelSummary.badges.map((platform, idx) => (
                <View
                  key={platform}
                  style={idx > 0 ? styles.platformBadgeOverlap : undefined}
                >
                  <SocialPlatformBadge
                    platform={platform}
                    shape="circle"
                    size={32}
                  />
                </View>
              ))}
            </View>

            <View style={styles.channelsCopy}>
              <ThemedText type="featureLabel">
                {channelSummary.totalCount} kênh
              </ThemedText>
              <ThemedText type="caption" style={styles.mutedText}>
                {channelSummary.platformCount} nền tảng
              </ThemedText>
            </View>

            <View style={styles.channelsManageRight}>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                Quản lý
              </ThemedText>
              <AppIcon
                icon={<ChevronRight />}
                size={16}
                color={Colors.light.textSecondary}
              />
            </View>
          </Pressable>
        </View>
      ) : null}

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
          {weeklyContentTarget === 0
            ? "Chưa cấu hình KPI nội dung tuần"
            : remainingContent > 0
              ? `Còn thiếu ${remainingContent} nội dung so với mục tiêu tuần`
              : "Đã hoàn thành mục tiêu nội dung tuần"}
        </ThemedText>
      </View>

      {/* 4 chỉ số tương tác */}
      <View style={styles.kpiGrid}>
        <KpiMetricCard
          label="Lượt xem"
          value={formatCompactVi(sumKnown(contents.map(c=>c.views)))}
          delta="--"
        />
        <KpiMetricCard
          label="Lượt thích"
          value={formatCompactVi(sumKnown(contents.map(c=>c.likes)))}
          delta="--"
        />
        <KpiMetricCard
          label="Bình luận"
          value={formatCompactVi(sumKnown(contents.map(c=>c.comments)))}
          delta="--"
        />
        <KpiMetricCard
          label="Chia sẻ"
          value={formatCompactVi(sumKnown(contents.map(c=>c.shares)))}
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
                progress={(row.views??0) / maxPlatformViews}
                color={row.color}
                height={6}
              />
            </Pressable>
          ))}
        </View>
      </View>

      {/* Nội dung đã đăng */}
      <NavigationMenu>
        <NavigationMenuItem
          icon={<VideoPlay />}
          title="Nội dung đã đăng"
          count={contents.length}
          onPress={() => router.push("/marketing/content/published" as Href)}
        />
      </NavigationMenu>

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

const styles = StyleSheet.create({
  container: {
    gap: 18,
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
  channelsCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.primary, 0.25),
    padding: 14,
    gap: 12,
  },
  channelsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addChannelBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 28,
  },
  addChannelText: {
    color: Colors.light.primary,
  },
  channelsBody: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  platformBadgeStrip: {
    flexDirection: "row",
    alignItems: "center",
  },
  platformBadgeOverlap: {
    marginLeft: -4,
  },
  channelsCopy: {
    flex: 1,
    gap: 2,
  },
  channelsManageRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
