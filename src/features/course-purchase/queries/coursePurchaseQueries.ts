import { useMemo } from "react";

import { useCachedQuery } from "@/infrastructure/query/persistedQuery";
import { useQueryCacheScope } from "@/features/authentication/hooks/useQueryCacheScope";

import type { CoursePurchaseHistoryGroupResponse } from "../api/course-purchase.dto";
import { coursePurchaseApi } from "../api/coursePurchaseApi";

export const coursePurchaseKeys = {
  all: ["course-purchases"] as const,
  historyByPerson: (personId: string, scopeKey?: string | null) =>
    [
      ...coursePurchaseKeys.all,
      "history",
      "person",
      personId,
      scopeKey ?? "anon",
    ] as const,
};

/**
 * Fetches course purchase history grouped by course for a specific person,
 * with SQLite cache-first hydration and background revalidation.
 */
export function usePersonCoursePurchaseHistory(
  personId?: string | null,
  enabled = true,
) {
  const scope = useQueryCacheScope();
  const { scopeKey } = scope;

  const queryKey = useMemo(
    () => coursePurchaseKeys.historyByPerson(personId ?? "", scopeKey),
    [personId, scopeKey],
  );

  return useCachedQuery<CoursePurchaseHistoryGroupResponse[]>({
    queryKey,
    queryFn: () => coursePurchaseApi.historyByPerson(personId as string),
    enabled: Boolean(personId) && enabled,
    persistence: { policy: "STANDARD", scope, level: "person" },
  });
}
