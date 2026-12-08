import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/authentication/store/auth.store';
import { marketingApi } from '../api/marketing.api';
import { mapRecruitmentTrends, recruitmentTrendParams, type RecruitmentTrendFilter } from '../domain/recruitmentTrends';

export function useRecruitmentTrends(filter: RecruitmentTrendFilter) {
  const tenant = useAuthStore(s => s.activeTenant?.tenantId);
  const actor = useAuthStore(s => s.user?.userId);
  const params = recruitmentTrendParams(filter);
  return useQuery({
    queryKey: ['marketing-recruitment-trends', tenant, actor, params],
    enabled: !!tenant && !!actor,
    queryFn: async ({ signal }) => mapRecruitmentTrends(await marketingApi.getRecruitmentTrends(params, signal)),
    staleTime: 60_000,
  });
}
