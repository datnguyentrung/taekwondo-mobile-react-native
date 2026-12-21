import { Permission } from "@/features/authorization/domain/permissions";
import { useCan } from "@/features/authorization/hooks/useAccess";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import {
  AdminButton,
  AdminPickerField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { DatePickerSheet } from "@/shared/ui/DatePickerSheet";
import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";
import {
  SegmentedControl,
  type SegmentedControlOption,
} from "@/shared/ui/SegmentedControl";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";
import { useRouter, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import {
  ChevronDown,
  InfoCircle,
  Pen2,
  People,
  VideoPlay,
} from "reicon-react-native";
import { StaffMonthlyBarChart } from "../components/MarketingCharts";
import { MarketingFilterSheet } from "../components/MarketingFilterSheet";
import { MarketingProgressBar } from "../components/MarketingPrimitives";
import { MarketingDetailSkeleton } from "../components/MarketingSkeletons";
import { TIME_PERIOD_OPTIONS } from "../constants/marketing.constants";
import type { MarketingTimePeriod } from "../domain/marketing.types";
import { overviewCount, overviewPercent } from "../domain/marketingOverview";
import { recruitmentTrendParams } from "../domain/recruitmentTrends";
import {
  type StaffFilter,
  type StaffTargetKind,
} from "../domain/staffAnalytics";
import {
  useSaveStaffTarget,
  useStaffDetailAnalytics,
} from "../queries/staffAnalyticsQueries";

function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return year && month && day ? `${day}/${month}/${year}` : isoDate;
}

function formatPeriodRange(filter: StaffFilter): string {
  try {
    const { fromDate, toDate } = recruitmentTrendParams(filter);
    const [fy, fm, fd] = fromDate.split("-");
    const [ty, tm, td] = toDate.split("-");
    if (fy && fm && fd && ty && tm && td) {
      return `${fd}/${fm} – ${td}/${tm}/${ty}`;
    }
    return `${fromDate} – ${toDate}`;
  } catch {
    return "";
  }
}

export function StaffDetailScreen({ staffId }: { staffId: string }) {
  const router = useRouter();
  const [filter, setFilter] = useState<StaffFilter>({ period: "this_month" });
  const [draft, setDraft] = useState(filter);
  const [filterOpen, setFilterOpen] = useState(false);
  const [datePicker, setDatePicker] = useState<"startDate" | "endDate" | null>(
    null,
  );
  const [targetSheetOpen, setTargetSheetOpen] = useState(false);
  const [targetKind, setTargetKind] =
    useState<StaffTargetKind>("monthly_enrollment");
  const [targetInput, setTargetInput] = useState("");
  const [error, setError] = useState("");

  const q = useStaffDetailAnalytics(staffId, filter);
  const save = useSaveStaffTarget(staffId);
  const canCreate = useCan(Permission.MARKETING_TARGET_CREATE);
  const canUpdate = useCan(Permission.MARKETING_TARGET_UPDATE);

  const report = q.report.data;
  const kpi = q.current.data?.currentKpi;
  const trend = q.current.data?.monthlyTrend;
  const target = kpi?.items.find(
    (item) =>
      item.targetType === "PAID_ENROLLMENT" && item.periodType === "MONTHLY",
  );
  const weekly = kpi?.items.find(
    (item) =>
      item.targetType === "CONTENT_PUBLISHED" && item.periodType === "WEEKLY",
  );
  const weeklyPercent = weekly?.completionPercentage;
  const targetValue = target?.targetValue;
  const monthStart = kpi && `${kpi.asOfDate.slice(0, 7)}-01`;
  const locked =
    monthStart != null &&
    target?.scope === "USER" &&
    target.periodStart <= monthStart;
  const mayEditMonthly =
    !!kpi &&
    q.current.isSuccess &&
    (target?.scope === "USER" ? canUpdate && !locked : canCreate);
  const mayEditWeekly =
    !!kpi &&
    q.current.isSuccess &&
    (weekly?.scope === "USER" ? canUpdate : canCreate);
  const mayEdit = mayEditMonthly || mayEditWeekly;
  const activeTarget = targetKind === "monthly_enrollment" ? target : weekly;
  const canSaveActiveTarget =
    targetKind === "monthly_enrollment" ? mayEditMonthly : mayEditWeekly;
  const targetKindOptions: readonly SegmentedControlOption<StaffTargetKind>[] =
    [
      { value: "monthly_enrollment", label: "Tuyển sinh (Tháng)" },
      { value: "weekly_content", label: "Nội dung (Tuần)" },
    ];

  const refresh = async () => {
    await Promise.all([
      q.canLoadCurrent ? q.current.refetch() : undefined,
      q.canLoadReport ? q.report.refetch() : undefined,
    ]);
  };
  const busy = q.current.isRefetching || q.report.isRefetching;
  const pending =
    (q.canLoadCurrent && q.current.isPending) ||
    (q.canLoadReport && q.report.isPending);
  const selectedPeriod = TIME_PERIOD_OPTIONS.find(
    (option) => option.value === filter.period,
  )?.label;
  const periodRangeLabel = useMemo(() => formatPeriodRange(filter), [filter]);
  const asOfLabel = kpi?.asOfDate ? formatShortDate(kpi.asOfDate) : null;
  const hasKpi = Boolean(target || weekly);

  return (
    <StackScreenLayout
      title="Hiệu suất nhân sự"
      contentContainerStyle={styles.scrollContent}
      onRefresh={refresh}
      refreshing={busy}
    >
      {/* Profile header */}
      <View style={styles.profileRow}>
        <UserAvatar name={q.name} mode="initials" size={52} />
        <View style={styles.profileCopy}>
          <ThemedText type="heading" style={styles.name}>
            {q.name}
          </ThemedText>
          <ThemedText type="bodySmall" style={styles.muted}>
            {q.groupName}
          </ThemedText>
        </View>
      </View>

      {/* Period selector bar */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Lọc thời gian: ${selectedPeriod ?? "Khoảng thời gian"}`}
        onPress={() => {
          setDraft(filter);
          setError("");
          setFilterOpen(true);
        }}
        style={({ pressed }) => [
          styles.periodBar,
          activeEffect(pressed, "pressedScale"),
        ]}
      >
        <ThemedText type="bodySmall" style={styles.periodLabel}>
          {selectedPeriod ?? "Khoảng thời gian"}
        </ThemedText>
        <View style={styles.periodRight}>
          {periodRangeLabel ? (
            <ThemedText type="caption" style={styles.periodRange}>
              {periodRangeLabel}
            </ThemedText>
          ) : null}
          <AppIcon
            icon={<ChevronDown />}
            size={16}
            color={Colors.light.textSecondary}
          />
        </View>
      </Pressable>

      {pending && !q.current.data && !report && <MarketingDetailSkeleton />}

      {(["current", "report"] as const).map((key) =>
        q[key].isError ? (
          <View key={key} style={styles.errorBox}>
            <ThemedText type="bodySmall" accessibilityRole="alert">
              Không tải được{" "}
              {key === "current"
                ? "hồ sơ, KPI và biểu đồ tháng"
                : "hiệu suất trong kỳ"}
              . Vui lòng thử lại.
            </ThemedText>
            <AdminButton
              label="Thử lại"
              onPress={() => {
                void q[key].refetch();
              }}
            />
          </View>
        ) : null,
      )}

      {/* Tổng quan tuyển sinh */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <ThemedText type="title">Tổng quan tuyển sinh</ThemedText>
          <ThemedText type="caption" style={styles.muted}>
            Trong kỳ
          </ThemedText>
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroCol}>
            <ThemedText type="caption" style={styles.heroLabel}>
              Học viên đã đóng phí
            </ThemedText>
            <ThemedText type="heading" style={styles.heroValue}>
              {overviewCount(report?.recruitment.paidEnrollmentCount)}
            </ThemedText>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroCol}>
            <ThemedText type="caption" style={styles.heroLabel}>
              Chuyển đổi
            </ThemedText>
            <ThemedText type="heading" style={styles.heroValue}>
              {overviewPercent(report?.recruitment.conversionPercentage)}
            </ThemedText>
            <ThemedText type="caption" style={styles.heroSubLabel}>
              Trong kỳ thống kê
            </ThemedText>
          </View>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCell}>
            <ThemedText type="heading" style={styles.summaryValue}>
              {overviewCount(report?.recruitment.leadCount)}
            </ThemedText>
            <ThemedText type="caption" style={styles.muted}>
              Ghi danh
            </ThemedText>
          </View>
          <View style={styles.verticalDivider} />
          <View style={styles.summaryCell}>
            <ThemedText type="heading" style={styles.summaryValue}>
              {overviewCount(report?.recruitment.trialAttendedCount)}
            </ThemedText>
            <ThemedText type="caption" style={styles.muted}>
              Đã tập thử
            </ThemedText>
          </View>
          <View style={styles.verticalDivider} />
          <View style={styles.summaryCell}>
            <ThemedText type="heading" style={styles.summaryValue}>
              {overviewCount(report?.recruitment.overdueCount)}
            </ThemedText>
            <ThemedText type="caption" style={styles.muted}>
              Khách quá hạn
            </ThemedText>
          </View>
        </View>
      </View>

      <View style={styles.sectionDivider} />

      {/* KPI hiện tại */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <ThemedText type="title">KPI hiện tại</ThemedText>
          {asOfLabel ? (
            <ThemedText type="caption" style={styles.muted}>
              {asOfLabel}
            </ThemedText>
          ) : null}
        </View>

        <View style={styles.kpiContentRow}>
          {!hasKpi && kpi ? (
            <View style={[styles.kpiEmptyBox, styles.kpiMainFlex]}>
              <AppIcon
                icon={<InfoCircle />}
                size={20}
                color={Colors.light.textSecondary}
              />
              <View style={styles.kpiEmptyCopy}>
                <ThemedText type="bodySmall" style={styles.bold}>
                  Chưa được giao KPI
                </ThemedText>
                <ThemedText type="caption" style={styles.muted}>
                  Tuyển sinh tháng và nội dung tuần
                </ThemedText>
              </View>
            </View>
          ) : (
            <View style={[styles.card, styles.kpiMainFlex]}>
              {target ? (
                <>
                  <ThemedText type="bodySmall" style={styles.muted}>
                    Mục tiêu tuyển sinh tháng hiện tại
                  </ThemedText>
                  <View style={styles.ratioRow}>
                    <ThemedText type="heading" style={styles.bigRatio}>
                      {overviewCount(target.actualValue)}/
                      {overviewCount(targetValue)}
                    </ThemedText>
                    <ThemedText type="title">
                      {overviewPercent(target.completionPercentage)}
                    </ThemedText>
                  </View>
                  <MarketingProgressBar
                    progress={(target.completionPercentage ?? 0) / 100}
                    color={Colors.light.header}
                    height={8}
                  />
                  {locked ? (
                    <ThemedText type="caption" style={styles.muted}>
                      KPI đã bắt đầu được giữ nguyên theo quy định.
                    </ThemedText>
                  ) : null}
                </>
              ) : null}
              {weekly ? (
                <View style={styles.weeklyRow}>
                  <ThemedText type="bodySmall" style={styles.muted}>
                    KPI nội dung tuần hiện tại
                  </ThemedText>
                  <ThemedText type="bodySmall" style={styles.bold}>
                    {overviewPercent(weeklyPercent)}
                  </ThemedText>
                </View>
              ) : null}
            </View>
          )}
          {mayEdit ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Giao và điều chỉnh chỉ tiêu"
              hitSlop={8}
              onPress={() => {
                const initialKind: StaffTargetKind = mayEditMonthly
                  ? "monthly_enrollment"
                  : "weekly_content";
                const initialVal =
                  initialKind === "monthly_enrollment"
                    ? targetValue
                    : weekly?.targetValue;
                setTargetKind(initialKind);
                setTargetInput(initialVal == null ? "" : String(initialVal));
                setError("");
                setTargetSheetOpen(true);
              }}
              style={({ pressed }) => [
                styles.kpiEditBtn,
                activeEffect(pressed, "pressedScale"),
              ]}
            >
              <AppIcon icon={<Pen2 />} size={24} color={Colors.light.primary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.sectionDivider} />

      {/* Xu hướng tuyển sinh theo tháng */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderBlock}>
          <ThemedText type="title">Xu hướng tuyển sinh theo tháng</ThemedText>
          <ThemedText type="caption" style={styles.muted}>
            Năm {trend?.year ?? new Date().getFullYear()} · Đã đóng phí theo
            tháng ghi danh
          </ThemedText>
        </View>
        {q.monthlySeries !== undefined ? (
          <StaffMonthlyBarChart data={q.monthlySeries} />
        ) : null}
      </View>

      <View style={styles.sectionDivider} />

      {/* Hiệu suất nội dung */}
      <View style={styles.section}>
        <ThemedText type="title">Hiệu suất nội dung</ThemedText>
        <View style={styles.contentSplit}>
          <View style={styles.contentHeroCol}>
            <ThemedText type="heading" style={styles.contentHeroValue}>
              {overviewCount(report?.content?.primaryViews)}
            </ThemedText>
            <ThemedText type="caption" style={styles.muted}>
              Lượt xem nội dung chính
            </ThemedText>
          </View>
          <View style={styles.verticalDivider} />
          <View style={styles.contentMetricsCol}>
            <View style={styles.contentMetricRow}>
              <ThemedText type="bodySmall" style={styles.muted}>
                Phụ trách chính
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.contentMetricValue}>
                {overviewCount(report?.content?.contentPrimary)}
              </ThemedText>
            </View>
            <View style={styles.contentMetricRow}>
              <ThemedText type="bodySmall" style={styles.muted}>
                Tham gia cùng đội
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.contentMetricValue}>
                {overviewCount(report?.content?.contentParticipated)}
              </ThemedText>
            </View>
          </View>
        </View>
      </View>

      {/* Hiệu quả link TBot */}
      <View style={styles.section}>
        <ThemedText type="title">Hiệu quả link TBot</ThemedText>
        <View style={styles.tbotGrid}>
          <View style={styles.tbotRow}>
            <View style={styles.tbotTile}>
              <ThemedText type="caption" style={styles.muted}>
                Truy cập mới
              </ThemedText>
              <ThemedText type="title" style={styles.tbotValue}>
                {overviewCount(report?.referral.newVisitors)}
              </ThemedText>
            </View>
            <View style={styles.tbotTile}>
              <ThemedText type="caption" style={styles.muted}>
                Bắt đầu chat
              </ThemedText>
              <ThemedText type="title" style={styles.tbotValue}>
                {overviewCount(report?.referral.chatStarted)}
              </ThemedText>
            </View>
          </View>
          <View style={styles.tbotRow}>
            <View style={styles.tbotTile}>
              <ThemedText type="caption" style={styles.muted}>
                Ghi danh
              </ThemedText>
              <ThemedText type="title" style={styles.tbotValue}>
                {overviewCount(report?.referral.leadCount)}
              </ThemedText>
            </View>
            <View style={[styles.tbotTile, styles.tbotTileHighlight]}>
              <ThemedText type="caption" style={styles.muted}>
                Đã đóng phí
              </ThemedText>
              <ThemedText type="title" style={styles.tbotHighlightValue}>
                {overviewCount(report?.referral.paidEnrollmentCount)}
              </ThemedText>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.sectionDivider} />

      {/* Quản lý chi tiết */}
      <View style={styles.section}>
        <NavigationMenu>
          <NavigationMenuItem
            icon={<People />}
            title="Danh sách giới thiệu & phụ trách"
            onPress={() =>
              router.push({
                pathname: "/marketing/leads",
                params: { staffId },
              } as Href)
            }
          />
          <NavigationMenuItem
            icon={<VideoPlay />}
            title="Danh sách nội dung Marketing"
            onPress={() => router.push("/marketing/content/published" as Href)}
          />
        </NavigationMenu>
      </View>

      <BottomSheetWindow
        visible={targetSheetOpen}
        title="Giao chỉ tiêu KPI"
        onClose={() => {
          if (!save.isPending) setTargetSheetOpen(false);
        }}
        footer={
          <AdminButton
            requiresNetwork
            label={save.isPending ? "Đang lưu…" : "Lưu chỉ tiêu"}
            disabled={
              save.isPending ||
              !canSaveActiveTarget ||
              !/^\d+$/.test(targetInput) ||
              Number(targetInput) < 1
            }
            onPress={() => {
              setError("");
              void save
                .mutateAsync({
                  value: targetInput,
                  kind: targetKind,
                  existing: activeTarget,
                  asOfDate: kpi?.asOfDate,
                })
                .then(() => setTargetSheetOpen(false))
                .catch((e) =>
                  setError(
                    e instanceof Error ? e.message : "Không lưu được chỉ tiêu.",
                  ),
                );
            }}
          />
        }
      >
        <View style={styles.sheetForm}>
          <SegmentedControl
            options={targetKindOptions}
            value={targetKind}
            onChange={(nextKind) => {
              setTargetKind(nextKind);
              const nextVal =
                nextKind === "monthly_enrollment"
                  ? targetValue
                  : weekly?.targetValue;
              setTargetInput(nextVal == null ? "" : String(nextVal));
              setError("");
            }}
          />
          <ThemedText type="bodySmall">
            {targetKind === "monthly_enrollment"
              ? `Chỉ tiêu tuyển sinh tháng của ${q.name}`
              : `Chỉ tiêu nội dung tuần của ${q.name}`}
          </ThemedText>
          <View style={styles.inputGroup}>
            <TextInput
              accessibilityLabel="Chỉ tiêu học viên đóng phí"
              placeholder="0"
              placeholderTextColor={Colors.light.textSecondary}
              value={targetInput}
              onChangeText={setTargetInput}
              keyboardType="number-pad"
              style={styles.inputField}
            />
            <ThemedText type="bodySmall" style={styles.inputUnit}>
              {targetKind === "monthly_enrollment" ? "học viên" : "nội dung"}
            </ThemedText>
          </View>
          {!canSaveActiveTarget && activeTarget?.scope === "USER" ? (
            <ThemedText type="caption" style={styles.muted}>
              KPI đã bắt đầu được giữ nguyên theo quy định.
            </ThemedText>
          ) : null}
          {!!error && (
            <ThemedText accessibilityRole="alert">{error}</ThemedText>
          )}
        </View>
      </BottomSheetWindow>

      <MarketingFilterSheet
        visible={filterOpen}
        title="Lọc hiệu suất nhân sự"
        onClose={() => setFilterOpen(false)}
        onReset={() => setDraft({ period: "this_month" })}
        onApply={() => {
          try {
            recruitmentTrendParams(draft);
          } catch (e) {
            setError(
              e instanceof Error ? e.message : "Khoảng thời gian không hợp lệ.",
            );
            return;
          }
          setFilter(draft);
          setFilterOpen(false);
        }}
        groups={[
          {
            key: "period",
            title: "Khoảng thời gian",
            options: TIME_PERIOD_OPTIONS.map((option) => ({
              value: option.value,
              label: option.label,
            })),
            selectedValues: [draft.period],
            onToggle: (value) =>
              setDraft({ ...draft, period: value as MarketingTimePeriod }),
            onSelectAll: () => setDraft({ period: "this_month" }),
            onClear: () => setDraft({ period: "this_month" }),
          },
        ]}
        overlay={
          <DatePickerSheet
            presentation="inline"
            visible={datePicker !== null}
            value={datePicker ? draft[datePicker] : undefined}
            onClose={() => setDatePicker(null)}
            onConfirm={(date) => {
              if (datePicker) setDraft({ ...draft, [datePicker]: date });
              setDatePicker(null);
            }}
          />
        }
      >
        {draft.period === "custom" ? (
          <>
            <AdminPickerField
              placeholder="Chọn ngày bắt đầu"
              label="Từ ngày"
              valueLabel={draft.startDate}
              onPress={() => setDatePicker("startDate")}
            />
            <AdminPickerField
              placeholder="Chọn ngày kết thúc"
              label="Đến ngày"
              valueLabel={draft.endDate}
              onPress={() => setDatePicker("endDate")}
            />
          </>
        ) : null}
        {!!error && <ThemedText accessibilityRole="alert">{error}</ThemedText>}
      </MarketingFilterSheet>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 18,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  profileCopy: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontWeight: "700",
    color: Colors.light.text,
  },
  muted: {
    color: Colors.light.textSecondary,
    fontSize: 13,
  },
  bold: {
    fontWeight: "700",
    color: Colors.light.text,
  },
  periodBar: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.75),
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  periodLabel: {
    fontWeight: "700",
    color: Colors.light.text,
  },
  periodRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  periodRange: {
    color: Colors.light.textSecondary,
    fontVariant: ["tabular-nums"],
  },
  errorBox: {
    gap: 8,
  },
  section: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  sectionHeaderBlock: {
    gap: 2,
  },
  sectionDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  heroCard: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: Colors.light.header,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    paddingVertical: 18,
    paddingHorizontal: 18,
  },
  heroCol: {
    flex: 1,
    justifyContent: "center",
    gap: 4,
  },
  heroDivider: {
    width: 1,
    backgroundColor: hexToRgba(Colors.light.surface, 0.22),
    marginHorizontal: 16,
  },
  heroLabel: {
    color: hexToRgba(Colors.light.surface, 0.85),
    fontSize: 12,
  },
  heroSubLabel: {
    color: hexToRgba(Colors.light.surface, 0.75),
    fontSize: 11,
  },
  heroValue: {
    color: Colors.light.surface,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  summaryCell: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  summaryValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "800",
    color: Colors.light.text,
    fontVariant: ["tabular-nums"],
  },
  verticalDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: "stretch",
    backgroundColor: Colors.light.divider,
    marginVertical: 4,
  },
  kpiEmptyBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: hexToRgba(Colors.light.divider, 0.25),
    borderRadius: radii.md,
    borderCurve: "continuous",
    padding: 12,
  },
  kpiEmptyCopy: {
    flex: 1,
    gap: 2,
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
  ratioRow: {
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
  weeklyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.light.divider,
  },
  contentSplit: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    gap: 16,
  },
  contentHeroCol: {
    flex: 1,
    gap: 4,
  },
  contentHeroValue: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    color: Colors.light.text,
    fontVariant: ["tabular-nums"],
  },
  contentMetricsCol: {
    flex: 1.2,
    gap: 10,
  },
  contentMetricRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  contentMetricValue: {
    fontWeight: "700",
    color: Colors.light.text,
    fontVariant: ["tabular-nums"],
  },
  tbotGrid: {
    gap: 10,
  },
  tbotRow: {
    flexDirection: "row",
    gap: 10,
  },
  tbotTile: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: hexToRgba(Colors.light.divider, 0.25),
    borderRadius: radii.md,
    borderCurve: "continuous",
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  tbotTileHighlight: {
    backgroundColor: Colors.light.primarySoft,
  },
  tbotValue: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.light.text,
    fontVariant: ["tabular-nums"],
  },
  tbotHighlightValue: {
    fontSize: 18,
    fontWeight: "800",
    color: Colors.light.primary,
    fontVariant: ["tabular-nums"],
  },
  sheetForm: {
    gap: 12,
    paddingBottom: 16,
  },
  kpiContentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  kpiMainFlex: {
    flex: 1,
  },
  kpiEditBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  inputGroup: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    gap: 8,
  },
  inputField: {
    flex: 1,
    textAlign: "center",
    fontSize: 24,
    fontWeight: "700",
    color: Colors.light.text,
    paddingVertical: 10,
    fontVariant: ["tabular-nums"],
  },
  inputUnit: {
    color: Colors.light.textSecondary,
    fontWeight: "500",
  },
});
