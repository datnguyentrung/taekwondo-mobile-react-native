import { QueryClient, type InfiniteData } from '@tanstack/react-query';

import type { PageResponse } from '@/infrastructure/http/pagination.types';
import type {
  LeaveRequestResponse,
  LeaveRequestSimpleResponse,
} from '../api/leave-request.dto';
import { leaveRequestApi } from '../api/leaveRequestApi';
import {
  ADMIN_LEAVE_GC_TIME,
  ADMIN_LEAVE_OTHER_STALE_TIME,
  ADMIN_LEAVE_PAGE_SIZE,
  ADMIN_LEAVE_PENDING_STALE_TIME,
  applyReviewedLeaveRequestToCache,
  getAdminLeaveTabStaleTime,
  invalidateAfterLeaveReview,
  leaveRequestKeys,
  prefetchAdminLeaveRequests,
} from './leaveRequestQueries';

jest.mock('../api/leaveRequestApi', () => ({
  leaveRequestApi: {
    list: jest.fn(),
    get: jest.fn(),
    pendingCount: jest.fn(),
    makeupOptions: jest.fn(),
    create: jest.fn(),
    createStudent: jest.fn(),
    approve: jest.fn(),
    reject: jest.fn(),
    cancel: jest.fn(),
  },
}));

const mockedList = leaveRequestApi.list as jest.MockedFunction<typeof leaveRequestApi.list>;
const clients: QueryClient[] = [];
function createClient() {
  const client = new QueryClient();
  clients.push(client);
  return client;
}
afterEach(() => {
  clients.splice(0).forEach((client) => client.clear());
});

function makeSimpleItem(id: string, status: 'PENDING' | 'APPROVED' | 'REJECTED' = 'PENDING'): LeaveRequestSimpleResponse {
  return {
    leaveRequestId: id,
    person: {
      personId: 'p1',
      fullName: 'Bùi Đức Trí Dũng',
      gender: true,
      birthDate: '2015-01-01',
      personCode: 'HV001',
      currentBelt: 'C10',
      status: 'ACTIVE',
      faceImagePath: null,
      position: null,
    },
    classSession: {
      classSessionId: 'cs1',
      course: {
        courseId: 'c1',
        courseSchedules: [],
        name: 'Cơ bản - Phòng tập',
        level: 'BASIC',
        capacity: 20,
        currentStudentCount: 10,
        status: 'ACTIVE',
      },
      scheduleLevel: 'BASIC',
      sessionDate: '2026-12-09',
      status: 'SCHEDULED',
      attendanceClosed: false,
      attendanceReopenedUntil: null,
      startTime: '18:00:00',
      endTime: '19:30:00',
    },
    makeupClassSession: null,
    purpose: 'LEAVE',
    acceptForfeit: true,
    status,
    reviewedAt: null,
    createdAt: '2026-12-06T20:15:00',
  };
}

describe('leaveRequestQueries caching & prefetching', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uses expected page size, gcTime and per-tab staleTime', () => {
    expect(ADMIN_LEAVE_PAGE_SIZE).toBe(30);
    expect(ADMIN_LEAVE_GC_TIME).toBe(10 * 60_000);
    expect(getAdminLeaveTabStaleTime('PENDING')).toBe(ADMIN_LEAVE_PENDING_STALE_TIME);
    expect(getAdminLeaveTabStaleTime('APPROVED')).toBe(ADMIN_LEAVE_OTHER_STALE_TIME);
    expect(getAdminLeaveTabStaleTime('REJECTED')).toBe(ADMIN_LEAVE_OTHER_STALE_TIME);
    expect(getAdminLeaveTabStaleTime(undefined)).toBe(ADMIN_LEAVE_OTHER_STALE_TIME);
  });

  it('prefetches APPROVED first page once and skips duplicate fetch while fresh', async () => {
    const queryClient = createClient();
    const page: PageResponse<LeaveRequestSimpleResponse> = {
      content: [makeSimpleItem('lr-approved', 'APPROVED')],
      pageNumber: 0,
      pageSize: 30,
      totalElements: 1,
      totalPages: 1,
      first: true,
      last: true,
      empty: false,
    };
    mockedList.mockResolvedValue(page);

    await prefetchAdminLeaveRequests(queryClient, 'APPROVED');
    await prefetchAdminLeaveRequests(queryClient, 'APPROVED');

    expect(mockedList).toHaveBeenCalledTimes(1);
    expect(mockedList).toHaveBeenCalledWith(
      { status: 'APPROVED', page: 0, size: 30 },
      expect.any(Object),
    );
    const cached = queryClient.getQueryData<InfiniteData<PageResponse<LeaveRequestSimpleResponse>, number>>(
      leaveRequestKeys.adminList('APPROVED'),
    );
    expect(cached?.pages[0].content).toHaveLength(1);
  });

  it('removes reviewed item from PENDING cache and decrements pendingCount', () => {
    const queryClient = createClient();
    queryClient.setQueryData<InfiniteData<PageResponse<LeaveRequestSimpleResponse>, number>>(
      leaveRequestKeys.adminList('PENDING'),
      {
        pageParams: [0],
        pages: [
          {
            content: [makeSimpleItem('lr-1'), makeSimpleItem('lr-2')],
            pageNumber: 0,
            pageSize: 30,
            totalElements: 2,
            totalPages: 1,
            first: true,
            last: true,
            empty: false,
          },
        ],
      },
    );
    queryClient.setQueryData(leaveRequestKeys.pendingCount(), { pendingCount: 2 });

    const updated = {
      ...makeSimpleItem('lr-1', 'APPROVED'),
      studentEnrollmentId: null,
      trainingPlanLabel: null,
      reason: 'Con ốm',
      createdByUser: null,
      reviewedByUser: null,
      reviewNote: 'Đồng ý',
      createdAt: '2026-12-06T20:15:00',
      updatedAt: '2026-12-07T08:15:00',
    } as unknown as LeaveRequestResponse;

    applyReviewedLeaveRequestToCache(queryClient, updated);

    const pendingAfter = queryClient.getQueryData<InfiniteData<PageResponse<LeaveRequestSimpleResponse>, number>>(
      leaveRequestKeys.adminList('PENDING'),
    );
    expect(pendingAfter?.pages[0].content.map((x) => x.leaveRequestId)).toEqual(['lr-2']);
    expect(pendingAfter?.pages[0].totalElements).toBe(1);
    expect(queryClient.getQueryData(leaveRequestKeys.pendingCount())).toEqual({ pendingCount: 1 });
    expect(queryClient.getQueryData(leaveRequestKeys.detail('lr-1'))).toEqual(updated);
  });

  it('marks inactive tabs stale without refetching them on targeted invalidation', async () => {
    const queryClient = createClient();
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries');

    await invalidateAfterLeaveReview(queryClient, 'APPROVED');
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['class-session-calendar'], refetchType: 'active',
    });

    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: leaveRequestKeys.adminList('PENDING'),
      exact: true,
      refetchType: 'active',
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: leaveRequestKeys.adminList('APPROVED'),
      exact: true,
      refetchType: 'active',
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: leaveRequestKeys.adminList(undefined),
      exact: true,
      refetchType: 'active',
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: leaveRequestKeys.pendingCount(),
      exact: true,
      refetchType: 'active',
    });
  });
});
