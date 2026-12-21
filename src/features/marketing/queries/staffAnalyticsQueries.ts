import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useQueryCacheScope } from '@/features/authentication/hooks/useQueryCacheScope';
import { useAuthStore } from '@/features/authentication/store/auth.store';
import { Permission, useCan } from '@/features/authorization';
import { marketingApi } from '../api/marketing.api';
import { allMarketingPages, fetchMarketingRoster } from '../services/marketingRoster';
import {
  monthlyStaffSeries,
  staffMetrics,
  staffTargetInput,
  type StaffAnalyticsMember,
  type StaffFilter,
  type StaffTarget,
  type StaffTargetKind,
} from '../domain/staffAnalytics';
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

function useStaffDate() {
  const [day, setDay] = useState(() => recruitmentTrendParams({ period: 'today' }).fromDate);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      const now = new Date();
      setDay(recruitmentTrendParams({ period: 'today' }, now).fromDate);
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(update, midnight.getTime() - now.getTime());
    };
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') update();
    });
    update();
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);
  return day;
}

export function useStaffDetailAnalytics(id: string, filter: StaffFilter) {
  const { tenantId, userId, personId, permissionSignature } = useQueryCacheScope();
  const canReadDashboard = useCan(Permission.MARKETING_DASHBOARD_READ);
  const canReadPerformance = useCan(Permission.MARKETING_PERFORMANCE_READ);
  const canReadTeam = useCan(Permission.MARKETING_TEAM_READ);
  const canReadMembers = useCan(Permission.MARKETING_TEAM_MEMBER_READ);
  const canReadReport = canReadDashboard && canReadPerformance;
  const enabled = !!tenantId && !!userId && !!id;
  const canLoadReport = enabled && canReadReport;
  const canLoadCurrent = enabled && (canReadReport || (canReadTeam && canReadMembers));
  const day = useStaffDate();
  const { fromDate, toDate } = recruitmentTrendParams(filter, new Date(`${day}T00:00:00`));
  const scope = [tenantId, userId, id, personId, permissionSignature];
  const current = useQuery({
    queryKey: ['marketing-staff-current', ...scope, day],
    enabled: canLoadCurrent,
    queryFn: ({ signal }) => marketingApi.getStaffCurrent(id, signal),
    staleTime: 60_000,
  });
  const report = useQuery({
    queryKey: ['marketing-staff-report', ...scope, fromDate, toDate],
    enabled: canLoadReport,
    queryFn: ({ signal }) => marketingApi.getStaffReport(id, { fromDate, toDate }, signal),
    staleTime: 60_000,
  });
  const trend = current.data?.monthlyTrend;
  return {
    current, report, canLoadCurrent, canLoadReport,
    monthlySeries: trend ? monthlyStaffSeries(trend.points) : undefined,
    name: current.data?.staff.fullName || 'Nhân sự',
    groupName: current.data?.staff.teamNames.join(', ') || 'Chưa thuộc nhóm',
  };
}
export function useSaveStaffTarget(userId: string) {
  const client = useQueryClient();
  const tenant = useAuthStore(s => s.activeTenant?.tenantId);
  const actor = useAuthStore(s => s.user?.userId);
  return useMutation({
    mutationFn: ({ value, kind = 'monthly_enrollment', existing, asOfDate }: {
      value: string;
      kind?: StaffTargetKind;
      existing?: Pick<StaffTarget, 'scope' | 'periodStart' | 'periodEnd' | 'marketingTargetId'>;
      asOfDate?: string;
    }) => {
      const payload = staffTargetInput(userId, value, kind, asOfDate ? new Date(`${asOfDate}T00:00:00`) : undefined);
      if (existing?.scope === 'USER') {
        if (existing.periodStart <= payload.periodStart) throw new Error('KPI đã bắt đầu không thể điều chỉnh.');
        return marketingApi.updateTarget(existing.marketingTargetId, { ...payload, periodStart: existing.periodStart, periodEnd: existing.periodEnd });
      }
      return marketingApi.createTarget(payload);
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['marketing-staff-current', tenant, actor, userId] }),
        ...['marketing-staff-weekly', 'marketing-staff-performance', 'marketing-overview'].map(prefix =>
          client.invalidateQueries({ queryKey: [prefix, tenant, actor] })),
      ]);
    },
  });
}
