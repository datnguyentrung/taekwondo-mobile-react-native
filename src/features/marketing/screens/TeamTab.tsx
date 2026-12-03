import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import {
  ChevronRight,
  Crown,
  Tuning,
} from "reicon-react-native";
import { useRouter, type Href } from "expo-router";

import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import {
  Colors,
  activeEffect,
  hexToRgba,
  radii,
} from "@/theme";
import {
  STAFF_SORT_OPTIONS,
  TIME_PERIOD_OPTIONS,
  type StaffSortKey,
} from "../constants/marketing.constants";
import type { MarketingTimePeriod } from "../domain/marketing.types";
import { useMarketingStore } from "../store/marketing.store";
import { MarketingFilterSheet } from "../components/MarketingFilterSheet";
import {
  KpiMetricCard,
  MarketingProgressBar,
  MarketingSectionHeader,
} from "../components/MarketingPrimitives";

export function TeamTab({
  filterSheetOpen,
  onCloseFilterSheet,
}: {
  filterSheetOpen: boolean;
  onCloseFilterSheet: () => void;
}) {
  const router = useRouter();
  const staff = useMarketingStore((s) => s.staff);
  const groups = useMarketingStore((s) => s.groups);

  const [period, setPeriod] = useState<MarketingTimePeriod>("this_month");
  const [groupFilter, setGroupFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<StaffSortKey>("paid");
  const [sortSheetOpen, setSortSheetOpen] = useState(false);

  const periodLabel =
    TIME_PERIOD_OPTIONS.find((p) => p.value === period)?.label ?? "Tháng này";
  const groupLabel =
    groupFilter === "all"
      ? "Tất cả nhóm"
      : (groups.find((g) => g.id === groupFilter)?.name ?? "Tất cả nhóm");

  const filteredStaff = useMemo(() => {
    const base =
      groupFilter === "all"
        ? staff
        : staff.filter((s) => s.groupId === groupFilter);

    return [...base].sort((a, b) => {
      if (sortBy === "enrolled") return b.enrolledCount - a.enrolledCount;
      if (sortBy === "conversion") return b.conversionRate - a.conversionRate;
      if (sortBy === "kpi") return b.weeklyKpiPercent - a.weeklyKpiPercent;
      return b.paidCount - a.paidCount;
    });
  }, [groupFilter, sortBy, staff]);

  const podiumTop3 = useMemo(() => {
    const byPaid = [...staff].sort((a, b) => b.paidCount - a.paidCount);
    return {
      first: byPaid[0],
      second: byPaid[1],
      third: byPaid[2],
    };
  }, [staff]);

  const metKpiCount = staff.filter((s) => s.weeklyKpiPercent >= 80).length;
  const behindKpiCount = staff.length - metKpiCount;

  return (
    <View style={styles.container}>
      {/* 4 chỉ số tổng quan đội ngũ */}
      <View style={styles.kpiGrid}>
        <KpiMetricCard label="Nhân sự Marketing" value={`${staff.length}`} />
        <KpiMetricCard
          label="Nhóm Marketing"
          value={`${groups.length}`}
          onPress={() => router.push("/marketing/groups" as Href)}
        />
        <KpiMetricCard
          label="Đạt KPI nội dung tuần"
          value={`${metKpiCount}/${staff.length}`}
        />
        <KpiMetricCard label="Chậm tiến độ KPI tuần" value={`${behindKpiCount}`} />
      </View>

      {/* Xếp hạng tuyển sinh Podium */}
      {podiumTop3.first && podiumTop3.second && podiumTop3.third ? (
        <View style={styles.section}>
          <MarketingSectionHeader
            title="Xếp hạng tuyển sinh"
            actionLabel="Nhóm"
            onAction={() => router.push("/marketing/groups" as Href)}
          />
          <View style={styles.podiumCard}>
            <View style={styles.podiumRow}>
              {/* Rank 2 */}
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push(`/marketing/staff/${podiumTop3.second.id}` as Href)
                }
                style={styles.podiumCol}
              >
                <UserAvatar name={podiumTop3.second.name} mode="initials" size={38} />
                <ThemedText type="caption" numberOfLines={1} style={styles.podiumName}>
                  {podiumTop3.second.name}
                </ThemedText>
                <ThemedText type="title" style={styles.podiumScore}>
                  {podiumTop3.second.paidCount}
                </ThemedText>
                <View style={[styles.podiumBlock, styles.podiumSilver]}>
                  <ThemedText type="title" style={styles.podiumRankText}>
                    2
                  </ThemedText>
                </View>
              </Pressable>

              {/* Rank 1 */}
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push(`/marketing/staff/${podiumTop3.first.id}` as Href)
                }
                style={styles.podiumCol}
              >
                <AppIcon icon={<Crown />} size={18} color="#D97706" />
                <UserAvatar name={podiumTop3.first.name} mode="initials" size={42} />
                <ThemedText type="caption" numberOfLines={1} style={styles.podiumName}>
                  {podiumTop3.first.name}
                </ThemedText>
                <ThemedText type="heading" style={styles.podiumScore}>
                  {podiumTop3.first.paidCount}
                </ThemedText>
                <View style={[styles.podiumBlock, styles.podiumGold]}>
                  <ThemedText type="heading" style={styles.podiumRankText}>
                    1
                  </ThemedText>
                </View>
              </Pressable>

              {/* Rank 3 */}
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push(`/marketing/staff/${podiumTop3.third.id}` as Href)
                }
                style={styles.podiumCol}
              >
                <UserAvatar name={podiumTop3.third.name} mode="initials" size={38} />
                <ThemedText type="caption" numberOfLines={1} style={styles.podiumName}>
                  {podiumTop3.third.name}
                </ThemedText>
                <ThemedText type="title" style={styles.podiumScore}>
                  {podiumTop3.third.paidCount}
                </ThemedText>
                <View style={[styles.podiumBlock, styles.podiumBronze]}>
                  <ThemedText type="title" style={styles.podiumRankText}>
                    3
                  </ThemedText>
                </View>
              </Pressable>
            </View>
            <ThemedText type="caption" style={styles.podiumCaption}>
              Xếp theo số học viên mới đã đóng phí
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
            <AppIcon icon={<Tuning />} size={16} color={Colors.light.textSecondary} />
            <ThemedText type="caption" style={styles.mutedText}>
              {STAFF_SORT_OPTIONS.find((s) => s.value === sortBy)?.label}
            </ThemedText>
          </Pressable>
        </View>

        <View style={styles.staffList}>
          {filteredStaff.map((member) => {
            const kpiColor =
              member.weeklyKpiPercent >= 100
                ? Colors.light.success
                : Colors.light.warning;

            return (
              <Pressable
                key={member.id}
                accessibilityRole="button"
                onPress={() => router.push(`/marketing/staff/${member.id}` as Href)}
                style={({ pressed }) => [
                  styles.staffCard,
                  activeEffect(pressed, "pressedScale"),
                ]}
              >
                <View style={styles.staffCardHeader}>
                  <UserAvatar name={member.name} mode="initials" size={40} />
                  <View style={styles.staffIdentity}>
                    <ThemedText type="featureLabel">{member.name}</ThemedText>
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
                      {member.paidCount}
                    </ThemedText>
                  </View>
                  <View style={styles.staffMetricCol}>
                    <ThemedText type="caption" style={styles.mutedText}>
                      Ghi danh
                    </ThemedText>
                    <ThemedText type="title" style={styles.metricValue}>
                      {member.enrolledCount}
                    </ThemedText>
                  </View>
                  <View style={styles.staffMetricCol}>
                    <ThemedText type="caption" style={styles.mutedText}>
                      Chuyển đổi
                    </ThemedText>
                    <ThemedText type="title" style={styles.metricValue}>
                      {Math.round(member.conversionRate)}%
                    </ThemedText>
                  </View>
                </View>

                <ThemedText type="caption" style={styles.mutedText}>
                  {member.primaryContentCount} nội dung chính ·{" "}
                  {member.participatedContentCount} nội dung tham gia trong tháng
                </ThemedText>

                <View style={styles.kpiRow}>
                  <ThemedText type="caption" style={styles.mutedText}>
                    KPI nội dung tuần
                  </ThemedText>
                  <ThemedText
                    type="caption"
                    style={[styles.kpiPercent, { color: kpiColor }]}
                  >
                    {member.weeklyKpiPercent}%
                  </ThemedText>
                </View>
                <MarketingProgressBar
                  progress={member.weeklyKpiPercent / 100}
                  color={kpiColor}
                  height={6}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      <MarketingFilterSheet
        visible={filterSheetOpen}
        title="Lọc đội ngũ"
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
            onSelectAll: () => setPeriod("this_month"),
            onClear: () => setPeriod("this_month"),
          },
          {
            key: "group",
            title: "Nhóm Marketing",
            options: [
              { value: "all", label: "Tất cả nhóm" },
              ...groups.map((g) => ({ value: g.id, label: g.name })),
            ],
            selectedValues: [groupFilter],
            onToggle: (val) => setGroupFilter(String(val)),
            onSelectAll: () => setGroupFilter("all"),
            onClear: () => setGroupFilter("all"),
          },
        ]}
        onReset={() => {
          setPeriod("this_month");
          setGroupFilter("all");
        }}
        onApply={onCloseFilterSheet}
        onClose={onCloseFilterSheet}
      />

      <BottomSheetWindow
        visible={sortSheetOpen}
        title="Xếp hạng theo tiêu chí" keyboardAware={false}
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
