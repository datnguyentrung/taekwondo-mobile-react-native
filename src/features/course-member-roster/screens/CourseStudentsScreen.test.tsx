/* eslint-disable @typescript-eslint/no-require-imports */
import { fireEvent, render } from '@testing-library/react-native';
import { CourseStudentsScreen } from './CourseStudentsScreen';
jest.mock('../components/RosterSkeletons', () => ({ RosterListSkeleton: () => null }));
const mockQuery = jest.fn();
const mockRefresh = jest.fn();
const mockPush = jest.fn();
jest.mock('@/features/announcement', () => require('@/features/announcement/testing/announcementFeatureMock').announcementFeatureMock);
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/features/authorization', () => ({ Permission: { COURSE_PURCHASE_CREATE: 'COURSE_PURCHASE_CREATE' }, useCan: () => true }));
jest.mock('../queries/courseMemberRosterQueries', () => ({ useCourseStudents: () => mockQuery() }));
jest.mock('@/routes/navigation/layouts/StackScreenLayout', () => ({ __esModule: true, default: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('@/shared/ui/BottomSheetWindow', () => ({ BottomSheetWindow: () => null }));
jest.mock('@/shared/ui/AppIcon', () => ({ AppIcon: () => null }));
jest.mock('@/shared/ui/UserAvatar', () => ({ UserAvatar: ({ imageUrl }: { imageUrl?: string }) => {
  const { View } = require('react-native');
  return <View testID="student-avatar" accessibilityLabel={imageUrl} />;
} }));
beforeEach(() => {
  jest.clearAllMocks();
  mockQuery.mockReturnValue({ data: [{ personId: 'p1', fullName: 'Nguyễn An', personCode: 'HV01', faceImagePath: 'https://example.com/an.jpg' }], isPending: false, isError: false, isRefetching: false, refetch: mockRefresh });
});
it('shows brief people and shared avatars without enrollment schedule details', async () => {
  const screen = await render(<CourseStudentsScreen courseId="course-1" />);
  expect(screen.getByText('Nguyễn An')).toBeTruthy();
  expect(screen.getByText('HV01')).toBeTruthy();
  expect(screen.getByTestId('student-avatar').props.accessibilityLabel).toBe('https://example.com/an.jpg');
  expect(screen.queryByText(/Không thời hạn/)).toBeNull();
  await fireEvent.changeText(screen.getByPlaceholderText('Tìm học viên'), 'không tồn tại');
  expect(screen.queryByText('Nguyễn An')).toBeNull();
  expect(screen.getByText('Không tìm thấy kết quả phù hợp.')).toBeTruthy();
});
it('preserves the add action and offers retry when the roster fails', async () => {
  mockQuery.mockReturnValue({ isPending: false, isError: true, refetch: mockRefresh });
  const screen = await render(<CourseStudentsScreen courseId="course-1" />);
  await fireEvent.press(screen.getByText('Thử lại'));
  expect(mockRefresh).toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText('Thêm học viên'));
  expect(mockPush).toHaveBeenCalledWith('/courses/course-1/register');
});
