import { javaApi } from "@/infrastructure/http/httpClient";
import type { PageResponse } from "@/infrastructure/http/pagination.types";

import type {
  AnnouncementCapabilities,
  AnnouncementDetail,
  AnnouncementHistoryItem,
  AnnouncementHistoryParams,
  AnnouncementPreviewResponse,
  AnnouncementRecipientItem,
  AnnouncementRecipientParams,
  AnnouncementRequest,
  AnnouncementRequestStatus,
  AnnouncementRetryResponse,
  AnnouncementSendResponse,
  AnnouncementTargetListParams,
  AnnouncementTargetOption,
  AnnouncementTargetRef,
  RemindUnreadRequest,
  RemindUnreadResponse,
  RevokeAnnouncementResponse,
  ScheduleAnnouncementRequest,
  ScheduledAnnouncement,
  ScheduledAnnouncementListParams,
  ValidateTargetsResponse,
} from "./announcement.dto";

const BASE = "/notifications/announcements";

function cleanParams<T extends object>(params: T): Partial<T> {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    next[key] = value;
  }
  return next as Partial<T>;
}

export const announcementApi = {
  async getCapabilities(
    target?: AnnouncementTargetRef,
    signal?: AbortSignal,
  ): Promise<AnnouncementCapabilities> {
    const response = await javaApi.get<AnnouncementCapabilities>(
      `${BASE}/capabilities`,
      {
        params: target
          ? cleanParams({ targetType: target.type, targetId: target.id })
          : undefined,
        signal,
      },
    );
    return response.data;
  },

  async listTargets(
    params: AnnouncementTargetListParams,
    signal?: AbortSignal,
  ): Promise<PageResponse<AnnouncementTargetOption>> {
    const response = await javaApi.get<PageResponse<AnnouncementTargetOption>>(
      `${BASE}/targets`,
      { params: cleanParams(params), signal },
    );
    return response.data;
  },

  async validateTargets(
    targets: readonly AnnouncementTargetRef[],
    signal?: AbortSignal,
  ): Promise<ValidateTargetsResponse> {
    const response = await javaApi.post<ValidateTargetsResponse>(
      `${BASE}/targets/validate`,
      { targets },
      { signal },
    );
    return response.data;
  },

  async preview(
    request: Omit<AnnouncementRequest, "previewToken">,
    signal?: AbortSignal,
  ): Promise<AnnouncementPreviewResponse> {
    const response = await javaApi.post<AnnouncementPreviewResponse>(
      `${BASE}/preview`,
      request,
      { signal },
    );
    return response.data;
  },

  async send(request: AnnouncementRequest): Promise<AnnouncementSendResponse> {
    const response = await javaApi.post<AnnouncementSendResponse>(
      `${BASE}/send`,
      request,
    );
    return response.data;
  },

  async getRequest(
    clientRequestId: string,
    signal?: AbortSignal,
  ): Promise<AnnouncementRequestStatus> {
    const response = await javaApi.get<AnnouncementRequestStatus>(
      `${BASE}/requests/${encodeURIComponent(clientRequestId)}`,
      { signal },
    );
    return response.data;
  },

  async listHistory(
    params: AnnouncementHistoryParams,
    signal?: AbortSignal,
  ): Promise<PageResponse<AnnouncementHistoryItem>> {
    const response = await javaApi.get<PageResponse<AnnouncementHistoryItem>>(
      BASE,
      { params: cleanParams(params), signal },
    );
    return response.data;
  },

  async getDetail(
    announcementId: string,
    signal?: AbortSignal,
  ): Promise<AnnouncementDetail> {
    const response = await javaApi.get<AnnouncementDetail>(
      `${BASE}/${encodeURIComponent(announcementId)}`,
      { signal },
    );
    return response.data;
  },

  async listRecipients(
    announcementId: string,
    params: AnnouncementRecipientParams,
    signal?: AbortSignal,
  ): Promise<PageResponse<AnnouncementRecipientItem>> {
    const response = await javaApi.get<PageResponse<AnnouncementRecipientItem>>(
      `${BASE}/${encodeURIComponent(announcementId)}/recipients`,
      { params: cleanParams(params), signal },
    );
    return response.data;
  },

  async revoke(
    announcementId: string,
    reason: string,
  ): Promise<RevokeAnnouncementResponse> {
    const response = await javaApi.post<RevokeAnnouncementResponse>(
      `${BASE}/${encodeURIComponent(announcementId)}/revoke`,
      { reason: reason.trim() },
    );
    return response.data;
  },

  async remindUnread(
    announcementId: string,
    request: RemindUnreadRequest,
  ): Promise<RemindUnreadResponse> {
    const response = await javaApi.post<RemindUnreadResponse>(
      `${BASE}/${encodeURIComponent(announcementId)}/remind-unread`,
      request,
    );
    return response.data;
  },

  async createScheduled(
    request: ScheduleAnnouncementRequest,
  ): Promise<ScheduledAnnouncement> {
    const response = await javaApi.post<ScheduledAnnouncement>(
      `${BASE}/scheduled`,
      request,
    );
    return response.data;
  },

  async listScheduled(
    params: ScheduledAnnouncementListParams,
    signal?: AbortSignal,
  ): Promise<PageResponse<ScheduledAnnouncement>> {
    const response = await javaApi.get<PageResponse<ScheduledAnnouncement>>(
      `${BASE}/scheduled`,
      { params: cleanParams(params), signal },
    );
    return response.data;
  },

  async getScheduled(
    scheduleId: string,
    signal?: AbortSignal,
  ): Promise<ScheduledAnnouncement> {
    const response = await javaApi.get<ScheduledAnnouncement>(
      `${BASE}/scheduled/${encodeURIComponent(scheduleId)}`,
      { signal },
    );
    return response.data;
  },

  async updateScheduled(
    scheduleId: string,
    request: ScheduleAnnouncementRequest,
  ): Promise<ScheduledAnnouncement> {
    const response = await javaApi.put<ScheduledAnnouncement>(
      `${BASE}/scheduled/${encodeURIComponent(scheduleId)}`,
      request,
    );
    return response.data;
  },

  async cancelScheduled(scheduleId: string): Promise<ScheduledAnnouncement> {
    const response = await javaApi.post<ScheduledAnnouncement>(
      `${BASE}/scheduled/${encodeURIComponent(scheduleId)}/cancel`,
    );
    return response.data;
  },

  async deleteScheduled(scheduleId: string): Promise<void> {
    await javaApi.delete(`${BASE}/scheduled/${encodeURIComponent(scheduleId)}`);
  },

  async retry(announcementId: string): Promise<AnnouncementRetryResponse> {
    const response = await javaApi.post<AnnouncementRetryResponse>(
      `${BASE}/${encodeURIComponent(announcementId)}/retry`,
    );
    return response.data;
  },
};
