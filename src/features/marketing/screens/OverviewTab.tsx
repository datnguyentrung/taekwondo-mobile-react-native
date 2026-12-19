import { sumKnown } from "../domain/marketingMetrics";
import { overviewCount, overviewPercent, percentageChange } from "../domain/marketingOverview";
import { mapAlertDtoToItem } from "../api/marketing.mapper";
import type { MarketingOverviewQueries } from "../queries/marketingOverviewQueries";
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
  MarketingOverviewSkeleton,
  MarketingTrendSkeleton,
} from "../components/MarketingSkeletons";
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
} from "../domain/marketing.types";
import { useMarketingStore } from "../store/marketing.store";
import type { UseQueryResult } from "@tanstack/react-query";
import { DatePickerSheet } from "@/shared/ui/DatePickerSheet";
import { AdminButton, AdminPickerField } from "@/shared/ui/admin/AdministrationPrimitives";
import { recruitmentTrendParams, type RecruitmentTrendFilter } from "../domain/recruitmentTrends";



export function OverviewTab({
  trends,
  dashboard,
  onTrendFiltersChange,
  filterSheetOpen,
  onCloseFilterSheet,
  onSwitchTab,
  onNavigateEnrollmentWithFilter,
}: {
  trends: UseQueryResult<EnrollmentTrendPoint[], Error>;
  dashboard: MarketingOverviewQueries;
  onTrendFiltersChange: (filter: RecruitmentTrendFilter) => void;
  filterSheetOpen: boolean;
  onCloseFilterSheet: () => void;
  onSwitchTab: (tab: MarketingTabKey) => void;
  onNavigateEnrollmentWithFilter: (opts: {
    status?: LeadStatus;
    source?: LeadSource;
  }) => void;
}) {
  const router = useRouter();
  const staff = useMarketingStore((s) => s.staff);
  const groups = useMarketingStore((s) => s.groups);
  const data = dashboard.overview.data;
  const monthlyPaidCount = data?.recruitment.paidEnrollmentCount;
  const monthlyGoal = data?.kpi.find(p => p.target.targetType === 'PAID_ENROLLMENT' && p.target.periodType === 'MONTHLY');
  const monthlyPaidTarget = data?.recruitmentTarget;
  const monthlyGoalDone = monthlyGoal?.actualValue;
  const weeklyData = dashboard.weekly.data;
  const weeklyGoal = weeklyData?.kpi.find(p => p.target.targetType === 'CONTENT_PUBLISHED' && p.target.periodType === 'WEEKLY');
  const weeklyContentDone = weeklyData?.content.contentCount;
  const weeklyContentTarget = weeklyGoal?.target.targetValue;
  const sourcePerformance = dashboard.sources.data ?? [];
  const alerts = (dashboard.alerts.data ?? []).filter(a => a.status === 'AVAILABLE' && a.count != null && a.count > 0).map(mapAlertDtoToItem);

  const [period, setPeriod] = useState<MarketingTimePeriod>("this_month");
  const [scopeLabel, setScopeLabel] = useState("Toàn trung tâm");
  const [draftPeriod, setDraftPeriod] = useState<MarketingTimePeriod>(period);
  const [draftScopeLabel, setDraftScopeLabel] = useState("all");
  const [draftStartDate, setDraftStartDate] = useState('');
  const [draftEndDate, setDraftEndDate] = useState('');
  const [datePicker, setDatePicker] = useState<'start' | 'end' | null>(null);
  const [filterError, setFilterError] = useState('');

  const periodLabel =
    TIME_PERIOD_OPTIONS.find((p) => p.value === period)?.label ?? "Tháng này";
  const goalProgress = monthlyPaidTarget && monthlyGoalDone != null ? monthlyGoalDone / monthlyPaidTarget : 0;
  const goalPercent = data?.recruitmentTargetCompletionPercentage;
  const remainingGoal = monthlyPaidTarget != null && monthlyGoalDone != null ? Math.max(0, monthlyPaidTarget - monthlyGoalDone) : null;
  const totalViews = weeklyData?.content.viewCount ?? null;
  const totalInteractions = sumKnown([weeklyData?.content.likeCount ?? null, weeklyData?.content.commentCount ?? null, weeklyData?.content.shareCount ?? null]);
  const paidChange = percentageChange(monthlyPaidCount, data?.previousPeriod?.paidEnrollmentCount);
  const topStaff = (dashboard.performance.data ?? []).map(metric => ({
    id: metric.subjectId,
    name:
      (metric as { subjectName?: string | null }).subjectName ??
      staff.find(member => member.id === metric.subjectId)?.name ??
      "Nhân sự",
    enrolledCount: metric.leadGenerated, paidCount: metric.paidEnrollment,
  }));
  const maxSourceEnrolled = Math.max(1, ...sourcePerformance.map(source => source.enrolled));

  const scopeOptions = [
    { value: 'all', label: 'Toàn trung tâm', teamId: undefined, userId: undefined },
    ...groups.map(g => ({ value: `team:${g.id}`, label: `Nhóm: ${g.name}`, teamId: g.id, userId: undefined })),
    ...staff.map(s => ({ value: `user:${s.id}`, label: `Nhân sự: ${s.name}`, teamId: undefined, userId: s.id })),
  ];

  const isInitialDashboardLoading =
    Object.values(dashboard).every((query) => query.isPending);

  if (isInitialDashboardLoading) {
    return (
      <View style={styles.container}>
        <ThemedText type="bodySmall" style={styles.mutedText}>{periodLabel} · {scopeLabel}</ThemedText>
        <MarketingOverviewSkeleton />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ThemedText type="bodySmall" style={styles.mutedText}>{periodLabel} · {scopeLabel}</ThemedText>
      {Object.entries(dashboard).map(([key, query]) => query.isError ?
        <View key={key}><ThemedText type="bodySmall" accessibilityRole="alert">Không tải được {({ overview: 'tổng quan', sources: 'nguồn ghi danh', alerts: 'cảnh báo', weekly: 'nội dung tuần', performance: 'hiệu suất nhân sự' } as Record<string, string>)[key]}.</ThemedText>
          <AdminButton label="Thử lại" variant="secondary" onPress={() => { void query.refetch(); }} /></View> : null)}

      {/* Vị trí 1 & 2: Hero Card — Học viên mới đã đóng phí & Mục tiêu tuyển sinh */}
      <View style={styles.heroCard}>
        <ThemedText type="bodySmall" style={styles.heroOverline}>
          Học viên mới đã đóng phí
        </ThemedText>
        <View style={styles.heroMainRow}>
          <ThemedText type="heading" style={styles.heroNumber}>
            {overviewCount(monthlyPaidCount)}
          </ThemedText>
          <View style={styles.heroTrendRow}>
            <AppIcon
              icon={paidChange.startsWith("-") ? <TrendDown /> : <TrendUp />}
              size={14}
              color={Colors.light.surface}
            />
            <ThemedText type="bodySmall" style={styles.heroTrendText}>
              {paidChange}
            </ThemedText>
          </View>
        </View>
        <ThemedText type="caption" style={styles.heroSub}>
          So với kỳ trước cùng số ngày
        </ThemedText>

        <View style={styles.heroDivider} />

        <View style={styles.heroGoalHeader}>
          <ThemedText type="bodySmall" style={styles.heroGoalLabel}>
            Mục tiêu tuyển sinh tháng
          </ThemedText>
          <ThemedText type="title" style={styles.heroGoalRatio}>
            {overviewCount(monthlyGoalDone)}/{overviewCount(monthlyPaidTarget)}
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
            Hoàn thành {overviewPercent(goalPercent)}
          </ThemedText>
          <ThemedText type="caption" style={styles.heroGoalFootText}>
            {remainingGoal == null ? "Chưa có mục tiêu hoặc số liệu KPI" : remainingGoal > 0
              ? `Còn thiếu ${remainingGoal} học viên`
              : "Đã đạt mục tiêu"}
          </ThemedText>
        </View>
      </View>

      {/* Vị trí 3: Bốn chỉ số tuyển sinh */}
      <View style={styles.kpiGrid}>
        <KpiMetricCard
          label="Ghi danh mới"
          value={overviewCount(data?.recruitment.leadCount)}
          delta={percentageChange(data?.recruitment.leadCount, data?.previousPeriod?.leadCount)}
          icon={<UserAdd />}
          onPress={() => onSwitchTab("enrollment")}
        />
        <KpiMetricCard
          label="Đã đến tập thử"
          value={overviewCount(data?.recruitment.trialAttendedCount)}
          delta={percentageChange(data?.recruitment.trialAttendedCount, data?.previousPeriod?.trialAttendedCount)}
          icon={<Users2 />}
          onPress={() => onSwitchTab("enrollment")}
        />
        <KpiMetricCard
          label="Chuyển đổi tuyển sinh"
          value={overviewPercent(data?.recruitmentConversionPercentage)}
          icon={<TrendUp />}
          onPress={() => onSwitchTab("enrollment")}
        />
        <KpiMetricCard
          label="Khách mới trên TBot"
          value={overviewCount(data?.referral.newVisitors)}
          delta={percentageChange(data?.referral.newVisitors, data?.previousReferral?.newVisitors)}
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
          {dashboard.alerts.isSuccess && !alerts.length && <ThemedText type="bodySmall">Không có cảnh báo cần xử lý.</ThemedText>}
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
        <ThemedText type="bodySmall" style={styles.mutedText}>{periodLabel} · {scopeLabel}</ThemedText>
        {trends.isPending && <MarketingTrendSkeleton />}
        {trends.isError && <>
          <ThemedText type="bodySmall" accessibilityRole="alert">Không tải được xu hướng tuyển sinh. Vui lòng thử lại.</ThemedText>
          <AdminButton label="Thử lại biểu đồ" variant="secondary" onPress={() => { void trends.refetch(); }} />
        </>}
        {trends.data !== undefined && <EnrollmentTrendLineChart data={trends.data} />}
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
              {overviewCount(weeklyContentDone)}/{overviewCount(weeklyContentTarget)}
            </ThemedText>
          </View>
          <MarketingProgressBar
            progress={
              weeklyContentTarget != null && weeklyContentTarget > 0 && weeklyContentDone != null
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
                —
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
          {dashboard.performance.isSuccess && topStaff.length === 0 ? (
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
          {dashboard.sources.isSuccess && sourcePerformance.length === 0 ? (
            <View style={styles.emptyBox}>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                Chưa có dữ liệu nguồn ghi danh
              </ThemedText>
            </View>
          ) : null}
          {sourcePerformance.map((item) => (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              disabled={!item.source}
              onPress={() => onNavigateEnrollmentWithFilter({ source: item.source })}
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
        overlay={<DatePickerSheet presentation="inline" visible={datePicker !== null}
          title={datePicker === 'start' ? 'Ngày bắt đầu' : 'Ngày kết thúc'}
          value={datePicker === 'start' ? draftStartDate : draftEndDate}
          onClose={() => setDatePicker(null)} onConfirm={date => {
            if (datePicker === 'start') setDraftStartDate(date); else setDraftEndDate(date);
            setDatePicker(null);
          }} />}
        footer={
          <FilterSheetActions
            canApply
            onReset={() => {
              setDraftPeriod("this_month");
              setDraftScopeLabel("all");
              setDraftStartDate(''); setDraftEndDate(''); setFilterError('');
            }}
            onApply={() => {
              const scope = scopeOptions.find(s => s.value === draftScopeLabel) ?? scopeOptions[0];
              const filter = { period: draftPeriod, teamId: scope.teamId, userId: scope.userId, startDate: draftStartDate, endDate: draftEndDate };
              try { recruitmentTrendParams(filter); } catch (error) {
                setFilterError(error instanceof Error ? error.message : 'Khoảng thời gian không hợp lệ.');
                return;
              }
              setFilterError('');
              onTrendFiltersChange(filter);
              setPeriod(draftPeriod);
              setScopeLabel(scope.label);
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
              options: scopeOptions,
              selectedValues: [draftScopeLabel],
              onToggle: (val) => setDraftScopeLabel(String(val)),
              onSelectAll: () => setDraftScopeLabel("all"),
              onClear: () => setDraftScopeLabel("all"),
            },
          ]}
        />
        {draftPeriod === 'custom' && <>
          <AdminPickerField label="Từ ngày" valueLabel={draftStartDate} placeholder="Chọn ngày bắt đầu" onPress={() => setDatePicker('start')} />
          <AdminPickerField label="Đến ngày (bao gồm)" valueLabel={draftEndDate} placeholder="Chọn ngày kết thúc" onPress={() => setDatePicker('end')} />
        </>}
        {!!filterError && <ThemedText type="bodySmall" accessibilityRole="alert">{filterError}</ThemedText>}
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
