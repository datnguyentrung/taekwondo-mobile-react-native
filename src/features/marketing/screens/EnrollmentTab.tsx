import { useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { People } from 'reicon-react-native';
import type { LeadAcquisitionSource } from '@/contract/java-enums';
import { AdminButton, AdminPickerField } from '@/shared/ui/admin/AdministrationPrimitives';
import { BottomSheetWindow } from '@/shared/ui/BottomSheetWindow';
import { DatePickerSheet } from '@/shared/ui/DatePickerSheet';
import { FilterSheetActions, MultiSelectFilterContent } from '@/shared/ui/MultiSelectFilterContent';
import { NavigationMenu, NavigationMenuItem } from '@/shared/ui/NavigationMenu';
import { ThemedText } from '@/shared/ui/ThemedText';
import { Colors, activeEffect, hexToRgba, radii } from '@/theme';
import { KpiMetricCard, MarketingProgressBar, MarketingSectionHeader } from '../components/MarketingPrimitives';
import { MarketingEnrollmentSkeleton } from '../components/MarketingSkeletons';
import { TIME_PERIOD_OPTIONS } from '../constants/marketing.constants';
import { enrollmentActions, enrollmentFunnel, enrollmentSourceOptions, type EnrollmentFilter } from '../domain/enrollmentAnalytics';
import { overviewCount, overviewPercent } from '../domain/marketingOverview';
import { recruitmentTrendParams } from '../domain/recruitmentTrends';
import type { MarketingTimePeriod } from '../domain/marketing.types';
import type { EnrollmentAnalyticsQueries } from '../queries/enrollmentAnalyticsQueries';

export function EnrollmentTab({ filterSheetOpen, onCloseFilterSheet, filter, onFilterChange, analytics, unsupportedTbotSource = false }: {
  filterSheetOpen: boolean; onCloseFilterSheet: () => void;
  filter: EnrollmentFilter; onFilterChange: (filter: EnrollmentFilter) => void;
  analytics: EnrollmentAnalyticsQueries; unsupportedTbotSource?: boolean;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(filter);
  const [picker, setPicker] = useState<'startDate' | 'endDate' | null>(null);
  const [error, setError] = useState('');
  const stats = analytics.funnel.data;
  const stages = enrollmentFunnel(stats);
  const sources = analytics.sources.data ?? [];
  const actions = enrollmentActions(analytics.actions.data);
  const sourceLabel = enrollmentSourceOptions.find(option => option.value === filter.acquisitionSource)?.label ?? 'Tất cả nguồn';
  const periodLabel = TIME_PERIOD_OPTIONS.find(option => option.value === filter.period)?.label;
  const conversion = stats && stats.leadCount > 0 ? stats.paidEnrollmentCount / stats.leadCount * 100 : null;
  const openLeads = () => router.push({ pathname: '/marketing/leads', params: filter.acquisitionSource ? { acquisitionSource: filter.acquisitionSource } : {} } as Href);

  const isInitialLoading = Object.values(analytics).every((query) => query.isPending);

  if (isInitialLoading) {
    return (
      <View style={styles.container}>
        <ThemedText type="bodySmall" style={styles.mutedText}>{periodLabel} · {sourceLabel}</ThemedText>
        <MarketingEnrollmentSkeleton />
      </View>
    );
  }

  return <View style={styles.container}>
    <ThemedText type="bodySmall" style={styles.mutedText}>{periodLabel} · {sourceLabel}</ThemedText>
    {unsupportedTbotSource && <ThemedText type="bodySmall">TBot là kênh tiếp nhận, không phải nguồn tiếp cận. Thống kê đang hiển thị tất cả nguồn tiếp cận.</ThemedText>}
    {Object.entries(analytics).map(([key, query]) => query.isError ?
      <View key={key}><ThemedText type="bodySmall" accessibilityRole="alert">Không tải được {key === 'funnel' ? 'phễu tuyển sinh' : key === 'sources' ? 'hiệu quả nguồn' : 'khách cần xử lý'}.</ThemedText>
        <AdminButton label="Thử lại" variant="secondary" onPress={() => { void query.refetch(); }} /></View> : null)}
    <View style={styles.kpiGrid}>
      <KpiMetricCard label="Ghi danh mới" value={overviewCount(stats?.leadCount)} />
      <KpiMetricCard label="Đăng ký đã đóng phí" value={overviewCount(stats?.paidEnrollmentCount)} />
      <KpiMetricCard label="Đã đến tập thử" value={overviewCount(stats?.trialAttendedCount)} />
      <KpiMetricCard label="Tỷ lệ chuyển đổi" value={overviewPercent(conversion)} />
    </View>
    <View style={styles.section}>
      <MarketingSectionHeader title="Phễu tuyển sinh" />
      <ThemedText type="caption" style={styles.funnelSubtitle}>Nhóm ghi danh trong kỳ · Tỷ lệ trên tổng ghi danh; các bước được thống kê độc lập.</ThemedText>
      <View style={styles.card}>
        {analytics.funnel.isSuccess && stats?.leadCount === 0 && <ThemedText type="bodySmall" style={styles.muted}>Chưa có ghi danh trong khoảng thời gian này.</ThemedText>}
        {stages.map(stage => <View key={stage.key} style={styles.funnelRow}>
          <View style={styles.funnelHeader}>
            <ThemedText type="bodySmall" style={styles.funnelLabel}>{stage.label}</ThemedText>
            <View style={styles.funnelRight}>
              <ThemedText type="featureLabel" style={styles.funnelCount}>{overviewCount(stage.count)}</ThemedText>
              <ThemedText type="caption" style={styles.mutedText}>{overviewPercent(stage.percentage)}</ThemedText>
            </View>
          </View>
          <MarketingProgressBar progress={(stage.percentage ?? 0) / 100} color={stage.key === 'paidEnrollmentCount' ? Colors.light.success : Colors.light.info} height={10} />
        </View>)}
      </View>
    </View>
    <View style={styles.section}>
      <MarketingSectionHeader title="Hiệu quả theo nguồn khách hàng" />
      <View style={styles.listCard}>
        <View style={[styles.tableRow, styles.tableHeader]}>
          <ThemedText type="caption" style={[styles.colSource, styles.mutedText]}>Nguồn</ThemedText>
          <ThemedText type="caption" style={[styles.colNum, styles.mutedText]}>Ghi danh</ThemedText>
          <ThemedText type="caption" style={[styles.colNum, styles.mutedText]}>Đóng phí</ThemedText>
          <ThemedText type="caption" style={[styles.colNum, styles.mutedText]}>Tỷ lệ</ThemedText>
        </View>
        {analytics.sources.isSuccess && !sources.length && <View style={styles.emptyState}><ThemedText type="bodySmall" style={styles.muted}>Chưa có dữ liệu nguồn ghi danh</ThemedText></View>}
        {sources.map((row, index) => <Pressable key={row.key} accessibilityRole="button" accessibilityLabel={'Lọc nguồn ' + row.label}
          onPress={() => onFilterChange({ ...filter, acquisitionSource: row.key as LeadAcquisitionSource })}
          style={({ pressed }) => [styles.tableRow, index < sources.length - 1 && styles.rowBorder, activeEffect(pressed, 'pressedHighlight')]}>
          <ThemedText type="bodySmall" style={styles.colSource}>{row.label}</ThemedText>
          <ThemedText type="bodySmall" style={styles.colNum}>{overviewCount(row.enrolled)}</ThemedText>
          <ThemedText type="featureLabel" style={styles.colNum}>{overviewCount(row.paid)}</ThemedText>
          <ThemedText type="bodySmall" style={styles.colNum}>{overviewPercent(row.conversionRate)}</ThemedText>
        </Pressable>)}
      </View>
    </View>
    <View style={styles.section}>
      <MarketingSectionHeader title="Khách hàng cần xử lý" />
      <View style={styles.listCard}>
        {actions.map((action, index) => <View key={action.key} style={[styles.stageRow, index < actions.length - 1 && styles.rowBorder]}>
          <ThemedText type="bodySmall" style={styles.stageLabel}>{action.label}</ThemedText>
          <ThemedText type="featureLabel">{overviewCount(action.count)}</ThemedText>
        </View>)}
      </View>
    </View>
    <NavigationMenu><NavigationMenuItem icon={<People />} title="Danh sách ghi danh" onPress={openLeads} /></NavigationMenu>
    <BottomSheetWindow visible={filterSheetOpen} title="Lọc tuyển sinh" accessibilityLabel="Lọc tuyển sinh" onClose={onCloseFilterSheet}
      overlay={<DatePickerSheet presentation="inline" visible={picker !== null} title={picker === 'startDate' ? 'Ngày bắt đầu' : 'Ngày kết thúc'}
        value={picker ? draft[picker] : undefined} onClose={() => setPicker(null)} onConfirm={date => { if (picker) setDraft({ ...draft, [picker]: date }); setPicker(null); }} />}
      footer={<FilterSheetActions canApply onReset={() => { setDraft({ period: 'this_month' }); setError(''); }} onApply={() => {
        try { recruitmentTrendParams(draft); } catch (e) { setError(e instanceof Error ? e.message : 'Khoảng thời gian không hợp lệ.'); return; }
        setError(''); onFilterChange(draft); onCloseFilterSheet();
      }} />}>
      <MultiSelectFilterContent groups={[
        { key: 'period', title: 'Khoảng thời gian', options: TIME_PERIOD_OPTIONS.map(o => ({ value: o.value, label: o.label })), selectedValues: [draft.period],
          onToggle: value => setDraft({ ...draft, period: value as MarketingTimePeriod }), onSelectAll: () => setDraft({ ...draft, period: 'this_month' }), onClear: () => setDraft({ ...draft, period: 'this_month' }) },
        { key: 'source', title: 'Nguồn tiếp cận', options: enrollmentSourceOptions, selectedValues: [draft.acquisitionSource ?? 'all'],
          onToggle: value => setDraft({ ...draft, acquisitionSource: value === 'all' ? undefined : value as LeadAcquisitionSource }), onSelectAll: () => setDraft({ ...draft, acquisitionSource: undefined }), onClear: () => setDraft({ ...draft, acquisitionSource: undefined }) },
      ]} />
      {draft.period === 'custom' && <>
        <AdminPickerField label="Từ ngày" valueLabel={draft.startDate} placeholder="Chọn ngày bắt đầu" onPress={() => setPicker('startDate')} />
        <AdminPickerField label="Đến ngày (bao gồm)" valueLabel={draft.endDate} placeholder="Chọn ngày kết thúc" onPress={() => setPicker('endDate')} />
      </>}
      {!!error && <ThemedText type="bodySmall" accessibilityRole="alert">{error}</ThemedText>}
    </BottomSheetWindow>
  </View>;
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
