import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { People, VideoPlay, Target, Clock } from 'reicon-react-native';
import { useRouter, type Href } from 'expo-router';
import { MarketingTargetTypeContract, MarketingTargetPeriodContract } from '@/contract/java-enums';
import { useCan } from '@/features/authorization/hooks/useAccess';
import { Permission } from '@/features/authorization/domain/permissions';
import StackScreenLayout from '@/routes/navigation/layouts/StackScreenLayout';
import { BottomSheetWindow } from '@/shared/ui/BottomSheetWindow';
import { DatePickerSheet } from '@/shared/ui/DatePickerSheet';
import { InfoRow } from '@/shared/ui/commerce/CommercePrimitives';
import { NavigationMenu, NavigationMenuItem } from '@/shared/ui/NavigationMenu';
import { AdminButton, AdminPickerField } from '@/shared/ui/admin/AdministrationPrimitives';
import { ThemedText } from '@/shared/ui/ThemedText';
import { UserAvatar } from '@/shared/ui/UserAvatar';
import { Colors, hexToRgba, radii, typography } from '@/theme';
import { StaffMonthlyBarChart } from '../components/MarketingCharts';
import { MarketingDetailSkeleton } from '../components/MarketingSkeletons';
import { MarketingFilterSheet } from '../components/MarketingFilterSheet';
import { FilterPillButton, KpiMetricCard, MarketingProgressBar } from '../components/MarketingPrimitives';
import { TIME_PERIOD_OPTIONS } from '../constants/marketing.constants';
import { overviewCount, overviewPercent } from '../domain/marketingOverview';
import { recruitmentTrendParams } from '../domain/recruitmentTrends';
import { monthlyTargetInput, type StaffFilter } from '../domain/staffAnalytics';
import type { MarketingTimePeriod } from '../domain/marketing.types';
import { useStaffDetailAnalytics, useSaveStaffTarget } from '../queries/staffAnalyticsQueries';

