import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { Permission, useCan } from "@/features/authorization";
import type {
  MarketingTargetPeriod,
  MarketingTargetScope,
  MarketingTargetType,
} from "@/contract/java-enums";
import { marketingApi } from "../api/marketing.api";
import { useMarketingStore } from "../store/marketing.store";

export interface MarketingTargetRecord {
  marketingTargetId: string;
  scope: MarketingTargetScope;
  marketingTeamId: string | null;
  userId: string | null;
  targetType: MarketingTargetType;
  periodType: MarketingTargetPeriod;
  periodStart: string;
  periodEnd: string;
  targetValue: number;
  version: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function currentMonthRange(now = new Date()): {
  periodStart: string;
  periodEnd: string;
} {
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return { periodStart: toIsoDate(start), periodEnd: toIsoDate(end) };
}

export function currentWeekRange(now = new Date()): {
  periodStart: string;
  periodEnd: string;
} {
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
  const nextMonday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
  return { periodStart: toIsoDate(monday), periodEnd: toIsoDate(nextMonday) };
}

function extractTargetsList(res: unknown): MarketingTargetRecord[] {
  if (Array.isArray(res)) return res as MarketingTargetRecord[];
  if (res && typeof res === "object" && Array.isArray((res as { content?: unknown[] }).content)) {
    return (res as { content: MarketingTargetRecord[] }).content;
  }
  return [];
}

export function useTenantMarketingTargets() {
  const tenant = useAuthStore((s) => s.activeTenant?.tenantId);
  const actor = useAuthStore((s) => s.user?.userId);
  const canRead = useCan(Permission.MARKETING_TARGET_READ);

  const query = useQuery({
    queryKey: ["marketing-targets", tenant, actor],
    enabled: !!tenant && !!actor && canRead,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await marketingApi.getTargets({ page: 0, size: 100 });
      return extractTargetsList(res);
    },
  });

  const today = toIsoDate(new Date());
  const targets = query.data ?? [];

  const monthlyPaidTarget =
    targets.find(
      (t) =>
        t.scope === "TENANT" &&
        t.targetType === "PAID_ENROLLMENT" &&
        t.periodType === "MONTHLY" &&
        t.periodStart <= today &&
        t.periodEnd > today,
    ) ??
    targets.find(
      (t) =>
        t.scope === "TENANT" &&
        t.targetType === "PAID_ENROLLMENT" &&
        t.periodType === "MONTHLY",
    );

  const weeklyContentTarget =
    targets.find(
      (t) =>
        t.scope === "TENANT" &&
        t.targetType === "CONTENT_PUBLISHED" &&
        t.periodType === "WEEKLY" &&
        t.periodStart <= today &&
        t.periodEnd > today,
    ) ??
    targets.find(
      (t) =>
        t.scope === "TENANT" &&
        t.targetType === "CONTENT_PUBLISHED" &&
        t.periodType === "WEEKLY",
    );

  return {
    ...query,
    monthlyPaidTarget,
    weeklyContentTarget,
  };
}

export function useUpsertTenantTarget() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      targetType,
      targetValue,
      existingId,
    }: {
      targetType: "PAID_ENROLLMENT" | "CONTENT_PUBLISHED";
      targetValue: number;
      existingId?: string;
    }) => {
      const isMonthly = targetType === "PAID_ENROLLMENT";
      const range = isMonthly ? currentMonthRange() : currentWeekRange();
      const payload = {
        scope: "TENANT" as const,
        targetType,
        periodType: isMonthly ? ("MONTHLY" as const) : ("WEEKLY" as const),
        periodStart: range.periodStart,
        periodEnd: range.periodEnd,
        targetValue,
      };
      if (existingId) {
        return (await marketingApi.updateTarget(existingId, payload)) as MarketingTargetRecord;
      }
      return (await marketingApi.createTarget(payload)) as MarketingTargetRecord;
    },
    onSuccess: (_saved, vars) => {
      const store = useMarketingStore.getState();
      if (vars.targetType === "PAID_ENROLLMENT") {
        store.updateGoals(vars.targetValue, store.weeklyContentTarget);
      } else {
        store.updateGoals(store.monthlyPaidTarget, vars.targetValue);
      }
      void client.invalidateQueries({ queryKey: ["marketing-targets"] });
      void client.invalidateQueries({ queryKey: ["marketing-dashboard-summary"] });
    },
  });
}
