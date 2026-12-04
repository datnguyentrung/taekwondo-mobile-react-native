import { useQuery } from '@tanstack/react-query';

import { coursePurchaseApi } from '../api/coursePurchaseApi';

export const coursePurchaseKeys = {
  all: ['course-purchases'] as const,
  historyByPerson: (personId: string) =>
    [...coursePurchaseKeys.all, 'history', 'person', personId] as const,
};

/**
 * Fetches course purchase history grouped by course for a specific person.
 */
export function usePersonCoursePurchaseHistory(
  personId?: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: coursePurchaseKeys.historyByPerson(personId ?? ''),
    queryFn: () => coursePurchaseApi.historyByPerson(personId as string),
    enabled: Boolean(personId) && enabled,
    staleTime: 30_000,
  });
}
