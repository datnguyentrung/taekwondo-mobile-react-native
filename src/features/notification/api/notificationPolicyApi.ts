import { javaApi } from "@/infrastructure/http/httpClient";

export interface EffectiveTenantPolicyView {
  notificationKey: string;
  mandatory: boolean;
  enabled: boolean;
  paramsJson: string;
  overridden: boolean;
}

export interface EffectiveUserPreferenceView {
  group: string;
  labelVi: string;
  mandatory: boolean;
  enabled: boolean;
  pushEnabled: boolean;
}

export interface AnnouncementRequest {
  title: string;
  body: string;
  urgent: boolean;
  clientRequestId?: string;
  userIds?: string[];
  roleCodes?: string[];
}

export const notificationPolicyApi = {
  async listTenantPolicies(): Promise<EffectiveTenantPolicyView[]> {
    const response = await javaApi.get<EffectiveTenantPolicyView[]>("/notifications/policies");
    return response.data;
  },

  async updateTenantPolicy(
    notificationKey: string,
    payload: { enabled: boolean; paramsJson?: string },
  ): Promise<EffectiveTenantPolicyView> {
    const response = await javaApi.put<EffectiveTenantPolicyView>(
      `/notifications/policies/${encodeURIComponent(notificationKey)}`,
      payload,
    );
    return response.data;
  },

  async resetTenantPolicy(notificationKey: string): Promise<void> {
    await javaApi.delete(`/notifications/policies/${encodeURIComponent(notificationKey)}`);
  },

  async listMyPreferences(): Promise<EffectiveUserPreferenceView[]> {
    const response = await javaApi.get<EffectiveUserPreferenceView[]>("/notifications/preferences/mine");
    return response.data;
  },

  async updateMyPreference(
    group: string,
    payload: { enabled: boolean; pushEnabled: boolean },
  ): Promise<EffectiveUserPreferenceView> {
    const response = await javaApi.put<EffectiveUserPreferenceView>(
      `/notifications/preferences/mine/${encodeURIComponent(group)}`,
      payload,
    );
    return response.data;
  },

  async previewAnnouncement(request: AnnouncementRequest): Promise<{ recipientCount: number }> {
    const response = await javaApi.post<{ recipientCount: number }>(
      "/notifications/announcements/preview",
      request,
    );
    return response.data;
  },

  async sendAnnouncement(
    request: AnnouncementRequest,
  ): Promise<{ recipientCount: number; queued: boolean }> {
    const response = await javaApi.post<{ recipientCount: number; queued: boolean }>(
      "/notifications/announcements/send",
      request,
    );
    return response.data;
  },
};
