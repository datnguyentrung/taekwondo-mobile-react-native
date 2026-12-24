import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, waitFor, act, within } from '@testing-library/react-native';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockToastShow = jest.fn();

jest.mock('../components/CourseSkeletons', () => ({ CourseScheduleListSkeleton: () => null }));
jest.mock('@/features/announcement', () => require('@/features/announcement/testing/announcementFeatureMock').announcementFeatureMock);
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

jest.mock('@/features/authorization/hooks/useAccess', () => ({
  useCan: () => true,
}));

jest.mock('@/shared/ui/Toast', () => ({
  useToast: () => ({ show: mockToastShow }),
  ToastProvider: ({ children }: { children: React.ReactNode }) => children,
}));


jest.mock('@/shared/ui/AppIcon', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    AppIcon: () => React.createElement(View, null),
  };
});

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: {
    Light: 'light',
  },
}));

jest.mock('@/routes/navigation/layouts/StackScreenLayout', () => ({
  __esModule: true,
  default: ({
    children,
    floatingContent,
  }: {
    children: React.ReactNode;
    floatingContent?: React.ReactNode;
  }) => {
    const { View } = require('react-native');
    return (
      <View>
        {children}
        {floatingContent}
      </View>
    );
  },
}));

jest.mock('@/shared/ui/BottomSheetWindow', () => ({
  BottomSheetWindow: ({
    visible,
    children,
    footer,
    overlay,
  }: {
    visible: boolean;
    children: React.ReactNode;
    footer?: React.ReactNode;
    overlay?: React.ReactNode;
  }) => {
    const { View } = require('react-native');
    return visible ? (
      <View testID="bottom-sheet-window">
        {children}
        {footer}
        {overlay}
      </View>
    ) : null;
  },
}));

