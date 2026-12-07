import { sumKnown } from "../domain/marketingMetrics";
import { useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import {
  CalendarTick,
  ChevronRight,
  Clock,
  InfoCircle,
  Message,
  TrendDown,
  TrendUp,
  UserAdd,
  Users2,
} from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import {
  FilterSheetActions,
  MultiSelectFilterContent,
} from "@/shared/ui/MultiSelectFilterContent";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { Colors, activeEffect, effects, hexToRgba, radii } from "@/theme";
import { EnrollmentTrendLineChart } from "../components/MarketingCharts";
import {
  KpiMetricCard,
  MarketingProgressBar,
  MarketingSectionHeader,
  formatCompactVi,
} from "../components/MarketingPrimitives";
import { TIME_PERIOD_OPTIONS } from "../constants/marketing.constants";
import type {
  EnrollmentTrendPoint,
  LeadSource,
  LeadStatus,
  MarketingTabKey,
  MarketingTimePeriod,
  SourcePerformanceItem,
} from "../domain/marketing.types";
import { useMarketingStore } from "../store/marketing.store";

const ENROLLMENT_TREND_SERIES: EnrollmentTrendPoint[] = [];
const SOURCE_PERFORMANCE: SourcePerformanceItem[] = [];

export function OverviewTab({
  filterSheetOpen,
  onCloseFilterSheet,
  onSwitchTab,
  onNavigateEnrollmentWithFilter,
}: {
  filterSheetOpen: boolean;
  onCloseFilterSheet: () => void;
  onSwitchTab: (tab: MarketingTabKey) => void;
  onNavigateEnrollmentWithFilter: (opts: {
    status?: LeadStatus;
    source?: LeadSource;
  }) => void;
}) {
  const router = useRouter();
  const monthlyPaidCount = useMarketingStore((s) => s.monthlyPaidCount);
  const monthlyPaidTarget = useMarketingStore((s) => s.monthlyPaidTarget);
  const weeklyContentDone = useMarketingStore((s) => s.weeklyContentDone);
  const weeklyContentTarget = useMarketingStore((s) => s.weeklyContentTarget);
  const alerts = useMarketingStore((s) => s.alerts);
  const staff = useMarketingStore((s) => s.staff);
  const contents = useMarketingStore((s) => s.contents);
  const groups = useMarketingStore((s) => s.groups);

  const [period, setPeriod] = useState<MarketingTimePeriod>("this_month");
  const [scopeLabel, setScopeLabel] = useState("Toàn trung tâm");
  const [draftPeriod, setDraftPeriod] = useState<MarketingTimePeriod>(period);
  const [draftScopeLabel, setDraftScopeLabel] = useState(scopeLabel);

  const periodLabel =
    TIME_PERIOD_OPTIONS.find((p) => p.value === period)?.label ?? "Tháng này";
  const goalProgress =
    monthlyPaidTarget > 0 ? monthlyPaidCount / monthlyPaidTarget : 0;
  const goalPercent = Math.round(goalProgress * 100);
  const remainingGoal = Math.max(0, monthlyPaidTarget - monthlyPaidCount);

  const totalViews = sumKnown(contents.map(c=>c.views));
  const totalInteractions = sumKnown(contents.flatMap(c=>[c.likes,c.comments,c.shares]));
  const viralCount = contents.filter((c) => c.isHighPerforming).length;

  const topStaff = [...staff]
    .sort((a, b) => b.paidCount - a.paidCount)
    .slice(0, 3);
  const maxSourceEnrolled = Math.max(
    1,
    ...SOURCE_PERFORMANCE.map((s) => s.enrolled),
  );

  const scopeOptions = [
    "Toàn trung tâm",
    ...groups.map((g) => g.name),
    "Cơ sở Văn Quán",
    ...staff.map((s) => s.name),
  ];

  return (
    <View style={styles.container}>
      {/* Vị trí 1 & 2: Hero Card — Học viên mới đã đóng phí & Mục tiêu tuyển sinh */}
      <View style={styles.heroCard}>
        <ThemedText type="bodySmall" style={styles.heroOverline}>
          Học viên mới đã đóng phí
        </ThemedText>
        <View style={styles.heroMainRow}>
          <ThemedText type="heading" style={styles.heroNumber}>
            {monthlyPaidCount}
          </ThemedText>
          <View style={styles.heroTrendRow}>
            <AppIcon
              icon={<TrendUp />}
              size={14}
              color={Colors.light.surface}
            />
            <ThemedText type="bodySmall" style={styles.heroTrendText}>
              0%
            </ThemedText>
          </View>
        </View>
        <ThemedText type="caption" style={styles.heroSub}>
          So với cùng kỳ tháng trước
        </ThemedText>

        <View style={styles.heroDivider} />

        <View style={styles.heroGoalHeader}>
          <ThemedText type="bodySmall" style={styles.heroGoalLabel}>
            Mục tiêu tuyển sinh
          </ThemedText>
          <ThemedText type="title" style={styles.heroGoalRatio}>
            {monthlyPaidCount}/{monthlyPaidTarget}
          </ThemedText>
        </View>

        <MarketingProgressBar
          progress={goalProgress}
          color={Colors.light.surface}
          trackColor={hexToRgba(Colors.light.surface, 0.25)}
          height={8}
        />

        <View style={styles.heroGoalFooter}>
          <ThemedText type="caption" style={styles.heroGoalFootText}>
            Hoàn thành {goalPercent}%
          </ThemedText>
          <ThemedText type="caption" style={styles.heroGoalFootText}>
            {remainingGoal > 0
              ? `Còn thiếu ${remainingGoal} học viên`
              : "Đã đạt mục tiêu"}
          </ThemedText>
        </View>
      </View>

      {/* Vị trí 3: Bốn chỉ số tuyển sinh */}
      <View style={styles.kpiGrid}>
        <KpiMetricCard
          label="Ghi danh mới"
          value="0"
          delta="--"
          icon={<UserAdd />}
          onPress={() => onSwitchTab("enrollment")}
        />
        <KpiMetricCard
          label="Đã đến tập thử"
          value="0"
          delta="--"
          icon={<Users2 />}
          onPress={() => onSwitchTab("enrollment")}
        />
        <KpiMetricCard
          label="Chuyển đổi tuyển sinh"
          value="0%"
          delta="--"
          icon={<TrendUp />}
          onPress={() => onSwitchTab("enrollment")}
        />
        <KpiMetricCard
          label="Khách mới trên TBot"
          value="0"
          delta="--"
          icon={<Message />}
          onPress={() => onNavigateEnrollmentWithFilter({ source: "tbot" })}
        />
      </View>

      {/* Vị trí 4: Cần xử lý */}
      <View style={styles.section}>
        <MarketingSectionHeader
          title="Cần xử lý"
          actionLabel="Xem tất cả"
          onAction={() => onSwitchTab("enrollment")}
        />
        <View style={styles.listCard}>
          {alerts.map((alert, idx) => {
            const alertIcon =
              alert.key === "overdue_care" ? (
                <Clock />
              ) : alert.key === "need_trial" ? (
                <CalendarTick />
              ) : alert.key === "kpi_behind" ? (
                <InfoCircle />
              ) : (
                <TrendDown />
              );
            const iconColor =
              alert.severity === "error"
                ? Colors.light.error
                : alert.severity === "warning"
                  ? Colors.light.warning
                  : Colors.light.textSecondary;

            return (
              <Pressable
                key={`${alert.id}-${idx}`}
                accessibilityRole="button"
                accessibilityLabel={`${alert.title}: ${alert.count}`}
                onPress={() => {
                  if (alert.leadStatusFilter) {
                    onNavigateEnrollmentWithFilter({
                      status: alert.leadStatusFilter,
                    });
                  } else {
                    onSwitchTab(alert.targetTab);
                  }
                }}
                style={({ pressed }) => [
                  styles.alertRow,
                  idx < alerts.length - 1 ? styles.rowBorder : null,
                  activeEffect(pressed, "pressedHighlight"),
                ]}
              >
                <View style={styles.alertLeft}>
                  <AppIcon icon={alertIcon} size={18} color={iconColor} />
                  <ThemedText type="bodySmall" style={styles.alertTitle}>
                    {alert.title}
                  </ThemedText>
                </View>
                <View style={styles.alertRight}>
                  <ThemedText
                    type="featureLabel"
                    style={[styles.alertCount, { color: iconColor }]}
                  >
                    {alert.count}
                  </ThemedText>
                  <AppIcon
                    icon={<ChevronRight />}
                    size={16}
                    color={Colors.light.textSecondary}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Vị trí 5: Xu hướng tuyển sinh */}
      <View style={styles.section}>
        <MarketingSectionHeader title="Xu hướng tuyển sinh" />
        <EnrollmentTrendLineChart data={ENROLLMENT_TREND_SERIES} />
      </View>

      {/* Vị trí 6: Tiến độ nội dung tuần */}
      <View style={styles.section}>
        <MarketingSectionHeader
          title="Tiến độ nội dung tuần"
          actionLabel="Chi tiết"
          onAction={() => onSwitchTab("content")}
        />
        <View style={styles.card}>
          <View style={styles.contentGoalRow}>
            <ThemedText type="bodySmall" style={styles.mutedText}>
              Nội dung đã xuất bản
            </ThemedText>
            <ThemedText type="featureLabel" style={styles.boldText}>
              {weeklyContentDone}/{weeklyContentTarget}
            </ThemedText>
          </View>
          <MarketingProgressBar
            progress={
              weeklyContentTarget > 0
                ? weeklyContentDone / weeklyContentTarget
                : 0
            }
            color={Colors.light.header}
            height={8}
          />
          <View style={styles.threeColRow}>
            <View style={styles.statCol}>
              <ThemedText type="caption" style={styles.mutedText}>
                Lượt xem
              </ThemedText>
              <ThemedText type="title" style={styles.boldText}>
                {formatCompactVi(totalViews)}
              </ThemedText>
            </View>
            <View style={styles.statCol}>
              <ThemedText type="caption" style={styles.mutedText}>
                Tương tác
              </ThemedText>
              <ThemedText type="title" style={styles.boldText}>
                {formatCompactVi(totalInteractions)}
              </ThemedText>
            </View>
            <View style={styles.statCol}>
              <ThemedText type="caption" style={styles.mutedText}>
                Video viral
              </ThemedText>
              <ThemedText type="title" style={styles.boldText}>
                {viralCount}
              </ThemedText>
            </View>
          </View>
        </View>
      </View>

      {/* Vị trí 7: Hiệu suất tuyển sinh */}
      <View style={styles.section}>
        <MarketingSectionHeader
          title="Hiệu suất tuyển sinh"
          actionLabel="Xem tất cả"
          onAction={() => onSwitchTab("team")}
        />
        <View style={styles.listCard}>
          {topStaff.length === 0 ? (
            <View style={styles.emptyBox}>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                Chưa có dữ liệu hiệu suất tuyển sinh
              </ThemedText>
            </View>
          ) : null}
          {topStaff.map((member, index) => (
            <Pressable
              key={member.id}
              accessibilityRole="button"
              onPress={() =>
                router.push(`/marketing/staff/${member.id}` as Href)
              }
              style={({ pressed }) => [
                styles.staffRow,
                index < topStaff.length - 1 ? styles.rowBorder : null,
                activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <ThemedText type="bodySmall" style={styles.rankIndex}>
                {index + 1}
              </ThemedText>
              <UserAvatar name={member.name} mode="initials" size={38} />
              <View style={styles.staffCopy}>
                <ThemedText type="featureLabel">{member.name}</ThemedText>
                <ThemedText type="caption" style={styles.mutedText}>
                  {member.enrolledCount} ghi danh
                </ThemedText>
              </View>
              <View style={styles.staffMetricRight}>
                <ThemedText type="title" style={styles.boldText}>
                  {member.paidCount}
                </ThemedText>
                <ThemedText type="caption" style={styles.mutedText}>
                  Đã đóng phí
                </ThemedText>
              </View>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Vị trí 8: Nguồn ghi danh */}
      <View style={styles.section}>
        <MarketingSectionHeader title="Nguồn ghi danh" />
        <View style={styles.card}>
          {SOURCE_PERFORMANCE.length === 0 ? (
            <View style={styles.emptyBox}>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                Chưa có dữ liệu nguồn ghi danh
              </ThemedText>
            </View>
          ) : null}
          {SOURCE_PERFORMANCE.map((item) => (
            <Pressable
              key={item.source}
              accessibilityRole="button"
              onPress={() =>
                onNavigateEnrollmentWithFilter({ source: item.source })
              }
              style={({ pressed }) => [
                styles.sourceRow,
                activeEffect(pressed, "pressed"),
              ]}
            >
              <ThemedText
                type="bodySmall"
                numberOfLines={2}
                style={styles.sourceName}
              >
                {item.label}
              </ThemedText>
              <View style={styles.sourceBarWrap}>
                <MarketingProgressBar
                  progress={item.enrolled / maxSourceEnrolled}
                  color={Colors.light.header}
                  height={8}
                />
              </View>
              <ThemedText type="featureLabel" style={styles.sourceCount}>
                {item.enrolled}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Bộ lọc tổng quan */}
      <BottomSheetWindow
        visible={filterSheetOpen}
        title="Lọc tổng quan"
        accessibilityLabel="Lọc tổng quan"
        backdropAccessibilityLabel="Đóng lọc tổng quan"
        onClose={onCloseFilterSheet}
        footer={
          <FilterSheetActions
            canApply
            onReset={() => {
              setDraftPeriod("this_month");
              setDraftScopeLabel("Toàn trung tâm");
            }}
            onApply={() => {
              setPeriod(draftPeriod);
              setScopeLabel(draftScopeLabel);
              onCloseFilterSheet();
            }}
          />
        }
      >
        <MultiSelectFilterContent
          groups={[
            {
              key: "period",
              title: "Khoảng thời gian",
              options: TIME_PERIOD_OPTIONS.map((o) => ({
                value: o.value,
                label: o.label,
              })),
              selectedValues: [draftPeriod],
              onToggle: (val) => setDraftPeriod(val as MarketingTimePeriod),
              onSelectAll: () => setDraftPeriod("this_month"),
              onClear: () => setDraftPeriod("this_month"),
            },
            {
              key: "scope",
              title: "Phạm vi dữ liệu",
              options: scopeOptions.map((s) => ({ value: s, label: s })),
              selectedValues: [draftScopeLabel],
              onToggle: (val) => setDraftScopeLabel(String(val)),
              onSelectAll: () => setDraftScopeLabel("Toàn trung tâm"),
              onClear: () => setDraftScopeLabel("Toàn trung tâm"),
            },
          ]}
        />
      </BottomSheetWindow>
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
  heroCard: {
    backgroundColor: Colors.light.header,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    padding: 18,
    gap: 8,
    ...effects.card,
  },
  heroOverline: {
    color: hexToRgba(Colors.light.surface, 0.9),
    fontSize: 13,
  },
  heroMainRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  heroNumber: {
    color: Colors.light.surface,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "800",
  },
  heroTrendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingBottom: 4,
  },
  heroTrendText: {
    color: Colors.light.surface,
    fontSize: 14,
    fontWeight: "700",
  },
  heroSub: {
    color: hexToRgba(Colors.light.surface, 0.8),
    fontSize: 12,
    fontWeight: "400",
  },
  heroDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: hexToRgba(Colors.light.surface, 0.25),
    marginVertical: 6,
  },
  heroGoalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroGoalLabel: {
    color: Colors.light.surface,
    fontSize: 14,
    fontWeight: "600",
  },
  heroGoalRatio: {
    color: Colors.light.surface,
    fontSize: 16,
    fontWeight: "700",
  },
  heroGoalFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroGoalFootText: {
    color: hexToRgba(Colors.light.surface, 0.85),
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
  listCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    overflow: "hidden",
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    padding: 14,
    gap: 12,
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  alertRow: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  alertLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  alertTitle: {
    color: Colors.light.text,
    fontSize: 14,
  },
  alertRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  alertCount: {
    fontSize: 15,
    fontWeight: "700",
  },
  contentGoalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  threeColRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  statCol: {
    flex: 1,
    gap: 2,
  },
  mutedText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "400",
  },
  boldText: {
    color: Colors.light.text,
    fontWeight: "700",
  },
  staffRow: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  rankIndex: {
    width: 16,
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
  staffCopy: {
    flex: 1,
    gap: 2,
  },
  staffMetricRight: {
    alignItems: "flex-end",
  },
  sourceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 32,
  },
  sourceName: {
    width: 96,
    fontSize: 13,
    color: Colors.light.text,
  },
  sourceBarWrap: {
    flex: 1,
  },
  sourceCount: {
    width: 28,
    textAlign: "right",
    fontSize: 13,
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
  sheetRowTextSelected: {
    color: Colors.light.primary,
    fontWeight: "600",
  },
  emptyBox: {
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
