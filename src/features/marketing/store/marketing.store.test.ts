import { queryClient } from '@/infrastructure/query/queryClient';
import { marketingApi } from '../api/marketing.api';
import { useMarketingStore } from './marketing.store';

jest.mock('../api/marketing.api', () => ({ marketingApi: { createTeam: jest.fn(), getTeams: jest.fn(), getTeamMembers: jest.fn(), getContents: jest.fn(), addTeamMember: jest.fn(), getUsersPerformance: jest.fn(), getDashboardOverview: jest.fn(), getDashboardAlerts: jest.fn() } }));
jest.mock('@/features/authentication/store/auth.store', () => ({ useAuthStore: { getState: () => ({ activeTenant: { tenantId: 'tenant' }, user: { userId: 'actor' } }) } }));
const initial = useMarketingStore.getState();
beforeEach(() => { jest.clearAllMocks(); jest.mocked(marketingApi.getTeams).mockResolvedValue([]); queryClient.clear(); useMarketingStore.setState(initial, true); });
afterEach(() => queryClient.clear());

it('reads nested overview recruitment and KPI fields from the Java response', async () => {
  jest.mocked(marketingApi.getDashboardOverview).mockResolvedValue({
    recruitment: { paidEnrollmentCount: 2 }, recruitmentTarget: 10,
    kpi: [{ target: { targetType: 'CONTENT_PUBLISHED', periodType: 'WEEKLY', targetValue: 5 }, actualValue: 3 }],
  } as never);
  jest.mocked(marketingApi.getDashboardAlerts).mockResolvedValue([]);
  await useMarketingStore.getState().fetchOverview();
  expect(useMarketingStore.getState()).toMatchObject({ monthlyPaidCount: 2, monthlyPaidTarget: 10, weeklyContentDone: 3, weeklyContentTarget: 5 });
});

it('creates a team from the response and updates cached team options without GET', async () => {
  const key = ['marketing-social-teams', 'tenant', 'actor'];
  const otherKey = ['marketing-social-teams', 'other', 'actor'];
  const empty = { pages: [{ content: [], pageNumber: 0, pageSize: 30, totalElements: 0, totalPages: 0, first: true, last: true, empty: true }], pageParams: [0] };
  queryClient.setQueryData(key, empty);
  queryClient.setQueryData(otherKey, empty);
  jest.mocked(marketingApi.createTeam).mockResolvedValue({ marketingTeamId: 'team', name: 'Server name', status: 'ACTIVE' });
  await useMarketingStore.getState().createTeam({ name: 'Draft' });
  expect(useMarketingStore.getState().groups[0]).toMatchObject({ id: 'team', name: 'Server name' });
  expect(useMarketingStore.getState().groupsTotalCount).toBe(1);
  expect(queryClient.getQueryData(key)).toMatchObject({ pages: [{ content: [{ marketingTeamId: 'team', name: 'Server name' }], totalElements: 1, empty: false }] });
  expect(queryClient.getQueryData(otherKey)).toEqual(empty);
  expect(marketingApi.getTeams).not.toHaveBeenCalled();
});

it('keeps a newly created team outside the current search filter', async () => {
  useMarketingStore.setState({ groupsParams: { keyword: 'different' } });
  jest.mocked(marketingApi.createTeam).mockResolvedValue({ marketingTeamId: 'team', name: 'New' });
  await useMarketingStore.getState().createTeam({ name: 'New' });
  expect(useMarketingStore.getState().groups).toEqual([]);
  expect(useMarketingStore.getState().groupsTotalCount).toBe(1);
});

it('upserts content responses without duplicates or fetching the content list', () => {
  useMarketingStore.getState().cacheContent({ marketingContentId: 'post', title: 'Created', platform: 'TIKTOK' });
  useMarketingStore.getState().cacheContent({ marketingContentId: 'post', title: 'Updated', platform: 'TIKTOK' });
  expect(useMarketingStore.getState().contents).toHaveLength(1);
  expect(useMarketingStore.getState().contents[0]).toMatchObject({ id: 'post', title: 'Updated', platform: 'tiktok' });
  expect(marketingApi.getContents).not.toHaveBeenCalled();
});

