import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/authentication/store/auth.store';
import { Permission, useCan } from '@/features/authorization';
import { marketingApi } from '../api/marketing.api';
import { allMarketingPages, fetchMarketingRoster } from '../services/marketingRoster';
import { monthlyStaffSeries, monthlyTargetInput, staffMetrics, type StaffAnalyticsMember, type StaffFilter, type StaffTarget } from '../domain/staffAnalytics';
import { recruitmentTrendParams } from '../domain/recruitmentTrends';

function useStaffRoster() {
  const tenant = useAuthStore(s => s.activeTenant?.tenantId);
  const actor = useAuthStore(s => s.user?.userId);
  const canReadTeam = useCan(Permission.MARKETING_TEAM_READ);
  const roster = useQuery({ queryKey: ['marketing-staff-roster', tenant, actor], enabled: !!tenant && !!actor && canReadTeam,
    queryFn: () => fetchMarketingRoster(), staleTime: 60_000 });
  return { tenant, actor, roster };
}
export function useStaffDirectory(filter: StaffFilter) {
  const { tenant, actor, roster } = useStaffRoster();
  const canReadDashboard = useCan(Permission.MARKETING_DASHBOARD_READ);
  const params = recruitmentTrendParams(filter);
  const weeklyParams = recruitmentTrendParams({ period: 'this_week', teamId: filter.teamId });
  const enabled = !!tenant && !!actor && canReadDashboard;
  const performance = useQuery({ queryKey: ['marketing-staff-performance', tenant, actor, params], enabled,
    queryFn: ({ signal }) => allMarketingPages(page => marketingApi.getStaffPerformanceRows({ ...params, page, size: 100 }, signal)), staleTime: 60_000 });
  const weekly = useQuery({ queryKey: ['marketing-staff-weekly', tenant, actor, weeklyParams], enabled,
    queryFn: ({ signal }) => allMarketingPages(page => marketingApi.getStaffPerformanceRows({ ...weeklyParams, metric: 'KPI_COMPLETION', kpiType: 'CONTENT_PUBLISHED', kpiPeriod: 'WEEKLY', page, size: 100 }, signal)), staleTime: 60_000 });
  const identities = new Map<string, { name: string; groupIds: string[]; groupName: string }>();
  for (const { team, members } of roster.data ?? []) {
    if (filter.teamId && team.marketingTeamId !== filter.teamId) continue;
    for (const member of members) {
      const previous = identities.get(member.userId);
      identities.set(member.userId, { name: member.fullName || member.userId,
        groupIds: [...(previous?.groupIds ?? []), team.marketingTeamId],
        groupName: previous ? `${previous.groupName}, ${team.name}` : team.name });
    }
  }
  const ids = new Set([...identities.keys(), ...(performance.data ?? []).map(row => row.subjectId)]);
  const staff: StaffAnalyticsMember[] = [...ids].map(id => {
    const perfRow = performance.data?.find(row => row.subjectId === id);
    const weeklyRow = weekly.data?.find(row => row.subjectId === id);
    const resolvedName =
      identities.get(id)?.name ??
      (perfRow as { subjectName?: string | null } | undefined)?.subjectName ??
      "Nhân sự";
    return {
      id,
      name: resolvedName,
      groupId: identities.get(id)?.groupIds[0] ?? '',
      groupIds: identities.get(id)?.groupIds ?? [],
      groupName: identities.get(id)?.groupName ?? 'Chưa thuộc nhóm',
      ...staffMetrics(perfRow, weeklyRow),
    };
  });
  return { roster, performance, weekly, staff };
}
export type StaffDirectory = ReturnType<typeof useStaffDirectory>;

export function useStaffDetailAnalytics(id: string, filter: StaffFilter) {
  const { tenant, actor, roster } = useStaffRoster();
  const canReadDashboard = useCan(Permission.MARKETING_DASHBOARD_READ);
  const params = recruitmentTrendParams({ ...filter, userId: id });
  const yearParams = { ...recruitmentTrendParams({ period: 'this_year', userId: id }), granularity: 'MONTHLY' as const };
  const currentParams = recruitmentTrendParams({ period: 'today', userId: id });
  const enabled = !!tenant && !!actor && !!id && canReadDashboard;
  const detail = useQuery({ queryKey: ['marketing-staff-detail', tenant, actor, id, params], enabled,
    queryFn: ({ signal }) => marketingApi.getUserPerformance(id, params, signal), staleTime: 60_000 });
  // UserPerformance.kpi is anchored to fromDate; request today's anchor for current KPI,
  // independently of the selected recruitment reporting period.
  const currentKpi = useQuery({ queryKey: ['marketing-staff-detail', tenant, actor, id, currentParams], enabled,
    queryFn: ({ signal }) => marketingApi.getUserPerformance(id, currentParams, signal), select: result => result.kpi, staleTime: 60_000 });
  const performance = useQuery({ queryKey: ['marketing-staff-detail-metrics', tenant, actor, id, params], enabled,
    queryFn: async ({ signal }) => (await marketingApi.getStaffPerformanceRows({ ...params, page: 0, size: 1 }, signal)).content.find(row => row.subjectId === id) ?? null, staleTime: 60_000 });
  const months = useQuery({ queryKey: ['marketing-staff-months', tenant, actor, id, yearParams], enabled,
    queryFn: async ({ signal }) => monthlyStaffSeries(await marketingApi.getRecruitmentTrends(yearParams, signal)), staleTime: 60_000 });
  const membership = roster.data?.flatMap(entry => entry.members).find(member => member.userId === id);
  const groupName = roster.data?.filter(entry => entry.members.some(member => member.userId === id)).map(entry => entry.team.name).join(', ');
  return {
    roster,
    detail,
    currentKpi,
    performance,
    months,
    name:
      membership?.fullName ||
      (performance.data as { subjectName?: string | null } | null | undefined)?.subjectName ||
      "Nhân sự",
    groupName: groupName || 'Chưa thuộc nhóm',
  };
}
export function useSaveStaffTarget(userId: string) {
  const client = useQueryClient();
  const tenant = useAuthStore(s => s.activeTenant?.tenantId);
  const actor = useAuthStore(s => s.user?.userId);
  return useMutation({
    mutationFn: ({ value, existing }: { value: string; existing?: StaffTarget }) => {
      const payload = monthlyTargetInput(userId, value);
      if (existing?.scope === 'USER') {
        if (existing.periodStart <= payload.periodStart) throw new Error('KPI đã bắt đầu không thể điều chỉnh.');
        return marketingApi.updateTarget(existing.marketingTargetId, { ...payload, periodStart: existing.periodStart, periodEnd: existing.periodEnd });
      }
      return marketingApi.createTarget(payload);
    },
    onSuccess: async () => {
      await Promise.all(['marketing-staff-detail', 'marketing-staff-weekly', 'marketing-staff-performance', 'marketing-overview'].map(prefix =>
        client.invalidateQueries({ queryKey: [prefix, tenant, actor] })));
    },
  });
}
