import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { ContentDetailScreen } from './ContentDetailScreen';
let mockData: any;
const mockSync = { isPending: false, mutateAsync: jest.fn() };
const mockUpdate = { isPending: false, mutateAsync: jest.fn() };
const mockDelete = { isPending: false, mutateAsync: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => ({ back: jest.fn() }) }));
jest.mock('../queries/contentDetailQueries', () => ({
  useMarketingContentDetail: () => mockData,
  useSyncMarketingContent: () => mockSync,
  useUpdateMarketingContent: () => mockUpdate,
  useDeleteMarketingContent: () => mockDelete,
}));
jest.mock('../store/marketing.store', () => ({ useMarketingStore: (select: (value: unknown) => unknown) => select({contents: []}) }));
jest.mock('@/features/authorization/hooks/useAccess', () => ({ useCan: () => true }));
jest.mock('reicon-react-native', () => ({ ArrowRightUp: () => null, Trash6: () => null, User: () => null, VideoPlay: () => null }));
jest.mock('@/shared/ui/AppIcon', () => ({ AppIcon: () => null }));
jest.mock('@/shared/ui/ConfirmationDialog', () => ({ ConfirmationDialog: () => null }));
jest.mock('@/shared/ui/FloatingActionBar', () => ({ FloatingActionBar: () => null }));
jest.mock('@/shared/ui/StatusBadge', () => ({ StatusBadge: () => null }));
jest.mock('@/shared/ui/Toast', () => ({ useToast: () => ({ show: jest.fn() }) }));
jest.mock('../components/EditContentSheet', () => ({ EditContentSheet: () => null }));
jest.mock('../components/MarketingCharts', () => ({ ContentGrowthLineChart: () => null }));
jest.mock('../components/MarketingPrimitives', () => {
  const {Text} = jest.requireActual('react-native');
  return { KpiMetricCard: ({label, value}: {label: string; value: string}) => <Text>{label}: {value}</Text>, formatNumberVi: (value: number | null) => value === null ? '—' : String(value) };
});
jest.mock('@/routes/navigation/layouts/StackScreenLayout', () => ({ __esModule: true, default: ({children, onRefresh}: {children: React.ReactNode; onRefresh: () => void}) => {
  const {View, Pressable, Text} = jest.requireActual('react-native');
  return <View><Pressable accessibilityLabel="Làm mới" onPress={onRefresh}><Text>Refresh</Text></Pressable>{children}</View>;
} }));
jest.mock('@/shared/ui/admin/AdministrationPrimitives', () => ({ AdminButton: ({label, disabled, onPress}: {label: string; disabled: boolean; onPress: () => void}) => {
  const {Pressable, Text} = jest.requireActual('react-native');
  return <Pressable accessibilityLabel={label} accessibilityState={{disabled}} disabled={disabled} onPress={onPress}><Text>{label}</Text></Pressable>;
} }));
beforeEach(() => {
  jest.useFakeTimers(); jest.setSystemTime(new Date('2026-12-08T04:30:00Z'));
  mockSync.mutateAsync.mockReset().mockResolvedValue({status: 'ACCEPTED'});
  mockData = { item: {id: 'post', title: 'Post', platformLabel: 'Facebook', publishedDateLabel: '2026-12-08', views: null, likes: 0, comments: 2, shares: null, participantNames: [], growthSeries: [], ownerName: 'Owner', syncStatus: 'synced', lastSyncedLabel: 'now'},
    detail: {data: {dto: {}}, isError: false, isRefetching: false}, history: {data: {content: []}, isError: false, isRefetching: false}, deadline: Date.now() + 2000, refresh: jest.fn().mockResolvedValue(undefined) };
});
afterEach(() => { jest.useRealTimers(); });
it('disables sync until countdown expires and preserves unavailable metrics versus zero', async () => {
  const view = await render(<ContentDetailScreen contentId="post" />);
  expect(view.getByLabelText('Đồng bộ sau 0:02').props.accessibilityState.disabled).toBe(true);
  expect(view.getByText('Lượt xem: —')).toBeTruthy(); expect(view.getByText('Lượt thích: 0')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(2000); });
  jest.useRealTimers();
  expect(view.getByLabelText('Đồng bộ chỉ số').props.accessibilityState.disabled).toBe(false);
  await fireEvent.press(view.getByLabelText('Đồng bộ chỉ số'));
  await waitFor(() => expect(mockSync.mutateAsync).toHaveBeenCalledWith('post'));
  await waitFor(() => expect(view.getByText('Đã đưa bài vào hàng đợi. Chỉ số sẽ cập nhật khi đồng bộ hoàn tất.')).toBeTruthy());
  await view.unmount();
});
it('wires pull-to-refresh and displays fetched metric values without a cached list item', async () => {
  const view = await render(<ContentDetailScreen contentId="post" />);
  await fireEvent.press(view.getByLabelText('Làm mới'));
  expect(mockData.refresh).toHaveBeenCalledTimes(1);
  mockData = {...mockData, item: {...mockData.item, views: 123, likes: 10, comments: 5, shares: 0}};
  await view.rerender(<ContentDetailScreen contentId="post" />);
  expect(view.getByText('Lượt xem: 123')).toBeTruthy(); expect(view.getByText('Chia sẻ: 0')).toBeTruthy();
  await view.unmount();
});
it('shows specific Vietnamese error messages for unavailable sync reasons and failed sync status', async () => {
  jest.useRealTimers();
  mockSync.mutateAsync.mockResolvedValueOnce({ status: 'UNAVAILABLE', reason: 'SOCIAL_ACCOUNT_TOKEN_MISSING' });
  mockData = {
    ...mockData,
    deadline: null,
    item: { ...mockData.item, syncStatus: 'failed' },
    detail: { data: { dto: { lastSyncError: 'PROVIDER_ACCESS_DENIED' } }, isError: false, isRefetching: false },
  };
  const view = await render(<ContentDetailScreen contentId="post" />);
  expect(view.getByText('Đồng bộ thất bại: Token kênh hết hạn hoặc thiếu quyền truy cập bài đăng.')).toBeTruthy();
  await fireEvent.press(view.getByLabelText('Đồng bộ chỉ số'));
  await waitFor(() => expect(view.getByText('Kênh chưa được kết nối token.')).toBeTruthy());
  await view.unmount();
});
