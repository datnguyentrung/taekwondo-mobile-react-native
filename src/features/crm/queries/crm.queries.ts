import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { LeadAcquisitionSource, LeadStatus } from "@/contract/java-enums";
import { useAuthStore } from "@/features/authentication/store/auth.store";

import {
  type CreateLeadPayload,
  type CreateTrialRegistrationPayload,
  type TrialRegistrationListParams,
  type AssignLeadPayload,
  type UpdateLeadPayload,
  type UpdateTrialRegistrationPayload,
  assignLead,
  confirmLeadContact,
  convertLeadOfficial,
  createLead,
  createTrialRegistration,
  deleteLead,
  fetchLeadById,
  fetchLeadReferrers,
  fetchLeads,
  fetchTrialRegistrationById,
  fetchTrialRegistrations,
  markLeadLost,
  reopenLead,
  updateLead,
  updateTrialRegistration,
} from "../api/crm.api";

export const crmKeys = {
  all: (tenantId: string) => ["crm", tenantId] as const,
  leads: (tenantId: string, params?: Record<string, unknown>) =>
    ["crm", tenantId, "leads", params ?? {}] as const,
  leadDetail: (tenantId: string, leadId: string) =>
    ["crm", tenantId, "lead", leadId] as const,
  referrers: (tenantId: string, params?: Record<string, unknown>) =>
    ["crm", tenantId, "referrers", params ?? {}] as const,
  trials: (tenantId: string, params?: Record<string, unknown>) =>
    ["crm", tenantId, "trials", params ?? {}] as const,
  trialDetail: (tenantId: string, id: string) =>
    ["crm", tenantId, "trial", id] as const,
};

export function useCrmTenantId(): string {
  return (
    useAuthStore((state) => state.activeTenant?.tenantId) ?? "default-tenant"
  );
}

export function useLeadsQuery(params: {
  search?: string;
  status?: LeadStatus;
  acquisitionSource?: LeadAcquisitionSource;
  page?: number;
  size?: number;
}) {
  const tenantId = useCrmTenantId();
  return useQuery({
    queryKey: crmKeys.leads(tenantId, params),
    queryFn: () => fetchLeads(params),
    enabled: Boolean(tenantId),
  });
}

export function useLeadDetailQuery(leadId: string) {
  const tenantId = useCrmTenantId();
  return useQuery({
    queryKey: crmKeys.leadDetail(tenantId, leadId),
    queryFn: () => fetchLeadById(leadId),
    enabled: Boolean(tenantId && leadId),
  });
}

export function useLeadReferrersQuery(params: {
  search?: string;
  page?: number;
  size?: number;
  enabled?: boolean;
}) {
  const tenantId = useCrmTenantId();
  return useQuery({
    queryKey: crmKeys.referrers(tenantId, {
      search: params.search,
      page: params.page,
      size: params.size,
    }),
    queryFn: () =>
      fetchLeadReferrers({
        search: params.search,
        page: params.page,
        size: params.size,
      }),
    enabled: Boolean(tenantId) && (params.enabled ?? true),
  });
}

export function useCreateLeadMutation() {
  const tenantId = useCrmTenantId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateLeadPayload) => createLead(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: crmKeys.all(tenantId) }),
        queryClient.invalidateQueries({ queryKey: ["marketing", tenantId] }),
      ]);
    },
  });
}

export function useUpdateLeadMutation() {
  const tenantId = useCrmTenantId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      leadId,
      payload,
    }: {
      leadId: string;
      payload: UpdateLeadPayload;
    }) => updateLead(leadId, payload),
    onSuccess: async (updated, variables) => {
      queryClient.setQueryData(
        crmKeys.leadDetail(tenantId, variables.leadId),
        updated,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: crmKeys.all(tenantId) }),
        queryClient.invalidateQueries({ queryKey: ["marketing", tenantId] }),
      ]);
    },
  });
}

export function useAssignLeadMutation() {
  const queryClient = useQueryClient();
  const tenantId = useCrmTenantId();

  return useMutation({
    mutationFn: ({
      leadId,
      payload,
    }: {
      leadId: string;
      payload: AssignLeadPayload;
    }) => assignLead(leadId, payload),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: crmKeys.leadDetail(tenantId, variables.leadId),
      });
      void queryClient.invalidateQueries({
        queryKey: crmKeys.leads(tenantId),
      });
    },
  });
}

export type LeadTransitionAction = "contact" | "lost" | "reopen" | "convert";

export function useLeadTransitionMutation() {
  const tenantId = useCrmTenantId();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      leadId,
      action,
      convertedPersonId,
    }: {
      leadId: string;
      action: LeadTransitionAction;
      convertedPersonId?: string | null;
    }) => {
      switch (action) {
        case "contact":
          return confirmLeadContact(leadId);
        case "lost":
          return markLeadLost(leadId);
        case "reopen":
          return reopenLead(leadId);
        case "convert":
          return convertLeadOfficial(leadId, convertedPersonId);
      }
    },
    onSuccess: async (updated, variables) => {
      queryClient.setQueryData(
        crmKeys.leadDetail(tenantId, variables.leadId),
        updated,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: crmKeys.all(tenantId) }),
        queryClient.invalidateQueries({ queryKey: ["marketing", tenantId] }),
        ...(variables.action === "convert"
          ? [queryClient.invalidateQueries({ queryKey: ["students"] })]
          : []),
      ]);
    },
  });
}

export function useDeleteLeadMutation() {
  const tenantId = useCrmTenantId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      leadId,
      signal,
    }: {
      leadId: string;
      signal?: AbortSignal;
    }) => deleteLead(leadId, signal),
    onSuccess: async (_data, variables) => {
      queryClient.removeQueries({
        queryKey: crmKeys.leadDetail(tenantId, variables.leadId),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: crmKeys.all(tenantId) }),
        queryClient.invalidateQueries({ queryKey: ["marketing", tenantId] }),
      ]);
    },
  });
}

export function useTrialRegistrationsQuery(
  params: TrialRegistrationListParams,
  enabled = true,
) {
  const tenantId = useCrmTenantId();
  return useQuery({
    queryKey: crmKeys.trials(tenantId, params),
    queryFn: () => fetchTrialRegistrations(params),
    enabled: Boolean(tenantId) && enabled,
  });
}

export function useTrialRegistrationDetailQuery(id: string, enabled = true) {
  const tenantId = useCrmTenantId();
  return useQuery({
    queryKey: crmKeys.trialDetail(tenantId, id),
    queryFn: () => fetchTrialRegistrationById(id),
    enabled: Boolean(tenantId && id) && enabled,
  });
}

export function useCreateTrialRegistrationMutation() {
  const tenantId = useCrmTenantId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTrialRegistrationPayload) =>
      createTrialRegistration(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: crmKeys.all(tenantId) });
    },
  });
}

export function useUpdateTrialRegistrationMutation() {
  const tenantId = useCrmTenantId();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateTrialRegistrationPayload;
    }) => updateTrialRegistration(id, payload),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: crmKeys.all(tenantId) }),
        queryClient.invalidateQueries({
          queryKey: crmKeys.trialDetail(tenantId, variables.id),
        }),
      ]);
    },
  });
}
