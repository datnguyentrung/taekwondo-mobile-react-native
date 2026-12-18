import { javaApi } from '@/infrastructure/http/httpClient';
import type { PageResponse } from '@/infrastructure/http/pagination.types';

import type {
  ClassSessionCalendarParams,
  ClassSessionCalendarResponse,
  ClassSessionFilterParams,
  ReopenAttendanceRequest,
  SessionCoachOption,
  SessionCreateRequest,
  SessionCreationContextResponse,
  SessionResponse,
  SessionSimpleResponse,
  SessionUpdateRequest,
} from './class-session.dto';

export const classSessionApi = {
  async list(params?: ClassSessionFilterParams): Promise<PageResponse<SessionSimpleResponse>> {
    return classSessionApi.getList(params);
  },
  async get(sessionId: string): Promise<SessionResponse> {
    return classSessionApi.getDetail(sessionId);
  },
  async getList(params?: ClassSessionFilterParams): Promise<PageResponse<SessionSimpleResponse>> {
    const response = await javaApi.get<PageResponse<SessionSimpleResponse>>('/class-sessions', { params });
    return response.data;
  },
  async getCalendar(params: ClassSessionCalendarParams, personal = false): Promise<ClassSessionCalendarResponse[]> {
    const response = await javaApi.get<ClassSessionCalendarResponse[]>(personal ? '/me/timetable' : '/class-sessions/calendar', {
      params,
    });
    return response.data;
  },
  async getDetail(sessionId: string): Promise<SessionResponse> {
    const response = await javaApi.get<SessionResponse>(`/class-sessions/${sessionId}`);
    return response.data;
  },
  async getCreationContext(
    courseId: string,
    sessionDate?: string,
  ): Promise<SessionCreationContextResponse> {
    const response = await javaApi.get<SessionCreationContextResponse>(
      `/courses/${courseId}/session-creation-context`,
      { params: sessionDate ? { sessionDate } : undefined },
    );
    return response.data;
  },
  async getEligibleCoaches(
    courseId: string,
    params?: { search?: string; page?: number; size?: number },
  ): Promise<PageResponse<SessionCoachOption>> {
    const response = await javaApi.get<PageResponse<SessionCoachOption>>(
      `/courses/${courseId}/eligible-coaches`,
      { params },
    );
    return response.data;
  },
  async create(request: SessionCreateRequest): Promise<SessionResponse> {
    const response = await javaApi.post<SessionResponse>('/class-sessions', request);
    return response.data;
  },
  async update(sessionId: string, request: SessionUpdateRequest): Promise<SessionResponse> {
    const response = await javaApi.put<SessionResponse>(`/class-sessions/${sessionId}`, request);
    return response.data;
  },
  async reopenAttendance(sessionId: string, request: ReopenAttendanceRequest): Promise<SessionResponse> {
    const response = await javaApi.post<SessionResponse>(
      `/class-sessions/${sessionId}/attendance-reopen`,
      request,
    );
    return response.data;
  },
  async cancel(sessionId: string): Promise<void> {
    await javaApi.put(`/class-sessions/${sessionId}`, { status: "CANCELLED" });
  },
  async remove(sessionId: string): Promise<void> {
    await javaApi.delete(`/class-sessions/${sessionId}`);
  },
};