export function StaffDetailScreen({ staffId }: { staffId: string }) {
  const router = useRouter();
  const [filter, setFilter] = useState<StaffFilter>({ period: 'this_month' });
  const [draft, setDraft] = useState(filter);
  const [filterOpen, setFilterOpen] = useState(false);
  const [datePicker, setDatePicker] = useState<'startDate' | 'endDate' | null>(null);
  const [targetSheetOpen, setTargetSheetOpen] = useState(false);
  const [kpiOpen, setKpiOpen] = useState(false);
  const [targetInput, setTargetInput] = useState('');
  const [error, setError] = useState('');
  const q = useStaffDetailAnalytics(staffId, filter);
  const save = useSaveStaffTarget(staffId);
  const canCreate = useCan(Permission.MARKETING_TARGET_CREATE);
  const canUpdate = useCan(Permission.MARKETING_TARGET_UPDATE);
  const data = q.detail.data;
  const overview = data?.overview;
  const target = q.currentKpi.data?.find(item => item.target.targetType === 'PAID_ENROLLMENT' && item.target.periodType === 'MONTHLY');
  const weekly = q.currentKpi.data?.find(item => item.target.targetType === 'CONTENT_PUBLISHED' && item.target.periodType === 'WEEKLY');
  const weeklyPercent = weekly?.completionPercentage;
  const targetValue = target?.target.targetValue;
  const periodStart = monthlyTargetInput(staffId, '1').periodStart;
  const locked = target?.target.scope === 'USER' && target.target.periodStart <= periodStart;
  const mayEdit = !!data && q.currentKpi.isSuccess && (target?.target.scope === 'USER' ? canUpdate && !locked : canCreate);
  const refresh = async () => { await Promise.all([q.detail.refetch(), q.currentKpi.refetch(), q.performance.refetch(), q.months.refetch(), q.roster.refetch()]); };
  const busy = q.detail.isRefetching || q.currentKpi.isRefetching || q.performance.isRefetching || q.months.isRefetching;
  const selectedPeriod = TIME_PERIOD_OPTIONS.find(option => option.value === filter.period)?.label;
  return <StackScreenLayout title="Hiệu suất nhân sự" contentContainerStyle={styles.scrollContent} onRefresh={refresh} refreshing={busy}>
    <View style={styles.profileRow}>
      <UserAvatar name={q.name} mode="initials" size={56} />
      <View style={styles.profileCopy}><ThemedText type="heading" style={styles.name}>{q.name}</ThemedText><ThemedText type="bodySmall" style={styles.muted}>{q.groupName}</ThemedText>
        <ThemedText type="caption" style={styles.muted}>KPI nội dung tuần hiện tại: {overviewPercent(weeklyPercent)}</ThemedText>
      </View>
    </View>
    {(['detail', 'currentKpi', 'performance', 'months', 'roster'] as const).every(key => q[key].isPending) ? (
      <MarketingDetailSkeleton />
    ) : null}
    {(['detail', 'currentKpi', 'performance', 'months', 'roster'] as const).map(key => q[key].isError ? <View key={key}>
      <ThemedText type="bodySmall" accessibilityRole="alert">Không tải được {key === 'months' ? 'biểu đồ tháng' : key === 'roster' ? 'hồ sơ nhân sự' : 'hiệu suất nhân sự'}. Vui lòng thử lại.</ThemedText>
      <AdminButton label="Thử lại" onPress={() => { void q[key].refetch(); }} />
    </View> : null)}
    <FilterPillButton label={selectedPeriod ?? 'Khoảng thời gian'} onPress={() => { setDraft(filter); setError(''); setFilterOpen(true); }} />
    <View style={styles.card}>
      <ThemedText type="bodySmall" style={styles.muted}>Mục tiêu tuyển sinh tháng hiện tại</ThemedText>
      <View style={styles.ratioRow}><ThemedText type="heading" style={styles.bigRatio}>{overviewCount(target?.actualValue)}/{overviewCount(targetValue)}</ThemedText><ThemedText type="title">{overviewPercent(target?.completionPercentage)}</ThemedText></View>
      <MarketingProgressBar progress={(target?.completionPercentage ?? 0) / 100} color={Colors.light.header} height={8} />
      {!target && q.currentKpi.isSuccess && <ThemedText type="bodySmall">Chưa được giao KPI tuyển sinh tháng.</ThemedText>}
      {locked && <ThemedText type="caption" style={styles.muted}>KPI đã bắt đầu được giữ nguyên theo quy định.</ThemedText>}
    </View>
    <View style={styles.kpiGrid}>
      <KpiMetricCard label="Đã đóng phí trong kỳ" value={overviewCount(overview?.recruitment.paidEnrollmentCount)} />
      <KpiMetricCard label="Ghi danh" value={overviewCount(overview?.recruitment.leadCount)} />
      <KpiMetricCard label="Đã tập thử" value={overviewCount(overview?.recruitment.trialAttendedCount)} />
      <KpiMetricCard label="Chuyển đổi" value={overviewPercent(overview?.recruitmentConversionPercentage)} />
      <KpiMetricCard label="Khách quá hạn" value={overviewCount(overview?.recruitment.overdueCount)} />
    </View>
    <View style={styles.section}><ThemedText type="title">Xu hướng tuyển sinh theo tháng</ThemedText>
      <ThemedText type="caption" style={styles.muted}>Năm {new Date().getFullYear()} · Đã đóng phí theo tháng ghi danh</ThemedText>
      {q.months.data !== undefined && <StaffMonthlyBarChart data={q.months.data} />}
    </View>
    <View style={styles.section}><ThemedText type="title">Hiệu suất nội dung trong kỳ</ThemedText>
      <InfoRow label="Chịu trách nhiệm chính" value={overviewCount(q.performance.data?.contentPrimary)} />
      <InfoRow label="Tham gia cùng đồng đội" value={overviewCount(q.performance.data?.contentParticipated)} />
      <InfoRow label="Tổng lượt xem nội dung chính" value={overviewCount(q.performance.data?.primaryViews)} />
      <InfoRow label="Video hiệu quả cao" value="—" />
      <InfoRow label="KPI nội dung tuần hiện tại" value={overviewPercent(weeklyPercent)} />
    </View>
    <View style={styles.section}><ThemedText type="title">Hiệu quả link giới thiệu TBot</ThemedText>
      <InfoRow label="Khách truy cập mới" value={overviewCount(overview?.referral.newVisitors)} />
      <InfoRow label="Khách bắt đầu chat" value={overviewCount(overview?.referral.chatStarted)} />
      <InfoRow label="Ghi danh qua link" value={overviewCount(overview?.referral.leadCount)} />
      <InfoRow label="Đã đóng phí qua link" value={overviewCount(overview?.referral.paidEnrollmentCount)} />
    </View>
    <View style={styles.section}><ThemedText type="title">Thành tích đủ điều kiện thưởng</ThemedText><ThemedText type="heading">{overviewCount(data?.recruitmentRewardEligible)}</ThemedText>
      <ThemedText type="caption" style={styles.muted}>Học viên đã đóng phí được backend ghi nhận. Tiền thưởng do quản trị viên xác nhận.</ThemedText>
    </View>
    <NavigationMenu>
      <NavigationMenuItem icon={<People />} title="Danh sách ghi danh" onPress={() => router.push('/marketing/leads' as Href)} />
      <NavigationMenuItem icon={<VideoPlay />} title="Danh sách nội dung Marketing" onPress={() => router.push('/marketing/content/published' as Href)} />
      <NavigationMenuItem icon={<Clock />} title="KPI đang áp dụng" onPress={() => setKpiOpen(true)} />
      {mayEdit && <NavigationMenuItem icon={<Target />} title="Giao và điều chỉnh chỉ tiêu" onPress={() => { setTargetInput(targetValue == null ? '' : String(targetValue)); setError(''); setTargetSheetOpen(true); }} />}
    </NavigationMenu>
    <BottomSheetWindow visible={kpiOpen} title="KPI đang áp dụng" onClose={() => setKpiOpen(false)} refreshing={q.currentKpi.isRefetching} onRefresh={() => { void q.currentKpi.refetch(); }}>
      {q.currentKpi.isSuccess && !q.currentKpi.data.length && <ThemedText type="bodySmall">Chưa có KPI đang áp dụng.</ThemedText>}
      {q.currentKpi.data?.map(item => <View key={item.target.marketingTargetId} style={styles.card}>
        <ThemedText type="bodySmall">{MarketingTargetTypeContract.options.find(option => option.code === item.target.targetType)?.label ?? 'Chỉ tiêu'} · {MarketingTargetPeriodContract.options.find(option => option.code === item.target.periodType)?.label ?? 'Kỳ KPI'}</ThemedText>
        <ThemedText type="caption">{item.target.periodStart} – {item.target.periodEnd} (không gồm ngày kết thúc)</ThemedText>
        <ThemedText>{overviewCount(item.actualValue)}/{overviewCount(item.target.targetValue)} · {overviewPercent(item.completionPercentage)}</ThemedText>
      </View>)}
    </BottomSheetWindow>
    <BottomSheetWindow visible={targetSheetOpen} title="Giao chỉ tiêu tuyển sinh tháng" onClose={() => { if (!save.isPending) setTargetSheetOpen(false); }}
      footer={<AdminButton requiresNetwork label={save.isPending ? 'Đang lưu…' : 'Lưu chỉ tiêu'} disabled={save.isPending || !mayEdit || !/^\d+$/.test(targetInput) || Number(targetInput) < 1} onPress={() => {
        setError(''); void save.mutateAsync({ value: targetInput, existing: target?.target }).then(() => setTargetSheetOpen(false)).catch(e => setError(e instanceof Error ? e.message : 'Không lưu được chỉ tiêu.'));
      }} />}>
      <View style={styles.sheetForm}><ThemedText type="bodySmall">Chỉ tiêu tháng hiện tại của {q.name}</ThemedText><TextInput accessibilityLabel="Chỉ tiêu học viên đóng phí" value={targetInput} onChangeText={setTargetInput} keyboardType="number-pad" style={styles.inputBox} />
        {!!error && <ThemedText accessibilityRole="alert">{error}</ThemedText>}
      </View>
    </BottomSheetWindow>
    <MarketingFilterSheet visible={filterOpen} title="Lọc hiệu suất nhân sự" onClose={() => setFilterOpen(false)} onReset={() => setDraft({ period: 'this_month' })} onApply={() => {
      try { recruitmentTrendParams(draft); } catch (e) { setError(e instanceof Error ? e.message : 'Khoảng thời gian không hợp lệ.'); return; }
      setFilter(draft); setFilterOpen(false);
    }} groups={[{ key: 'period', title: 'Khoảng thời gian', options: TIME_PERIOD_OPTIONS.map(option => ({ value: option.value, label: option.label })), selectedValues: [draft.period], onToggle: value => setDraft({ ...draft, period: value as MarketingTimePeriod }), onSelectAll: () => setDraft({ period: 'this_month' }), onClear: () => setDraft({ period: 'this_month' }) }]}
      overlay={<DatePickerSheet presentation="inline" visible={datePicker !== null} value={datePicker ? draft[datePicker] : undefined} onClose={() => setDatePicker(null)} onConfirm={date => { if (datePicker) setDraft({ ...draft, [datePicker]: date }); setDatePicker(null); }} />}>
      {draft.period === 'custom' && <><AdminPickerField placeholder="Chọn ngày bắt đầu" label="Từ ngày" valueLabel={draft.startDate} onPress={() => setDatePicker('startDate')} /><AdminPickerField placeholder="Chọn ngày kết thúc" label="Đến ngày" valueLabel={draft.endDate} onPress={() => setDatePicker('endDate')} /></>}
      {!!error && <ThemedText accessibilityRole="alert">{error}</ThemedText>}
    </MarketingFilterSheet>
  </StackScreenLayout>;
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 16,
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
  kpiStatus: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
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
  bold: {
    fontWeight: "700",
    color: Colors.light.text,
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  section: {
    gap: 10,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  tbotBlock: {
    gap: 10,
  },
  tbotItem: {
    gap: 2,
  },
  actionLinks: {
    gap: 2,
  },
  actionLinkRow: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  actionLinkLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sheetForm: {
    gap: 12,
    paddingBottom: 16,
  },
  inputBox: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: Colors.light.divider,
    backgroundColor: Colors.light.surface,
    ...typography.bodySmall,
    color: Colors.light.text,
  },
});
