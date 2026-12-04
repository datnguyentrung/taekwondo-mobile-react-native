import { useRouter, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight, XCircle } from "reicon-react-native";

import { AdminSearchField } from "@/shared/ui/admin/AdministrationPrimitives";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { Colors, activeEffect, hexToRgba, radii } from "@/theme";
import { MarketingFilterSheet } from "../components/MarketingFilterSheet";
import {
  KpiMetricCard,
  MarketingProgressBar,
  MarketingSectionHeader,
} from "../components/MarketingPrimitives";
import {
  LEAD_SOURCE_LABELS,
  LEAD_STATUS_META,
  TIME_PERIOD_OPTIONS,
} from "../constants/marketing.constants";
import type {
  FunnelStage,
  LeadSource,
  LeadStatus,
  MarketingTimePeriod,
  SourcePerformanceItem,
} from "../domain/marketing.types";
import { useMarketingStore } from "../store/marketing.store";

const ENROLLMENT_FUNNEL: FunnelStage[] = [];
const SOURCE_PERFORMANCE: SourcePerformanceItem[] = [];

const ACTIONABLE_STAGES: {
  status: LeadStatus;
  label: string;
  fallbackCount: number;
}[] = [
  { status: "uncontacted", label: "Chưa liên hệ", fallbackCount: 0 },
  {
    status: "need_trial_schedule",
    label: "Chưa hẹn được lịch tập thử",
    fallbackCount: 0,
  },
  { status: "no_show", label: "Không đến theo lịch hẹn", fallbackCount: 0 },
  {
    status: "trial_done_unregistered",
    label: "Tập thử xong, chưa đăng ký",
    fallbackCount: 0,
  },
  {
    status: "registered_unpaid",
    label: "Đã đăng ký, chưa đóng phí",
    fallbackCount: 0,
  },
];