jest.mock('@/features/course/api/courseApi', () => ({
  courseApi: {
    get: jest.fn().mockImplementation((id: string) => {
      const { getCommerceState, getCourse } = require('@/features/student-commerce/utils/studentCommerceUtils');
      const state = getCommerceState();
      const course = getCourse(state.courses, id);
      if (course) {
        return Promise.resolve({
          courseId: course.courseId,
          courseSchedules: [
            {
              courseScheduleId: 'schedule-1',
              sessionType: 'REQUIRED',
              branch: { branchId: 1, name: 'Văn Quán' },
              weekday: 'TUESDAY',
              startTime: '18:00:00',
              endTime: '19:30:00',
              staffAssignments: [
                {
                  courseStaffAssignmentId: 'assignment-primary',
                  staffPerson: { personId: 'coach-1', fullName: 'HLV Nguyễn Văn A' },
                  assignmentType: 'PRIMARY_COACH',
                },
                {
                  courseStaffAssignmentId: 'assignment-assistant',
                  staffPerson: { personId: 'assistant-1', fullName: 'Trợ giảng B' },
                  assignmentType: 'TEACHING_ASSISTANT',
                },
              ],
              startDate: '2026-01-01',
              endDate: null,
              status: 'ACTIVE',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ],
          name: course.courseName ?? course.title ?? 'Taekwondo Cơ bản',
          level: 'BASIC',
          capacity: course.capacity ?? 20,
          currentStudentCount: course.enrolledStudentCount ?? course.enrolledCount ?? 15,
          status: course.catalogStatus === 'ended' ? 'CLOSED' : 'ACTIVE',
          classSessionGeneratedUntil: null,
          nextScheduleEffectiveFrom: null,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
      return Promise.reject(new Error('Course not found'));
    }),
    update: jest.fn(),
    updateSchedule: jest.fn(),
    removeSchedule: jest.fn(),
    remove: jest.fn(),
  },
}));

jest.mock('@/features/course/queries/courseScheduleLinkQueries', () => {
  const mutation = () => ({ mutateAsync: jest.fn(), isPending: false });
  return {
    useCourseSchedulePickerPool: () => ({ data: [], items: [], isLoading: false, isError: false, refetch: jest.fn() }),
    useCourseLinkedSchedules: () => ({ data: [], isLoading: false, isError: false, refetch: jest.fn() }),
    useCreateCourseScheduleLink: mutation,
    useUpdateCourseScheduleLink: mutation,
    useDeleteCourseScheduleLink: mutation,
    useDeleteCourseScheduleLinks: mutation,
  };
});

import { courseApi } from '@/features/course/api/courseApi';
import { CourseScheduleListScreen } from './CourseScheduleListScreen';

let activeQueryClient: QueryClient | null = null;

async function renderWithQuery(ui: React.ReactElement) {
  activeQueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      // MutationCache.clear() removes entries without cancelling their GC timers.
      mutations: { gcTime: 0 },
    },
  });
  return await render(
    <QueryClientProvider client={activeQueryClient}>{ui}</QueryClientProvider>,
  );
}

describe('CourseScheduleListScreen', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockBack.mockClear();
    mockToastShow.mockClear();
    (courseApi.update as jest.Mock).mockReset();
    (courseApi.updateSchedule as jest.Mock).mockReset();
    (courseApi.removeSchedule as jest.Mock).mockReset();
    (courseApi.remove as jest.Mock).mockReset();
    (courseApi.update as jest.Mock).mockResolvedValue({
      courseId: 'basic',
      courseSchedules: [],
      name: 'Lớp Taekwondo Cơ Bản Cập Nhật',
      level: 'BASIC',
      capacity: 35,
      currentStudentCount: 15,
      status: 'ACTIVE',
      classSessionGeneratedUntil: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  });

  afterEach(async () => {
    // Unsubscribe observers before releasing the test client's cache.
    await cleanup();
    activeQueryClient?.clear();
    activeQueryClient = null;
  });

  it('shows schedule staff and their roles in Schedule Detail', async () => {
    const view = await renderWithQuery(<CourseScheduleListScreen courseId="basic" />);

    await fireEvent.press(await view.findByLabelText('Xem chi tiết lịch Thứ Ba'));

    const sheet = within(await view.findByTestId('bottom-sheet-window'));
    expect(sheet.getByText('HLV Nguyễn Văn A')).toBeTruthy();
    expect(sheet.getAllByText('HLV chính').length).toBeGreaterThan(0);
    expect(sheet.getByText('Trợ giảng B')).toBeTruthy();
  });

  it('keeps Schedule Detail open while confirming and cancelling schedule deletion', async () => {
    const view = await renderWithQuery(<CourseScheduleListScreen courseId="basic" />);

    await fireEvent.press(await view.findByLabelText('Xem chi tiết lịch Thứ Ba'));
    expect(await view.findByLabelText('Xóa lịch học')).toBeTruthy();

    await fireEvent.press(view.getByLabelText('Xóa lịch học'));
    expect(view.getByTestId('bottom-sheet-window')).toBeTruthy();
    expect(view.getByTestId('confirmation-dialog')).toBeTruthy();
    expect(view.getByText('Xóa lịch học')).toBeTruthy();

    await fireEvent.press(view.getByText('Hủy'));
    expect(view.queryByTestId('confirmation-dialog')).toBeNull();
    expect(view.getByTestId('bottom-sheet-window')).toBeTruthy();
    expect(courseApi.removeSchedule).not.toHaveBeenCalled();
  });

  it('replaces schedule deletion confirmation with cancellable loading and closes only after success', async () => {
    let resolveDelete!: () => void;
    (courseApi.removeSchedule as jest.Mock).mockImplementation(() => new Promise<void>((resolve) => {
      resolveDelete = resolve;
    }));
    const view = await renderWithQuery(<CourseScheduleListScreen courseId="basic" />);

    await fireEvent.press(await view.findByLabelText('Xem chi tiết lịch Thứ Ba'));
    await fireEvent.press(view.getByLabelText('Xóa lịch học'));
    await fireEvent.press(view.getByText('Xóa'));

    await waitFor(() => {
      expect(courseApi.removeSchedule).toHaveBeenCalledWith(
        'schedule-1',
        expect.objectContaining({ signal: expect.any(Object) }),
      );
      expect(view.queryByTestId('confirmation-dialog')).toBeNull();
      expect(view.getByText('Đang xóa lịch học...')).toBeTruthy();
    });

    // The mutation waits for the refetch, which no longer returns the schedule.
    const cached = activeQueryClient?.getQueryData(['courses', 'basic']) as object;
    (courseApi.get as jest.Mock).mockResolvedValueOnce({ ...cached, courseSchedules: [] });

    await act(async () => {
      resolveDelete();
    });

    await waitFor(() => {
      expect(view.queryByTestId('bottom-sheet-window')).toBeNull();
      expect(mockToastShow).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Xóa lịch học thành công', variant: 'success' }),
      );
      expect(view.queryByLabelText('Xem chi tiết lịch Thứ Ba')).toBeNull();
      expect((activeQueryClient?.getQueryData(['courses', 'basic']) as { courseSchedules: unknown[] })
        .courseSchedules).toHaveLength(0);
    });
  });

  it('keeps Schedule Detail open without an error toast when schedule deletion is cancelled', async () => {
    (courseApi.removeSchedule as jest.Mock).mockImplementation((_id, options) => new Promise((_resolve, reject) => {
      options?.signal?.addEventListener('abort', () => {
        const error = new Error('Canceled');
        error.name = 'AbortError';
        reject(error);
      });
    }));
    const view = await renderWithQuery(<CourseScheduleListScreen courseId="basic" />);

    await fireEvent.press(await view.findByLabelText('Xem chi tiết lịch Thứ Ba'));
    await fireEvent.press(view.getByLabelText('Xóa lịch học'));
    await fireEvent.press(view.getByText('Xóa'));
    await waitFor(() => expect(view.getByText('Đang xóa lịch học...')).toBeTruthy());

    await fireEvent.press(view.getByLabelText('Hủy'));
    await waitFor(() => {
      expect(view.getByTestId('bottom-sheet-window')).toBeTruthy();
      expect(view.queryByText('Đang xóa lịch học...')).toBeNull();
      expect(mockToastShow).not.toHaveBeenCalledWith(expect.objectContaining({ variant: 'error' }));
    });
  });

  it('keeps Schedule Detail open and reports a 409 conflict from schedule deletion', async () => {
    const conflict = Object.assign(new Error('Lịch học đã có buổi học liên quan.'), {
      isAxiosError: true,
      response: { status: 409 },
    });
    (courseApi.removeSchedule as jest.Mock).mockRejectedValue(conflict);
    const view = await renderWithQuery(<CourseScheduleListScreen courseId="basic" />);

    await fireEvent.press(await view.findByLabelText('Xem chi tiết lịch Thứ Ba'));
    await fireEvent.press(view.getByLabelText('Xóa lịch học'));
    await fireEvent.press(view.getByText('Xóa'));

    await waitFor(() => {
      expect(view.getByTestId('bottom-sheet-window')).toBeTruthy();
      expect(view.queryByText('Đang xóa lịch học...')).toBeNull();
      expect(mockToastShow).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Dữ liệu đã được thay đổi hoặc yêu cầu đã được xử lý. Vui lòng tải lại trạng thái.',
          variant: 'error',
        }),
      );
    });
  });
});
