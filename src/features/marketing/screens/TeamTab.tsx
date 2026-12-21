import { Permission, useCan } from "@/features/authorization";
import { useRouter, type Href } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight, Crown, Tuning, Users2 } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import {
  SegmentedControl,
  type SegmentedControlOption,
} from "@/shared/ui/SegmentedControl";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import {
  AdminAddIconButton,
  AdminButton,
  AdminChip,
  AdminEmptyState,
  AdminInfoBanner,
  AdminPickerField,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";
import { CreateMarketingTeamSheet } from "../components/CreateMarketingTeamSheet";
import { MarketingFilterSheet } from "../components/MarketingFilterSheet";
import {
  KpiMetricCard,
  MarketingProgressBar,
  MarketingSectionHeader,
} from "../components/MarketingPrimitives";
import { MarketingTeamSkeleton } from "../components/MarketingSkeletons";
import {
  STAFF_SORT_OPTIONS,
  TIME_PERIOD_OPTIONS,
  type StaffSortKey,
} from "../constants/marketing.constants";
import type { MarketingTimePeriod } from "../domain/marketing.types";
import { useMarketingStore } from "../store/marketing.store";

import { DatePickerSheet } from "@/shared/ui/DatePickerSheet";
import { overviewCount, overviewPercent } from "../domain/marketingOverview";
import { recruitmentTrendParams } from "../domain/recruitmentTrends";
import { weeklyKpiSummary, type StaffFilter } from "../domain/staffAnalytics";
import type { StaffDirectory } from "../queries/staffAnalyticsQueries";

type TeamSegmentKey = "staff" | "groups";

export function TeamTab({
  directory,
  filter,
  onFilterChange,
  activeSegment,
  onSegmentChange,
  filterSheetOpen,
  onCloseFilterSheet,
}: {
  directory: StaffDirectory;
  filter: StaffFilter;
  onFilterChange: (filter: StaffFilter) => void;
  activeSegment: TeamSegmentKey;
  onSegmentChange: (segment: TeamSegmentKey) => void;
  filterSheetOpen: boolean;
  onCloseFilterSheet: () => void;
}) {
  const router = useRouter();
  const canCreateStaff = useCan(Permission.MARKETING_TEAM_MEMBER_CREATE);
  const canReadTeam = useCan(Permission.MARKETING_TEAM_READ);
  const staff = directory.staff;
  const groups = useMarketingStore((s) => s.groups);
  const groupsTotalCount = useMarketingStore((s) => s.groupsTotalCount);
  const isLoading =
    directory.performance.isPending || directory.roster.isPending;
  const isGroupsLoading = useMarketingStore((s) => s.isGroupsLoading);
  const groupsError = useMarketingStore((s) => s.groupsError);
  const fetchGroups = useMarketingStore((s) => s.fetchGroups);

  const setActiveSegment = onSegmentChange;
  const [period, setPeriod] = useState<MarketingTimePeriod>("this_month");
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [draftPeriod, setDraftPeriod] = useState<MarketingTimePeriod>(period);
  const [draftGroupFilter, setDraftGroupFilter] = useState<string>(groupFilter);
  const [searchQuery, setSearchQuery] = useState("");
  const [groupSearchQuery, setGroupSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<StaffSortKey>("paid");
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const [draftStart, setDraftStart] = useState("");
  const [draftEnd, setDraftEnd] = useState("");
  const [picker, setPicker] = useState<"start" | "end" | null>(null);
  const [filterError, setFilterError] = useState("");
  const [createTeamSheetOpen, setCreateTeamSheetOpen] = useState(false);

  useEffect(() => {
    if (activeSegment !== "groups" || !canReadTeam) return;
    const timer = setTimeout(() => {
      void fetchGroups({ keyword: groupSearchQuery.trim() || undefined });
    }, 300);
    return () => clearTimeout(timer);
  }, [activeSegment, canReadTeam, fetchGroups, groupSearchQuery]);

  const segmentOptions = useMemo<
    readonly SegmentedControlOption<TeamSegmentKey>[]
  >(
    () => [
      { value: "staff", label: "Nhân sự" },
      { value: "groups", label: "Nhóm đội", badge: groupsTotalCount },
    ],
    [groupsTotalCount],
  );

  const filteredStaff = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const base = staff.filter((s) => {
      if (
        groupFilter !== "all" &&
        !(s.groupIds ?? [s.groupId]).includes(groupFilter)
      )
        return false;
      if (!query) return true;
      return (
        s.name.toLowerCase().includes(query) ||
        s.groupName.toLowerCase().includes(query)
      );
    });

    return [...base].sort((a, b) => {
      if (sortBy === "enrolled")
        return (b.enrolledCount ?? -Infinity) - (a.enrolledCount ?? -Infinity);
      if (sortBy === "conversion")
        return (
          (b.conversionRate ?? -Infinity) - (a.conversionRate ?? -Infinity)
        );
      if (sortBy === "kpi")
        return (
          (b.weeklyKpiPercent ?? -Infinity) - (a.weeklyKpiPercent ?? -Infinity)
        );
      return (b.paidCount ?? -Infinity) - (a.paidCount ?? -Infinity);
    });
  }, [groupFilter, searchQuery, sortBy, staff]);

  const podiumTop3 = useMemo(() => {
    const byPaid = [...staff].sort(
      (a, b) => (b.paidCount ?? -Infinity) - (a.paidCount ?? -Infinity),
    );
    return {
      first: byPaid[0],
      second: byPaid[1],
      third: byPaid[2],
    };
  }, [staff]);

  const kpi = weeklyKpiSummary(staff);

  return (
    <View style={styles.container}>
      <ThemedText type="bodySmall">
        {
          TIME_PERIOD_OPTIONS.find((option) => option.value === filter.period)
            ?.label
        }{" "}
        · KPI nội dung tuần hiện tại
      </ThemedText>
      {(["roster", "performance", "weekly"] as const).map((key) =>
        directory[key].isError ? (
          <View key={key}>
            <AdminInfoBanner tone="warning">
              Không tải được{" "}
              {key === "roster"
                ? "hồ sơ đội ngũ"
                : key === "weekly"
                  ? "KPI tuần"
                  : "hiệu suất tuyển sinh"}
              .
            </AdminInfoBanner>
            <AdminButton
              label="Thử lại"
              onPress={() => {
                void directory[key].refetch();
              }}
            />
          </View>
        ) : null,
      )}

      {/* 4 chỉ số tổng quan đội ngũ */}
      <View style={styles.kpiGrid}>
        <KpiMetricCard
          label="Nhân sự Marketing"
          value={
            directory.performance.data !== undefined
              ? overviewCount(staff.length)
              : "—"
          }
        />
        <KpiMetricCard
          label="Nhóm Marketing"
          value={
            directory.roster.data !== undefined
              ? overviewCount(
                  directory.roster.data.filter(
                    (entry) =>
                      !filter.teamId ||
                      entry.team.marketingTeamId === filter.teamId,
                  ).length,
                )
              : "—"
          }
          onPress={() => setActiveSegment("groups")}
        />
        <KpiMetricCard
          label="Đạt KPI nội dung tuần"
          value={
            directory.weekly.data !== undefined
              ? kpi.completed + "/" + kpi.assigned
              : "—"
          }
        />
        <KpiMetricCard
          label="Chưa hoàn thành KPI tuần"
          value={
            directory.weekly.data !== undefined
              ? overviewCount(kpi.incomplete)
              : "—"
          }
        />
      </View>
      {/* Tab chuyển đổi Nhân sự / Nhóm đội */}
      <SegmentedControl
        value={activeSegment}
        onChange={setActiveSegment}
        options={segmentOptions}
      />

      {activeSegment === "staff" ? (
        <>
          {/* Thanh tìm kiếm & nút thêm nhân sự */}
          <View style={styles.searchRow}>
            <View style={styles.searchFieldWrap}>
              <AdminSearchField
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Tìm kiếm nhân sự..."
                clearButtonMode="while-editing"
              />
            </View>
            {canCreateStaff ? (
              <AdminAddIconButton
                onPress={() =>
                  router.push({
                    pathname: "/marketing/staff/create",
                    params:
                      groupFilter !== "all"
                        ? { defaultGroupId: groupFilter }
                        : undefined,
                  } as Href)
                }
                accessibilityLabel="Tạo mới nhân sự"
              />
            ) : null}
          </View>

          {directory.performance.isSuccess && podiumTop3.first ? (
            <View style={styles.section}>
              <MarketingSectionHeader
                title="Xếp hạng tuyển sinh"
                actionLabel="Nhóm"
                onAction={() => router.push("/marketing/groups" as Href)}
              />
              <View style={styles.podiumCard}>
                <View style={styles.podiumRow}>
                  {[
                    {
                      member: podiumTop3.second,
                      rank: 2,
                      block: styles.podiumSilver,
                    },
                    {
                      member: podiumTop3.first,
                      rank: 1,
                      block: styles.podiumGold,
                    },
                    {
                      member: podiumTop3.third,
                      rank: 3,
                      block: styles.podiumBronze,
                    },
                  ]
                    .filter((item) => item.member)
                    .map(({ member, rank, block }) => (
                      <Pressable
                        key={member.id}
                        accessibilityRole="button"
                        onPress={() =>
                          router.push(("/marketing/staff/" + member.id) as Href)
                        }
                        style={styles.podiumCol}
                      >
                        {rank === 1 && (
                          <AppIcon
                            icon={<Crown />}
                            size={18}
                            color={Colors.light.warning}
                          />
                        )}
                        <UserAvatar
                          name={member.name}
                          mode="initials"
                          size={40}
                        />
                        <ThemedText
                          type="caption"
                          numberOfLines={1}
                          style={styles.podiumName}
                        >
                          {member.name}
                        </ThemedText>
                        <ThemedText type="title" style={styles.podiumScore}>
                          {overviewCount(member.paidCount)}
                        </ThemedText>
                        <View style={[styles.podiumBlock, block]}>
                          <ThemedText
                            type="title"
                            style={styles.podiumRankText}
                          >
                            {rank}
                          </ThemedText>
                        </View>
                      </Pressable>
                    ))}
                </View>
                <ThemedText type="caption" style={styles.podiumCaption}>
                  Xếp theo số học viên mới đã đóng phí trong kỳ
                </ThemedText>
              </View>
            </View>
          ) : null}

          {/* Danh sách nhân sự */}
          <View style={styles.section}>
            <View style={styles.listHeader}>
              <ThemedText type="title">Danh sách nhân sự</ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Sắp xếp nhân sự"
                hitSlop={8}
                onPress={() => setSortSheetOpen(true)}
                style={({ pressed }) => [
                  styles.sortButton,
                  activeEffect(pressed, "pressed"),
                ]}
              >
                <AppIcon
                  icon={<Tuning />}
                  size={16}
                  color={Colors.light.textSecondary}
                />
                <ThemedText type="caption" style={styles.mutedText}>
                  {STAFF_SORT_OPTIONS.find((s) => s.value === sortBy)?.label}
                </ThemedText>
              </Pressable>
            </View>

            <View style={styles.staffList}>
              {isLoading && staff.length === 0 ? (
                <MarketingTeamSkeleton />
              ) : filteredStaff.length === 0 ? (
                <AdminEmptyState
                  message={
                    searchQuery.trim()
                      ? "Không tìm thấy nhân sự phù hợp."
                      : "Chưa có nhân sự trong đội ngũ."
                  }
                />
              ) : (
                filteredStaff.map((member) => {
                  const kpiColor =
                    (member.weeklyKpiPercent ?? -1) >= 100
                      ? Colors.light.success
                      : Colors.light.warning;

                  return (
                    <Pressable
                      key={member.id}
                      accessibilityRole="button"
                      onPress={() =>
                        router.push(`/marketing/staff/${member.id}` as Href)
                      }
                      style={({ pressed }) => [
                        styles.staffCard,
                        activeEffect(pressed, "pressedScale"),
                      ]}
                    >
                      <View style={styles.staffCardHeader}>
                        <UserAvatar
                          name={member.name}
                          mode="initials"
                          size={40}
                        />
                        <View style={styles.staffIdentity}>
                          <ThemedText type="featureLabel">
                            {member.name}
                          </ThemedText>
                          <ThemedText type="caption" style={styles.mutedText}>
                            {member.groupName}
                          </ThemedText>
                        </View>
                        <AppIcon
                          icon={<ChevronRight />}
                          size={18}
                          color={Colors.light.textSecondary}
                        />
                      </View>

                      <View style={styles.staffMetricsRow}>
                        <View style={styles.staffMetricCol}>
                          <ThemedText type="caption" style={styles.mutedText}>
                            Đã đóng phí
                          </ThemedText>
                          <ThemedText type="title" style={styles.metricValue}>
                            {overviewCount(member.paidCount)}
                          </ThemedText>
                        </View>
                        <View style={styles.staffMetricCol}>
                          <ThemedText type="caption" style={styles.mutedText}>
                            Ghi danh
                          </ThemedText>
                          <ThemedText type="title" style={styles.metricValue}>
                            {overviewCount(member.enrolledCount)}
                          </ThemedText>
                        </View>
                        <View style={styles.staffMetricCol}>
                          <ThemedText type="caption" style={styles.mutedText}>
                            Chuyển đổi
                          </ThemedText>
                          <ThemedText type="title" style={styles.metricValue}>
                            {overviewPercent(member.conversionRate)}
                          </ThemedText>
                        </View>
                      </View>

                      <ThemedText type="caption" style={styles.mutedText}>
                        {overviewCount(member.primaryContentCount)} nội dung
                        chính · {overviewCount(member.participatedContentCount)}{" "}
                        nội dung tham gia trong kỳ
                      </ThemedText>

                      <View style={styles.kpiRow}>
                        <ThemedText type="caption" style={styles.mutedText}>
                          KPI nội dung tuần
                        </ThemedText>
                        <ThemedText
                          type="caption"
                          style={[styles.kpiPercent, { color: kpiColor }]}
                        >
                          {overviewPercent(member.weeklyKpiPercent)}
                        </ThemedText>
                      </View>
                      <MarketingProgressBar
                        progress={(member.weeklyKpiPercent ?? 0) / 100}
                        color={kpiColor}
                        height={6}
                      />
                    </Pressable>
                  );
                })
              )}
            </View>
          </View>
        </>
      ) : (
        <>
          {/* Thanh tìm kiếm & nút thêm nhóm đội */}
          <View style={styles.searchRow}>
            <View style={styles.searchFieldWrap}>
              <AdminSearchField
                value={groupSearchQuery}
                onChangeText={setGroupSearchQuery}
                placeholder="Tìm kiếm nhóm đội..."
                clearButtonMode="while-editing"
              />
            </View>
            <AdminAddIconButton
              onPress={() => setCreateTeamSheetOpen(true)}
              accessibilityLabel="Tạo mới nhóm đội"
            />
          </View>

          {/* Danh sách nhóm đội Marketing */}
          <View style={styles.section}>
            <View style={styles.listHeader}>
              <ThemedText type="title">Danh sách nhóm đội</ThemedText>
              <ThemedText type="caption" style={styles.mutedText}>
                {groups.length} nhóm
              </ThemedText>
            </View>

            <View style={styles.staffList}>
              {isGroupsLoading && groups.length === 0 ? (
                <MarketingTeamSkeleton />
              ) : groupsError && groups.length === 0 ? (
                <AdminInfoBanner tone="warning">{groupsError}</AdminInfoBanner>
              ) : groups.length === 0 ? (
                <AdminEmptyState
                  message={
                    groupSearchQuery.trim()
                      ? "Không tìm thấy nhóm đội phù hợp."
                      : "Chưa có nhóm đội Marketing nào."
                  }
                />
              ) : (
                groups.map((group) => {
                  const isActive = group.status !== "INACTIVE";
                  return (
                    <Pressable
                      key={group.id}
                      accessibilityRole="button"
                      onPress={() =>
                        router.push(`/marketing/groups/${group.id}` as Href)
                      }
                      style={({ pressed }) => [
                        styles.teamCard,
                        activeEffect(pressed, "pressedScale"),
                      ]}
                    >
                      <View style={styles.teamCardHeader}>
                        <View style={styles.teamIconBox}>
                          <AppIcon
                            icon={<Users2 />}
                            size={20}
                            color={Colors.light.textSecondary}
                          />
                        </View>
                        <View style={styles.staffIdentity}>
                          <ThemedText type="featureLabel">
                            {group.name}
                          </ThemedText>
                          <ThemedText type="caption" style={styles.mutedText}>
                            {group.memberCount} thành viên · Trưởng nhóm:{" "}
                            {group.leaderName}
                          </ThemedText>
                        </View>
                        <AdminChip
                          label={isActive ? "Hoạt động" : "Tạm ngưng"}
                          tone={isActive ? "success" : "neutral"}
                        />
                      </View>
                      {group.description ? (
                        <ThemedText
                          type="bodySmall"
                          numberOfLines={2}
                          style={styles.teamDescription}
                        >
                          {group.description}
                        </ThemedText>
                      ) : null}
                    </Pressable>
                  );
                })
              )}
            </View>
          </View>
        </>
      )}

      <CreateMarketingTeamSheet
        visible={createTeamSheetOpen}
        onClose={() => setCreateTeamSheetOpen(false)}
      />

      <MarketingFilterSheet
        visible={filterSheetOpen}
        title="Lọc đội ngũ"
        overlay={
          <DatePickerSheet
            presentation="inline"
            visible={picker !== null}
            value={picker === "start" ? draftStart : draftEnd}
            onClose={() => setPicker(null)}
            onConfirm={(date) => {
              if (picker === "start") setDraftStart(date);
              else setDraftEnd(date);
              setPicker(null);
            }}
          />
        }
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
            key: "group",
            title: "Nhóm Marketing",
            options: [
              { value: "all", label: "Tất cả nhóm" },
              ...groups.map((g) => ({ value: g.id, label: g.name })),
            ],
            selectedValues: [draftGroupFilter],
            onToggle: (val) => setDraftGroupFilter(String(val)),
            onSelectAll: () => setDraftGroupFilter("all"),
            onClear: () => setDraftGroupFilter("all"),
          },
        ]}
        onReset={() => {
          setDraftPeriod("this_month");
          setDraftGroupFilter("all");
        }}
        onApply={() => {
          const next = {
            period: draftPeriod,
            teamId: draftGroupFilter === "all" ? undefined : draftGroupFilter,
            startDate: draftStart,
            endDate: draftEnd,
          };
          try {
            recruitmentTrendParams(next);
          } catch (e) {
            setFilterError(
              e instanceof Error ? e.message : "Khoảng thời gian không hợp lệ.",
            );
            return;
          }
          setFilterError("");
          onFilterChange(next);
          setPeriod(draftPeriod);
          setGroupFilter(draftGroupFilter);
          onCloseFilterSheet();
        }}
        onClose={() => {
          setDraftPeriod(period);
          setDraftGroupFilter(groupFilter);
          onCloseFilterSheet();
        }}
      >
        {draftPeriod === "custom" && (
          <>
            <AdminPickerField
              placeholder="Chọn ngày bắt đầu"
              label="Từ ngày"
              valueLabel={draftStart}
              onPress={() => setPicker("start")}
            />
            <AdminPickerField
              placeholder="Chọn ngày kết thúc"
              label="Đến ngày"
              valueLabel={draftEnd}
              onPress={() => setPicker("end")}
            />
          </>
        )}
        {!!filterError && (
          <ThemedText accessibilityRole="alert">{filterError}</ThemedText>
        )}
      </MarketingFilterSheet>

      <BottomSheetWindow
        visible={sortSheetOpen}
        title="Xếp hạng theo tiêu chí"
        keyboardAware={false}
        onClose={() => setSortSheetOpen(false)}
      >
        <View style={styles.sheetList}>
          {STAFF_SORT_OPTIONS.map((opt) => (
            <Pressable
              key={opt.value}
              accessibilityRole="button"
              onPress={() => {
                setSortBy(opt.value);
                setSortSheetOpen(false);
              }}
              style={({ pressed }) => [
                styles.sheetRow,
                opt.value === sortBy && styles.sheetRowSelected,
                activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <ThemedText type="bodySmall">{opt.label}</ThemedText>
            </Pressable>
          ))}
        </View>
      </BottomSheetWindow>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  searchFieldWrap: {
    flex: 1,
  },
  filterRow: {
    flexDirection: "row",
    gap: 10,
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  section: {
    gap: 10,
  },
  podiumCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    padding: 16,
    gap: 12,
  },
  podiumRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 10,
  },
  podiumCol: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  podiumName: {
    color: Colors.light.text,
    fontSize: 12,
    fontWeight: "600",
  },
  podiumScore: {
    fontWeight: "800",
    color: Colors.light.text,
  },
  podiumBlock: {
    width: "100%",
    borderRadius: radii.md,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
  },
  podiumGold: {
    height: 60,
    backgroundColor: "#DFA32F",
  },
  podiumSilver: {
    height: 44,
    backgroundColor: "#94A3B8",
  },
  podiumBronze: {
    height: 34,
    backgroundColor: "#B87A4B",
  },
  podiumRankText: {
    color: Colors.light.surface,
    fontWeight: "800",
  },
  podiumCaption: {
    textAlign: "center",
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "400",
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sortButton: {
    minHeight: 36,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
  },
  staffList: {
    gap: 12,
  },
  staffCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    padding: 14,
    gap: 10,
  },
  teamCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    padding: 14,
    gap: 8,
  },
  teamCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  teamIconBox: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.backgroundElement,
    alignItems: "center",
    justifyContent: "center",
  },
  teamDescription: {
    color: Colors.light.textSecondary,
  },
  staffCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  staffIdentity: {
    flex: 1,
    gap: 2,
  },
  staffMetricsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  staffMetricCol: {
    flex: 1,
    gap: 2,
  },
  metricValue: {
    fontWeight: "700",
    color: Colors.light.text,
  },
  kpiRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  kpiPercent: {
    fontSize: 12,
    fontWeight: "700",
  },
  mutedText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "400",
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
});
