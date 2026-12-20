/* eslint-disable react-hooks/rules-of-hooks -- Store and useCachedQuery are mocked; tests inspect the query configuration directly. */
import { Permission } from '@/features/authorization';
import { useClassSessionCalendarQuery } from './useClassSessionCalendarQuery';

const mockQuery = jest.fn();
const mockCalendar = jest.fn();

type MockAuthState = {
  user: {
    userId: string;
    roles: string[];
    permissions: string[];
  };
  activeContext: {
    personId: string;
    relationshipType: string | null;
  };
  activeTenant: {
    tenantId: string;
  };
};

let mockState: MockAuthState;

jest.mock('@/infrastructure/query/persistedQuery', () => ({ useCachedQuery: (config: unknown) => mockQuery(config) }));
jest.mock('@/features/authentication/hooks/useQueryPersistence', () => ({ useQueryPersistence: () => ({ policy: 'SHORT' }) }));
jest.mock('../api/classSessionApi', () => ({
  classSessionApi: { getCalendar: (...args: unknown[]) => mockCalendar(...args) },
}));
jest.mock('@/features/authentication', () => ({
  useAuthStore: (selector: (state: MockAuthState) => unknown) => selector(mockState),
  selectCurrentPersonId: (state: MockAuthState) => state.activeContext.personId,
  selectCurrentUserId: (state: MockAuthState) => state.user.userId,
  selectCurrentContextType: (state: MockAuthState) => state.activeContext.relationshipType,
}));
jest.mock('@/features/authentication/store/auth.store', () => ({
  useAuthStore: (selector: (state: MockAuthState) => unknown) => selector(mockState),
  selectCurrentTenantId: (state: MockAuthState) => state.activeTenant.tenantId,
}));
jest.mock('@/features/authorization', () => {
  const actual = jest.requireActual('@/features/authorization');
  return {
    ...actual,
    usePermissions: () => mockState.user.permissions,
  };
});

const range = { fromDate: '2026-12-01', toDate: '2026-12-31' };

function query() {
  useClassSessionCalendarQuery(range);
  return mockQuery.mock.calls.at(-1)![0] as { queryKey: unknown[]; queryFn: () => unknown; enabled: boolean };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockState = {
    user: {
      userId: 'u1',
      roles: ['ROLE_STUDENT'],
      permissions: [
        Permission.CLASS_SESSION_READ,
        Permission.LEAVE_REQUEST_CREATE,
        Permission.SESSION_ATTENDANCE_READ,
      ],
    },
    activeContext: {
      personId: 'p1',
      relationshipType: 'OWNER',
    },
    activeTenant: {
      tenantId: 't1',
    },
  };
});

it('uses personal timetable for OWNER context with student permissions', () => {
  query().queryFn();
  expect(mockCalendar).toHaveBeenCalledWith(range, true);
});

it('uses personal timetable in GUARDIAN context', () => {
  mockState.activeContext.relationshipType = 'GUARDIAN';
  mockState.user.permissions = [Permission.CLASS_SESSION_READ, Permission.COACH_TIMESHEET_READ];
  query().queryFn();
  expect(mockCalendar).toHaveBeenCalledWith(range, true);
});

it.each([
  Permission.COACH_TIMESHEET_READ,
  Permission.SESSION_ATTENDANCE_UPDATE,
  Permission.CLASS_SESSION_UPDATE,
  Permission.LEAVE_REQUEST_REVIEW,
])('uses operational calendar for OWNER with %s permission', (perm) => {
  mockState.user.permissions = [Permission.CLASS_SESSION_READ, perm];
  query().queryFn();
  expect(mockCalendar).toHaveBeenCalledWith(range, false);
});

it('uses operational calendar in MANAGER context', () => {
  mockState.activeContext.relationshipType = 'MANAGER';
  query().queryFn();
  expect(mockCalendar).toHaveBeenCalledWith(range, false);
});

it('ignores role names when operational permissions are absent', () => {
  mockState.user.roles = ['SUPER_ADMIN', 'SYSTEM_ADMIN'];
  query().queryFn();
  expect(mockCalendar).toHaveBeenCalledWith(range, true);
});

it('disables the query when CLASS_SESSION_READ permission is missing', () => {
  mockState.user.permissions = [];
  expect(query().enabled).toBe(false);
});

it('separates cached months by mode, tenant, and learner', () => {
  const original = query().queryKey;

  mockState.activeContext.personId = 'p2';
  expect(query().queryKey).not.toEqual(original);

  mockState.activeContext.personId = 'p1';
  mockState.activeTenant.tenantId = 't2';
  expect(query().queryKey).not.toEqual(original);

  mockState.activeTenant.tenantId = 't1';
  mockState.user.permissions = [Permission.CLASS_SESSION_READ, Permission.COACH_TIMESHEET_READ];
  expect(query().queryKey).not.toEqual(original);
});

it('does not fetch before an active tenant is selected or when personal mode lacks personId', () => {
  mockState.activeContext.personId = '';
  expect(query().enabled).toBe(false);

  mockState.activeContext.personId = 'p1';
  mockState.activeTenant.tenantId = '';
  expect(query().enabled).toBe(false);
});
