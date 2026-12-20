import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/authentication/store/auth.store';
import { Permission, useCan } from '@/features/authorization';
import { marketingApi } from '../api/marketing.api';
import { mapRecruitmentTrends, recruitmentTrendParams, type RecruitmentTrendFilter } from '../domain/recruitmentTrends';

export function useRecruitmentTrends(filter: RecruitmentTrendFilter) {
  const tenant = useAuthStore(s => s.activeTenant?.tenantId);
  const actor = useAuthStore(s => s.user?.userId);
  const canRead = useCan(Permission.MARKETING_DASHBOARD_READ);
  const params = recruitmentTrendParams(filter);
  return useQuery({
    queryKey: ['marketing-recruitment-trends', tenant, actor, params],
    enabled: !!tenant && !!actor && canRead,
    queryFn: async ({ signal }) => mapRecruitmentTrends(await marketingApi.getRecruitmentTrends(params, signal)),
    staleTime: 60_000,
  });
}
