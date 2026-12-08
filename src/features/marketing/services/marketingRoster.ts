import type { PageResponse } from "@/infrastructure/http/pagination.types";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { marketingApi } from "../api/marketing.api";

export async function allMarketingPages<T>(fetchPage: (page: number) => Promise<PageResponse<T> | T[]>): Promise<T[]> {
  const result: T[] = [];
  for (let page = 0; ; page++) {
    const data = await fetchPage(page);
    if (Array.isArray(data)) return [...result, ...data];
    result.push(...data.content);
    if (data.last || !data.content.length) return result;
  }
}

async function loadRoster() {
  const teams = await allMarketingPages(page => marketingApi.getTeams({ page, size: 100 }));
  return Promise.all(teams.map(async team => ({
    team,
    members: (await allMarketingPages(page => marketingApi.getTeamMembers(team.marketingTeamId, { page, size: 100 }))).filter(member => !member.leftAt),
  })));
}

// Share only in-flight requests, scoped to the current tenant and actor.
const pending = new Map<string, ReturnType<typeof loadRoster>>();
export function fetchMarketingRoster() {
  const auth = useAuthStore.getState();
  const key = JSON.stringify([auth.activeTenant?.tenantId, auth.user?.userId]);
  let request = pending.get(key);
  if (!request) {
    request = loadRoster().finally(() => pending.delete(key));
    pending.set(key, request);
  }
  return request;
}
