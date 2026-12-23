import { javaApi } from "@/infrastructure/http/httpClient";
import type { PageResponse } from "@/infrastructure/http/pagination.types";

import type {
  CourseCreateRequest,
  CourseListParams,
  CourseResponse,
  CourseSimpleResponse,
  CourseScheduleResponse,
  CourseScheduleUpsertRequest,
  CourseScheduleUpdateRequest,
  CourseScheduleTypeChangePolicy,
  CourseScheduleLinkResponse,
  CourseScheduleLinkCreateRequest,
  CourseScheduleLinkDeleteRequest,
  CourseScheduleLinkUpdateRequest,
  CourseScheduleSimpleResponse,
  CourseUpdateRequest,
} from "./course.dto";

export const courseApi = {
  async list(params?: CourseListParams, options?: { signal?: AbortSignal }): Promise<PageResponse<CourseSimpleResponse>> {
    const response = await javaApi.get<PageResponse<CourseSimpleResponse>>(
      "/courses",
      { params, signal: options?.signal },
    );
    return response.data;
  },
  async get(courseId: string): Promise<CourseResponse> {
    const response = await javaApi.get<CourseResponse>(`/courses/${courseId}`);
    return response.data;
  },
  async create(
    request: CourseCreateRequest,
    options?: { signal?: AbortSignal },
  ): Promise<CourseResponse> {
    const response = await javaApi.post<CourseResponse>("/courses", request, {
      signal: options?.signal,
    });
    return response.data;
  },
  async update(
    courseId: string,
    request: CourseUpdateRequest,
    options?: { signal?: AbortSignal },
  ): Promise<CourseResponse> {
    const response = await javaApi.put<CourseResponse>(
      `/courses/${courseId}`,
      request,
      { signal: options?.signal },
    );
    return response.data;
  },
  async addSchedule(
    courseId: string,
    request: CourseScheduleUpsertRequest,
  ): Promise<CourseScheduleResponse> {
    const response = await javaApi.post<CourseScheduleResponse>(
      "/course-schedules",
      { courseId, ...request },
    );
    return response.data;
  },
  async updateSchedule(
    courseScheduleId: string,
    request: CourseScheduleUpdateRequest,
    options?: { signal?: AbortSignal },
  ): Promise<CourseScheduleResponse> {
    const response = await javaApi.put<CourseScheduleResponse>(
      `/course-schedules/${courseScheduleId}`,
      request,
      { signal: options?.signal },
    );
    return response.data;
  },
  async typeChangePolicy(courseScheduleId: string, signal?: AbortSignal): Promise<CourseScheduleTypeChangePolicy> {
    return (await javaApi.get<CourseScheduleTypeChangePolicy>(`/course-schedules/${courseScheduleId}/type-change-policy`, { signal })).data;
  },
  async removeSchedule(
    courseScheduleId: string,
    options?: { signal?: AbortSignal },
  ): Promise<void> {
    await javaApi.delete(`/course-schedules/${courseScheduleId}`, {
      signal: options?.signal,
    });
  },
  async remove(
    courseId: string,
    options?: { signal?: AbortSignal },
  ): Promise<void> {
    await javaApi.delete(`/courses/${courseId}`, { signal: options?.signal });
  },
  async listAllSchedules(
    params?: { page?: number; size?: number; sort?: string | string[] },
    options?: { signal?: AbortSignal },
  ): Promise<PageResponse<CourseScheduleSimpleResponse>> {
    const response = await javaApi.get<PageResponse<CourseScheduleSimpleResponse>>(
      "/course-schedules",
      { params, signal: options?.signal },
    );
    return response.data;
  },
  async listLinkedSchedules(
    courseId: string,
    options?: { signal?: AbortSignal },
  ): Promise<CourseScheduleLinkResponse[]> {
    const response = await javaApi.get<CourseScheduleLinkResponse[]>(
      `/courses/${courseId}/linked-schedules`,
      { signal: options?.signal },
    );
    return response.data;
  },
  async linkSchedule(
    courseId: string,
    request: CourseScheduleLinkCreateRequest,
    options?: { signal?: AbortSignal },
  ): Promise<CourseScheduleLinkResponse[]> {
    const response = await javaApi.post<CourseScheduleLinkResponse[]>(
      `/courses/${courseId}/linked-schedules`,
      request,
      { signal: options?.signal },
    );
    return response.data;
  },
  async updateLinkedSchedule(
    courseId: string,
    linkId: string,
    request: CourseScheduleLinkUpdateRequest,
    options?: { signal?: AbortSignal },
  ): Promise<CourseScheduleLinkResponse> {
    const response = await javaApi.put<CourseScheduleLinkResponse>(
      `/courses/${courseId}/linked-schedules/${linkId}`,
      request,
      { signal: options?.signal },
    );
    return response.data;
  },
  async removeLinkedSchedule(
    courseId: string,
    linkId: string,
    options?: { signal?: AbortSignal },
  ): Promise<void> {
    await javaApi.delete(`/courses/${courseId}/linked-schedules/${linkId}`, {
      signal: options?.signal,
    });
  },
  async removeLinkedSchedules(
    courseId: string,
    request: CourseScheduleLinkDeleteRequest,
    options?: { signal?: AbortSignal },
  ): Promise<void> {
    await javaApi.delete(`/courses/${courseId}/linked-schedules`, {
      data: request,
      signal: options?.signal,
    });
  },
};
