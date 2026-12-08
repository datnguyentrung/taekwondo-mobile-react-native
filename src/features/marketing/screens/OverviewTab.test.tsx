import { render } from '@testing-library/react-native';
import { OverviewTab } from './OverviewTab';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('reicon-react-native', () => new Proxy({}, { get: () => () => null }));
jest.mock('@/shared/ui/AppIcon', () => ({ AppIcon: () => null }));
jest.mock('@/shared/ui/UserAvatar', () => ({ UserAvatar: () => null }));
jest.mock('@/shared/ui/BottomSheetWindow', () => ({ BottomSheetWindow: () => null }));
jest.mock('@/shared/ui/DatePickerSheet', () => ({ DatePickerSheet: () => null }));
jest.mock('@/shared/ui/MultiSelectFilterContent', () => ({ FilterSheetActions: () => null, MultiSelectFilterContent: () => null }));
jest.mock('@/shared/ui/admin/AdministrationPrimitives', () => ({ AdminButton: () => null, AdminPickerField: () => null }));
jest.mock('../components/MarketingCharts', () => ({ EnrollmentTrendLineChart: () => null }));
jest.mock('../store/marketing.store', () => ({ useMarketingStore: (select: (state: unknown) => unknown) => select({ staff: [{ id: 'user', name: 'Nguyễn An' }], groups: [] }) }));
jest.mock('../components/MarketingPrimitives', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    KpiMetricCard: ({ label, value }: { label: string; value: string }) => <Text>{label}: {value}</Text>,
    MarketingSectionHeader: ({ title }: { title: string }) => <Text>{title}</Text>,
    MarketingProgressBar: () => null,
    formatCompactVi: (value: number | null) => value == null ? '—' : String(value),
  };
});

const query = (data: unknown) => ({ data, isSuccess: true, isPending: false, isError: false, refetch: jest.fn() });
it('renders backend counts and source totals rather than placeholder zeros or empty sources', async () => {
  const dashboard = {
    overview: query({ recruitment: { leadCount: 2, trialAttendedCount: 1, paidEnrollmentCount: 1 },
      previousPeriod: { leadCount: 1, trialAttendedCount: 0, paidEnrollmentCount: 1 },
      recruitmentConversionPercentage: 50, recruitmentTarget: 10, recruitmentTargetCompletionPercentage: 10,
      referral: { newVisitors: 3 }, previousReferral: { newVisitors: 1 },
      kpi: [{ target: { targetType: 'PAID_ENROLLMENT', periodType: 'MONTHLY', targetValue: 10 }, actualValue: 1 }],
    }),
    sources: query([{ key: 'FACEBOOK', label: 'Facebook', source: 'facebook', enrolled: 2 }]),
    weekly: query({ content: { contentCount: 4, viewCount: 110, likeCount: 2, commentCount: 1, shareCount: 0 }, kpi: [] }),
    alerts: query([{ type: 'UNASSIGNED_LEAD', count: 1, status: 'AVAILABLE' }, { type: 'BUSINESS_HOURS_CONTACT_SLA', count: null, status: 'BUSINESS_CALENDAR_UNAVAILABLE' }]),
    performance: query([{ subjectId: 'user', leadGenerated: 2, paidEnrollment: 1 }]),
  };
  const view = await render(<OverviewTab dashboard={dashboard as never} trends={query([]) as never}
    onTrendFiltersChange={jest.fn()} filterSheetOpen={false} onCloseFilterSheet={jest.fn()}
    onSwitchTab={jest.fn()} onNavigateEnrollmentWithFilter={jest.fn()} />);
  expect(view.getByText('Ghi danh mới: 2')).toBeTruthy();
  expect(view.getByText('Đã đến tập thử: 1')).toBeTruthy();
  expect(view.getByText('Chuyển đổi tuyển sinh: 50%')).toBeTruthy();
  expect(view.getByText('Khách mới trên TBot: 3')).toBeTruthy();
  expect(view.getByText('Facebook')).toBeTruthy();
  expect(view.queryByText('Chưa có dữ liệu nguồn ghi danh')).toBeNull();
  expect(view.getByText('110')).toBeTruthy();
  expect(view.getByText('Nguyễn An')).toBeTruthy();
  expect(view.getByText('Khách chưa phân công')).toBeTruthy();
  expect(view.queryByText('Quá SLA liên hệ giờ hành chính')).toBeNull();
  expect(view.getByText('4/—')).toBeTruthy();
  await view.unmount();
});
