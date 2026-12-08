import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { StaffDetailScreen } from './StaffDetailScreen';
import { useStaffDetailAnalytics } from '../queries/staffAnalyticsQueries';
const mockSave = jest.fn();
jest.mock('../queries/staffAnalyticsQueries', () => ({ useStaffDetailAnalytics: jest.fn(), useSaveStaffTarget: () => ({ isPending: false, mutateAsync: mockSave }) }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('reicon-react-native', () => ({ People: () => null, VideoPlay: () => null, Target: () => null, Clock: () => null }));
jest.mock('@/features/authorization/hooks/useAccess', () => ({ useCan: () => true }));
jest.mock('@/routes/navigation/layouts/StackScreenLayout', () => ({ __esModule: true, default: ({ children }: { children: React.ReactNode }) => {
  const { View } = jest.requireActual('react-native'); return <View>{children}</View>;
} }));
jest.mock('@/shared/ui/UserAvatar', () => ({ UserAvatar: () => null }));
jest.mock('@/shared/ui/DatePickerSheet', () => ({ DatePickerSheet: () => null }));
jest.mock('@/shared/ui/BottomSheetWindow', () => ({ BottomSheetWindow: ({ visible, children, footer }: { visible: boolean; children: React.ReactNode; footer: React.ReactNode }) => {
  const { View } = jest.requireActual('react-native'); return visible ? <View>{children}{footer}</View> : null;
} }));
jest.mock('@/shared/ui/commerce/CommercePrimitives', () => ({ InfoRow: ({ label, value }: { label: string; value: string }) => {
  const { Text } = jest.requireActual('react-native'); return <Text>{label}: {value}</Text>;
} }));
jest.mock('@/shared/ui/NavigationMenu', () => {
  const { View, Text, Pressable } = jest.requireActual('react-native');
  return { NavigationMenu: View, NavigationMenuItem: ({ title, onPress }: { title: string; onPress: () => void }) => <Pressable onPress={onPress}><Text>{title}</Text></Pressable> };
});
jest.mock('@/shared/ui/admin/AdministrationPrimitives', () => {
  const { Text, Pressable } = jest.requireActual('react-native');
  return { AdminPickerField: () => null, AdminButton: ({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) =>
    <Pressable disabled={disabled} accessibilityLabel={label} accessibilityState={{ disabled }} onPress={onPress}><Text>{label}</Text></Pressable> };
});
jest.mock('../components/MarketingFilterSheet', () => ({ MarketingFilterSheet: () => null }));
jest.mock('../components/MarketingCharts', () => ({ StaffMonthlyBarChart: ({ data }: { data: { month: string; paidCount: number }[] }) => {
  const { Text } = jest.requireActual('react-native'); return <Text>{JSON.stringify(data)}</Text>;
} }));
jest.mock('../components/MarketingPrimitives', () => {
  const { Text } = jest.requireActual('react-native'); return {
    FilterPillButton: () => null, MarketingProgressBar: () => null,
    KpiMetricCard: ({ label, value }: { label: string; value: string }) => <Text>{label}: {value}</Text>,
  };
});
const query = (data: unknown) => ({ data, isSuccess: true, isPending: false, isError: false, isRefetching: false, refetch: jest.fn() });
beforeEach(() => {
  jest.clearAllMocks(); mockSave.mockResolvedValue({});
  jest.mocked(useStaffDetailAnalytics).mockReturnValue({ name: 'Nhân sự đúng ID', groupName: 'Nhóm A', roster: query([]), currentKpi: query([]),
    detail: query({ overview: { recruitment: { leadCount: 2, trialAttendedCount: 1, paidEnrollmentCount: 1, overdueCount: 0 }, recruitmentConversionPercentage: 50,
      referral: { newVisitors: 3, chatStarted: 2, leadCount: 2, paidEnrollmentCount: 1 } }, kpi: [], recruitmentRewardEligible: 1 }),
    performance: query({ contentPrimary: 3, contentParticipated: 2, primaryViews: null }),
    months: query([{ month: '12/2026', paidCount: 11 }]),
  } as never);
});
it('renders actual detail metrics and months and persists target input rather than just changing a store', async () => {
  const view = await render(<StaffDetailScreen staffId="requested" />);
  expect(useStaffDetailAnalytics).toHaveBeenCalledWith('requested', { period: 'this_month' });
  expect(view.getByText('Ghi danh: 2')).toBeTruthy();
  expect(view.getByText('Chuyển đổi: 50%')).toBeTruthy();
  expect(view.getByText('Tổng lượt xem nội dung chính: —')).toBeTruthy();
  expect(view.getByText('Khách truy cập mới: 3')).toBeTruthy();
  expect(view.getByText('[{"month":"12/2026","paidCount":11}]')).toBeTruthy();
  expect(view.getByText('Chưa được giao KPI tuyển sinh tháng.')).toBeTruthy();
  await fireEvent.press(view.getByText('Giao và điều chỉnh chỉ tiêu'));
  await fireEvent.changeText(view.getByLabelText('Chỉ tiêu học viên đóng phí'), '12');
  expect(view.getByLabelText('Lưu chỉ tiêu').props.accessibilityState.disabled).toBe(false);
  await fireEvent.press(view.getByLabelText('Lưu chỉ tiêu'));
  await waitFor(() => expect(mockSave).toHaveBeenCalledWith({ value: '12', existing: undefined }));
  await view.unmount();
});
