import { fireEvent, render } from '@testing-library/react-native';
import { EnrollmentTab } from './EnrollmentTab';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('reicon-react-native', () => ({ People: () => null }));
jest.mock('@/shared/ui/BottomSheetWindow', () => ({ BottomSheetWindow: () => null }));
jest.mock('@/shared/ui/DatePickerSheet', () => ({ DatePickerSheet: () => null }));
jest.mock('@/shared/ui/MultiSelectFilterContent', () => ({ FilterSheetActions: () => null, MultiSelectFilterContent: () => null }));
jest.mock('@/shared/ui/admin/AdministrationPrimitives', () => ({ AdminButton: () => null, AdminPickerField: () => null }));
jest.mock('@/shared/ui/NavigationMenu', () => {
  const { View, Text, Pressable } = jest.requireActual('react-native');
  return { NavigationMenu: View, NavigationMenuItem: ({ title, onPress }: { title: string; onPress: () => void }) => <Pressable onPress={onPress}><Text>{title}</Text></Pressable> };
});
jest.mock('../components/MarketingPrimitives', () => {
  const { Text } = jest.requireActual('react-native');
  return { KpiMetricCard: ({ label, value }: { label: string; value: string }) => <Text>{label}: {value}</Text>,
    MarketingSectionHeader: ({ title }: { title: string }) => <Text>{title}</Text>, MarketingProgressBar: () => null };
});
const query = (data: unknown) => ({ data, isSuccess: true, isPending: false, isError: false, refetch: jest.fn() });
const stats = { leadCount: 2, contactedCount: 1, trialBookedCount: 0, trialAttendedCount: 0, twoTrialsCount: 0,
  registeredCount: 1, paidEnrollmentCount: 1, unassignedCount: 1, overdueCount: 0 };

it('renders the real funnel and source rows and applies UNKNOWN without changing its meaning', async () => {
  const onFilterChange = jest.fn();
  const analytics = { funnel: query(stats),
    sources: query([{ key: 'UNKNOWN', label: 'Chưa xác định', enrolled: 2, paid: 1, conversionRate: 50 }]),
    actions: query([{ type: 'UNASSIGNED_LEAD', count: 1, status: 'AVAILABLE' }]) };
  const view = await render(<EnrollmentTab filterSheetOpen={false} onCloseFilterSheet={jest.fn()}
    filter={{ period: 'this_month', acquisitionSource: 'UNKNOWN' }} onFilterChange={onFilterChange} analytics={analytics as never} />);
  expect(view.getByText('Ghi danh mới: 2')).toBeTruthy();
  expect(view.getByText('Đăng ký đã đóng phí: 1')).toBeTruthy();
  expect(view.getByText('Đã đến tập thử: 0')).toBeTruthy();
  expect(view.getByText('Tỷ lệ chuyển đổi: 50%')).toBeTruthy();
  expect(view.getByText('Đã đăng ký học')).toBeTruthy();
  expect(view.queryByText('Chưa có dữ liệu nguồn ghi danh')).toBeNull();
  await fireEvent.press(view.getByLabelText('Lọc nguồn Chưa xác định'));
  expect(onFilterChange).toHaveBeenCalledWith({ period: 'this_month', acquisitionSource: 'UNKNOWN' });
  await fireEvent.press(view.getByText('Danh sách ghi danh'));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/marketing/leads', params: { acquisitionSource: 'UNKNOWN' } });
  await view.unmount();
});

it('does not label a failed request as an empty dataset or invent KPI zeros', async () => {
  const failed = { data: undefined, isSuccess: false, isPending: false, isError: true, refetch: jest.fn() };
  const view = await render(<EnrollmentTab filterSheetOpen={false} onCloseFilterSheet={jest.fn()}
    filter={{ period: 'this_month' }} onFilterChange={jest.fn()}
    analytics={{ funnel: failed, sources: failed, actions: failed } as never} />);
  expect(view.getByText('Ghi danh mới: —')).toBeTruthy();
  expect(view.getByText('Không tải được phễu tuyển sinh.')).toBeTruthy();
  expect(view.queryByText('Chưa có dữ liệu nguồn ghi danh')).toBeNull();
  await view.unmount();
});