it('updates membership from the add response without GETs', async () => {
  jest.mocked(marketingApi.addTeamMember).mockResolvedValue({ marketingTeamMemberId: 'member', userId: 'user', personId: 'person', marketingTeamId: 'team' });
  jest.mocked(marketingApi.getUsersPerformance).mockResolvedValue([]);
  await useMarketingStore.getState().addStaffMember({ teamId: 'team', userId: 'user', personId: 'person', role: 'MEMBER' });
  expect(marketingApi.addTeamMember).toHaveBeenCalledWith('team', { userId: 'user', personId: 'person', role: 'MEMBER' });
  expect(marketingApi.getTeams).not.toHaveBeenCalled();
  expect(marketingApi.getUsersPerformance).not.toHaveBeenCalled();
});

it('does not modify cached groups when creating a team fails', async () => {
  jest.mocked(marketingApi.createTeam).mockRejectedValue(new Error('Failed'));
  await expect(useMarketingStore.getState().createTeam({ name: 'New' })).rejects.toThrow('Failed');
  expect(useMarketingStore.getState().groups).toEqual([]);
  expect(useMarketingStore.getState().groupsTotalCount).toBe(0);
  expect(marketingApi.getTeams).not.toHaveBeenCalled();
});

it('uses paged active membership as the roster and joins subjectId metrics', async () => {
  jest.mocked(marketingApi.getTeams).mockResolvedValue({ content: [
    {marketingTeamId: 'team', name: 'Main'}, {marketingTeamId: 'second', name: 'Second'},
  ], last: true } as any);
  jest.mocked(marketingApi.getTeamMembers).mockImplementation(async (teamId, params) => ({
    content: params?.page === 1 ? [{userId: 'no-metrics', fullName: 'No metrics', role: 'MEMBER', marketingTeamId: teamId}]
      : [{userId: 'leader', fullName: 'Leader name', role: 'LEADER', marketingTeamId: teamId},
         {userId: 'left', fullName: 'Former', role: 'MEMBER', leftAt: '2026-01-01', marketingTeamId: teamId}],
    last: teamId === 'second' || params?.page === 1,
  } as any));
  jest.mocked(marketingApi.getUsersPerformance).mockResolvedValue({content: [
    {subjectId: 'leader', paidEnrollment: 2, trialAttended: 3, contentPrimary: 4},
    {subjectId: 'not-member', paidEnrollment: 100},
  ], last: true} as any);
  await Promise.all([useMarketingStore.getState().fetchStaff(), useMarketingStore.getState().fetchGroups()]);
  const {staff, groups} = useMarketingStore.getState();
  expect(staff).toHaveLength(2);
  expect(staff.find(item => item.id === 'leader')).toMatchObject({
    name: 'Leader name', paidCount: 2, trialCount: 3, primaryContentCount: 4, groupIds: ['team', 'second'],
  });
  expect(staff.find(item => item.id === 'no-metrics')).toMatchObject({paidCount: 0});
  expect(groups[0]).toMatchObject({memberCount: 2, leaderId: 'leader', leaderName: 'Leader name'});
  expect(groups[1]).toMatchObject({memberCount: 1, leaderName: 'Leader name'});
  expect(marketingApi.getTeams).toHaveBeenCalledTimes(1);
});

it('updates counts and leadership and removes only the departed membership', () => {
  const leader = {marketingTeamMemberId: 'one', userId: 'user', fullName: 'Name', marketingTeamId: 'a', role: 'LEADER', joinedAt: '', leftAt: null} as const;
  useMarketingStore.setState({groups: [{id: 'a', name: 'A'}, {id: 'b', name: 'B'}] as any});
  const cache = useMarketingStore.getState().cacheTeamMembers;
  cache('a', [leader]);
  cache('b', [{...leader, marketingTeamId: 'b', role: 'MEMBER'}]);
  expect(useMarketingStore.getState().staff).toHaveLength(1);
  expect(useMarketingStore.getState().groups[0]).toMatchObject({memberCount: 1, leaderId: 'user'});
  cache('a', [{...leader, role: 'MEMBER'}]);
  expect(useMarketingStore.getState().groups[0].leaderId).toBe('');
  cache('a', []);
  expect(useMarketingStore.getState().groups[0].memberCount).toBe(0);
  expect(useMarketingStore.getState().staff[0].groupIds).toEqual(['b']);
  cache('b', []);
  expect(useMarketingStore.getState().staff).toEqual([]);
});
