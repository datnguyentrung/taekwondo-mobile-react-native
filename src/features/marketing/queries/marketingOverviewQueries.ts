import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/authentication/store/auth.store';
import { Permission, useCan } from '@/features/authorization';
import { marketingApi } from '../api/marketing.api';
import { acquisitionSources } from '../domain/marketingOverview';
import { recruitmentTrendParams, type RecruitmentTrendFilter } from '../domain/recruitmentTrends';

export function useMarketingOverview(filter: RecruitmentTrendFilter) {
  const tenant = useAuthStore(s => s.activeTenant?.tenantId);
  const actor = useAuthStore(s => s.user?.userId);
  const canRead = useCan(Permission.MARKETING_DASHBOARD_READ);
  const params = { ...recruitmentTrendParams(filter), comparePreviousPeriod: true };
  const enabled = !!tenant && !!actor && canRead;
  const summary = useQuery({
    queryKey: ['marketing-dashboard-summary', tenant, actor, params],
    enabled,
    queryFn: ({ signal }) => marketingApi.getDashboardSummary(params, signal),
    staleTime: 60_000,
  });
  const sharedState = {
    isLoading: summary.isLoading,
    isPending: summary.isPending,
    isError: summary.isError,
    isSuccess: summary.isSuccess,
    isRefetching: summary.isRefetching,
    error: summary.error,
    refetch: summary.refetch,
  };
  const overview = { ...sharedState, data: summary.data?.overview };
  const weekly = { ...sharedState, data: summary.data?.weeklyOverview };
  const sources = {
    ...sharedState,
    data: summary.data ? acquisitionSources(summary.data.sources) : undefined,
  };
  const alerts = { ...sharedState, data: summary.data?.alerts };
  const performance = { ...sharedState, data: summary.data?.topPerformance };
  return { overview, sources, alerts, weekly, performance, summary };
}
export type MarketingOverviewQueries = ReturnType<typeof useMarketingOverview>;
