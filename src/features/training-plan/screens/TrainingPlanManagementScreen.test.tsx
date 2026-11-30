import { fireEvent, render } from '@testing-library/react-native';
import { TrainingPlanManagementScreen } from './TrainingPlanManagementScreen';

const mockPush = jest.fn();
const mockRefetch = jest.fn();
const mockCatalog = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/features/authorization/hooks/useAccess', () => ({ useCan: () => false }));
jest.mock('@/shared/ui/Toast', () => ({ useToast: () => ({ show: jest.fn() }) }));
jest.mock('@/shared/ui/BottomSheetWindow', () => ({ BottomSheetWindow: () => null }));
jest.mock('@/shared/ui/AppIcon', () => ({ AppIcon: () => null }));
jest.mock('@/routes/navigation/layouts/StackScreenLayout', () => ({ __esModule: true, default: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('../components/TrainingPlanFormSheet', () => ({ TrainingPlanFormSheet: () => null }));
jest.mock('../queries/trainingPlanQueries', () => ({
  useTrainingPlanCourseCatalog: () => mockCatalog(),
  useCreateTrainingPlan: () => ({ isPending: false, mutateAsync: jest.fn() }),
}));

const plan = { trainingPlanId: 'plan-1', name: 'Gói tiêu chuẩn', level: 'BASIC', status: 'ACTIVE', durationMonths: 3, includedSessionCount: 24, basePrice: 1800000, finalPrice: 1650000 };
const rules = ['course-1', 'course-2'].map((id) => ({ trainingPlanAccessRuleId: id, trainingPlan: plan, targetCourse: { courseId: id, name: id === 'course-1' ? 'Văn Quán' : 'Hà Đông' } }));

beforeEach(() => {
  jest.clearAllMocks();
  mockCatalog.mockReturnValue({ data: rules, isPending: false, isError: false, isRefetching: false, refetch: mockRefetch });
});

it('shows course groups, toggles them and opens the actual training plan', async () => {
  const screen = await render(<TrainingPlanManagementScreen />);
  expect(screen.getByText('Văn Quán')).toBeTruthy();
  expect(screen.getByText('Hà Đông')).toBeTruthy();
  expect(screen.getAllByText('Gói tiêu chuẩn')).toHaveLength(2);
  await fireEvent.press(screen.getByLabelText('Thu gọn khóa học Văn Quán'));
  expect(screen.getAllByText('Gói tiêu chuẩn')).toHaveLength(1);
  await fireEvent.press(screen.getByLabelText('Xem gói Gói tiêu chuẩn, 3 tháng, Hà Đông'));
  expect(mockPush).toHaveBeenCalledWith('/admin/training-plans/plan-1');
});

it('searches by course name and filters plan sale status', async () => {
  const screen = await render(<TrainingPlanManagementScreen />);
  await fireEvent.changeText(screen.getByPlaceholderText('Tìm khóa học, gói học, cấp độ...'), 'Hà Đông');
  expect(screen.queryByText('Văn Quán')).toBeNull();
  expect(screen.getByText('Hà Đông')).toBeTruthy();
  await fireEvent.press(screen.getByText('Tạm dừng'));
  expect(screen.queryByText('Hà Đông')).toBeNull();
});

it('offers retry on failure and avoids flashing the empty state while loading', async () => {
  mockCatalog.mockReturnValue({ data: undefined, isPending: true });
  const screen = await render(<TrainingPlanManagementScreen />);
  expect(screen.queryByText('Chưa có gói học được áp dụng cho khóa học.')).toBeNull();
  mockCatalog.mockReturnValue({ isPending: false, isError: true, error: new Error('offline'), refetch: mockRefetch });
  await screen.rerender(<TrainingPlanManagementScreen />);
  await fireEvent.press(screen.getByLabelText('Thử lại'));
  expect(mockRefetch).toHaveBeenCalled();
});
