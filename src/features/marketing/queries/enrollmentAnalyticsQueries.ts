import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/authentication/store/auth.store';
import { Permission, useCan } from '@/features/authorization';
import { marketingApi } from '../api/marketing.api';
import { enrollmentSources, type EnrollmentFilter } from '../domain/enrollmentAnalytics';
import { recruitmentTrendParams } from '../domain/recruitmentTrends';

export function useEnrollmentAnalytics(filter: EnrollmentFilter) {
  const tenant = useAuthStore(s => s.activeTenant?.tenantId);
  const actor = useAuthStore(s => s.user?.userId);
  const canRead = useCan(Permission.MARKETING_DASHBOARD_READ);
  const params = { ...recruitmentTrendParams(filter), acquisitionSource: filter.acquisitionSource };
  const enabled = !!tenant && !!actor && canRead;
  const funnel = useQuery({ queryKey: ['marketing-enrollment-funnel', tenant, actor, params], enabled,
    queryFn: ({ signal }) => marketingApi.getRecruitmentFunnel(params, signal), staleTime: 60_000 });
  const sources = useQuery({ queryKey: ['marketing-enrollment-sources', tenant, actor, params], enabled,
    queryFn: async ({ signal }) => enrollmentSources(await marketingApi.getAcquisitionSources(params, signal)), staleTime: 60_000 });
  const actions = useQuery({ queryKey: ['marketing-enrollment-actions', tenant, actor, params], enabled,
    queryFn: ({ signal }) => marketingApi.getDashboardAlerts(params, signal), staleTime: 60_000 });
  return { funnel, sources, actions };
}
export type EnrollmentAnalyticsQueries = ReturnType<typeof useEnrollmentAnalytics>;