export function EnrollmentTab({
  filterSheetOpen,
  onCloseFilterSheet,
  initialStatusFilter,
  initialSourceFilter,
  onClearExternalFilters,
}: {
  filterSheetOpen: boolean;
  onCloseFilterSheet: () => void;
  initialStatusFilter?: LeadStatus;
  initialSourceFilter?: LeadSource;
  onClearExternalFilters: () => void;
}) {
  const router = useRouter();
  const leads = useMarketingStore((s) => s.leads);

  const [period, setPeriod] = useState<MarketingTimePeriod>("this_month");
  const [sourceFilter, setSourceFilter] = useState<LeadSource | "all">(
    initialSourceFilter ?? "all",
  );
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "all">(
    initialStatusFilter ?? "all",
  );
  const [searchQuery, setSearchQuery] = useState("");

  const periodLabel =
    TIME_PERIOD_OPTIONS.find((p) => p.value === period)?.label ?? "Tháng này";

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (sourceFilter !== "all" && lead.source !== sourceFilter) return false;
      if (statusFilter !== "all" && lead.status !== statusFilter) return false;
      if (
        q &&
        !lead.studentName.toLowerCase().includes(q) &&
        !lead.parentPhoneMasked.toLowerCase().includes(q) &&
        !lead.assigneeName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [leads, searchQuery, sourceFilter, statusFilter]);

  return (
    <View style={styles.container}>
      {/* 4 chỉ số tóm tắt */}
      <View style={styles.kpiGrid}>
        <KpiMetricCard label="Ghi danh mới" value={String(leads.length)} />
        <KpiMetricCard
          label="Đăng ký đã đóng phí"
          value={String(leads.filter((l) => l.status === "paid").length)}
        />
        <KpiMetricCard
          label="Đã đến tập thử"
          value={String(
            leads.filter(
              (l) =>
                l.status === "trial_in_progress" ||
                l.status === "trial_done_unregistered",
            ).length,
          )}
        />
        <KpiMetricCard
          label="Tỷ lệ chuyển đổi"
          value={
            leads.length > 0
              ? `${Math.round((leads.filter((l) => l.status === "paid").length / leads.length) * 100)}%`
              : "0%"
          }
        />
      </View>

      {/* Phễu tuyển sinh */}
      <View style={styles.section}>
        <MarketingSectionHeader title="Phễu tuyển sinh" />
        <ThemedText type="caption" style={styles.funnelSubtitle}>
          Nhóm học viên ghi danh trong kỳ – minh họa luồng tập thử tuần tự
        </ThemedText>
        <View style={styles.card}>
          {ENROLLMENT_FUNNEL.length === 0 ? (
            <ThemedText type="bodySmall" style={styles.muted}>
              Chưa có dữ liệu phễu tuyển sinh
            </ThemedText>
          ) : null}
          {ENROLLMENT_FUNNEL.map((stage) => {
            const barColor =
              stage.tone === "success"
                ? Colors.light.success
                : stage.tone === "blue"
                  ? Colors.light.accent
                  : "#64748B";
            return (
              <View key={stage.key} style={styles.funnelRow}>
                <View style={styles.funnelHeader}>
                  <ThemedText type="bodySmall" style={styles.funnelLabel}>
                    {stage.label}
                  </ThemedText>
                  <View style={styles.funnelRight}>
                    <ThemedText type="featureLabel" style={styles.funnelCount}>
                      {stage.count}
                    </ThemedText>
                    <ThemedText type="caption" style={styles.mutedText}>
                      {stage.percentage.toFixed(1)}%
                    </ThemedText>
                  </View>
                </View>
                <MarketingProgressBar
                  progress={stage.percentage / 100}
                  color={barColor}
                  height={10}
                />
              </View>
            );
          })}
        </View>
      </View>

      {/* Hiệu quả theo nguồn khách hàng */}
      <View style={styles.section}>
        <MarketingSectionHeader title="Hiệu quả theo nguồn khách hàng" />
        <View style={styles.listCard}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <ThemedText
              type="caption"
              style={[styles.colSource, styles.mutedText]}
            >
              Nguồn
            </ThemedText>
            <ThemedText
              type="caption"
              style={[styles.colNum, styles.mutedText]}
            >
              Ghi danh
            </ThemedText>
            <ThemedText
              type="caption"
              style={[styles.colNum, styles.mutedText]}
            >
              Đóng phí
            </ThemedText>
            <ThemedText
              type="caption"
              style={[styles.colNum, styles.mutedText]}
            >
              Tỷ lệ
            </ThemedText>
          </View>
          {SOURCE_PERFORMANCE.length === 0 ? (
            <View style={{ paddingVertical: 16, alignItems: "center" }}>
              <ThemedText type="bodySmall" style={styles.muted}>
                Chưa có dữ liệu nguồn ghi danh
              </ThemedText>
            </View>
          ) : null}
          {SOURCE_PERFORMANCE.map((row, idx) => (
            <Pressable
              key={row.source}
              accessibilityRole="button"
              onPress={() => setSourceFilter(row.source)}
              style={({ pressed }) => [
                styles.tableRow,
                idx < SOURCE_PERFORMANCE.length - 1 ? styles.rowBorder : null,
                activeEffect(pressed, "pressedHighlight"),
              ]}
            >
              <ThemedText type="bodySmall" style={styles.colSource}>
                {row.source === "other" ? "Khác" : row.label}
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.colNum}>
                {row.enrolled}
              </ThemedText>
              <ThemedText
                type="featureLabel"
                style={[styles.colNum, { fontWeight: "700" }]}
              >
                {row.paid}
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.colNum}>
                {row.conversionRate}%
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Khách hàng cần xử lý */}
      <View style={styles.section}>
        <MarketingSectionHeader title="Khách hàng cần xử lý" />
        <View style={styles.listCard}>
          {ACTIONABLE_STAGES.map((stage, idx) => {
            const active = statusFilter === stage.status;
            return (
              <Pressable
                key={stage.status}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() =>
                  setStatusFilter((prev) =>
                    prev === stage.status ? "all" : stage.status,
                  )
                }
                style={({ pressed }) => [
                  styles.stageRow,
                  idx < ACTIONABLE_STAGES.length - 1 ? styles.rowBorder : null,
                  active && styles.stageRowActive,
                  activeEffect(pressed, "pressedHighlight"),
                ]}
              >
                <ThemedText
                  type="bodySmall"
                  style={active ? styles.stageLabelActive : styles.stageLabel}
                >
                  {stage.label}
                </ThemedText>
                <View style={styles.stageRight}>
                  <ThemedText type="featureLabel">
                    {stage.fallbackCount}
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

      {/* Danh sách ghi danh */}
      <View style={styles.section}>
        <MarketingSectionHeader title="Danh sách ghi danh" />
        <AdminSearchField
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Tìm tên học viên, số điện thoại..."
        />

        {statusFilter !== "all" || sourceFilter !== "all" ? (
          <View style={styles.activeFilterRow}>
            {statusFilter !== "all" ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setStatusFilter("all");
                  onClearExternalFilters();
                }}
                style={styles.activeChip}
              >
                <ThemedText type="caption" style={styles.activeChipText}>
                  {LEAD_STATUS_META[statusFilter].label}
                </ThemedText>
                <AppIcon
                  icon={<XCircle />}
                  size={14}
                  color={Colors.light.primary}
                />
              </Pressable>
            ) : null}
            {sourceFilter !== "all" ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setSourceFilter("all");
                  onClearExternalFilters();
                }}
                style={styles.activeChip}
              >
                <ThemedText type="caption" style={styles.activeChipText}>
                  {LEAD_SOURCE_LABELS[sourceFilter]}
                </ThemedText>
                <AppIcon
                  icon={<XCircle />}
                  size={14}
                  color={Colors.light.primary}
                />
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.listCard}>
          {filteredLeads.length === 0 ? (
            <View style={styles.emptyState}>
              <ThemedText type="bodySmall" style={styles.mutedText}>
                Không có học viên nào khớp bộ lọc hiện tại.
              </ThemedText>
            </View>
          ) : filteredLeads.length === 0 ? (
            <View style={{ paddingVertical: 20, alignItems: "center" }}>
              <ThemedText type="bodySmall" style={styles.muted}>
                Chưa có khách hàng nào cần xử lý
              </ThemedText>
            </View>
          ) : (
            filteredLeads.map((lead, idx) => {
              const statusMeta = LEAD_STATUS_META[lead.status];
              const statusColor =
                statusMeta?.tone === "success"
                  ? Colors.light.success
                  : statusMeta?.tone === "error"
                    ? Colors.light.error
                    : statusMeta?.tone === "warning"
                      ? Colors.light.warning
                      : Colors.light.textSecondary;

              return (
                <Pressable
                  key={lead.id}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push(`/marketing/leads/${lead.id}` as Href)
                  }
                  style={({ pressed }) => [
                    styles.leadRow,
                    idx < filteredLeads.length - 1 ? styles.rowBorder : null,
                    activeEffect(pressed, "pressedHighlight"),
                  ]}
                >
                  <UserAvatar
                    name={lead.studentName}
                    mode="initials"
                    size={40}
                  />
                  <View style={styles.leadCopy}>
                    <ThemedText type="featureLabel">
                      {lead.studentName}
                    </ThemedText>
                    <ThemedText type="caption" style={styles.mutedText}>
                      {LEAD_SOURCE_LABELS[lead.source]} · {lead.assigneeName}
                    </ThemedText>
                    <ThemedText
                      type="caption"
                      style={[styles.leadStatus, { color: statusColor }]}
                    >
                      {lead.status === "trial_in_progress"
                        ? `Đã tập thử ${lead.trialProgress}`
                        : (statusMeta?.label ?? lead.status)}
                    </ThemedText>
                  </View>
                  <View style={styles.leadRight}>
                    <ThemedText type="caption" style={styles.mutedText}>
                      {lead.updatedLabel}
                    </ThemedText>
                    <AppIcon
                      icon={<ChevronRight />}
                      size={16}
                      color={Colors.light.textSecondary}
                    />
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      </View>

      <MarketingFilterSheet
        visible={filterSheetOpen}
        title="Lọc tuyển sinh"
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
            key: "source",
            title: "Nguồn khách hàng",
            options: (
              Object.keys(LEAD_SOURCE_LABELS) as (LeadSource | "all")[]
            ).map((key) => ({ value: key, label: LEAD_SOURCE_LABELS[key] })),
            selectedValues: [sourceFilter],
            onToggle: (val) => setSourceFilter(val as LeadSource | "all"),
            onSelectAll: () => setSourceFilter("all"),
            onClear: () => setSourceFilter("all"),
          },
        ]}
        onReset={() => {
          setPeriod("this_month");
          setSourceFilter("all");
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
  funnelSubtitle: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "400",
    marginTop: -6,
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
  listCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: hexToRgba(Colors.light.divider, 0.65),
    overflow: "hidden",
  },
  rowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
  funnelRow: {
    gap: 6,
  },
  funnelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  funnelLabel: {
    fontSize: 14,
    color: Colors.light.text,
  },
  funnelRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  funnelCount: {
    fontSize: 14,
    fontWeight: "700",
  },
  mutedText: {
    color: Colors.light.textSecondary,
    fontSize: 12,
    fontWeight: "400",
  },
  tableRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  tableHeader: {
    backgroundColor: Colors.light.background,
    minHeight: 38,
  },
  colSource: {
    flex: 1.5,
    fontSize: 13,
  },
  colNum: {
    flex: 1,
    textAlign: "right",
    fontSize: 13,
  },
  stageRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },
  stageRowActive: {
    backgroundColor: hexToRgba(Colors.light.primary, 0.06),
  },
  stageLabel: {
    fontSize: 14,
    color: Colors.light.text,
  },
  stageLabelActive: {
    fontSize: 14,
    color: Colors.light.primary,
    fontWeight: "600",
  },
  stageRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  activeFilterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  activeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: hexToRgba(Colors.light.primary, 0.1),
  },
  activeChipText: {
    color: Colors.light.primary,
    fontSize: 12,
    fontWeight: "600",
  },
  leadRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  leadCopy: {
    flex: 1,
    gap: 2,
  },
  leadStatus: {
    fontSize: 12,
    fontWeight: "600",
  },
  leadRight: {
    alignItems: "flex-end",
    gap: 4,
  },
  emptyState: {
    padding: 20,
    alignItems: "center",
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
