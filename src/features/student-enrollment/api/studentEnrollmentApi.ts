import { javaApi } from '@/infrastructure/http/httpClient';
import type { PersonBriefResponse } from '@/features/person/api/person.dto';
import type { PageResponse } from '@/infrastructure/http/pagination.types';

import type {
  StudentCourseOverviewResponse,
  StudentEnrollmentCreateRequest,
  StudentEnrollmentListParams,
  StudentEnrollmentResponse,
  StudentEnrollmentSimpleResponse,
  StudentEnrollmentUpdateRequest,
} from './student-enrollment.dto';

export const studentEnrollmentApi = {
  async getStudentsByCourse(courseId: string, options?: { signal?: AbortSignal }): Promise<PersonBriefResponse[]> {
    const response = await javaApi.get<PersonBriefResponse[]>(
      `/student-enrollments/course/${courseId}/students`, { signal: options?.signal },
    );
    return response.data;
  },
  async getCourseOverview(
    courseId: string,
    personId: string,
    params?: { month?: string },
    options?: { signal?: AbortSignal },
  ): Promise<StudentCourseOverviewResponse> {
    const response = await javaApi.get<StudentCourseOverviewResponse>(
      `/student-enrollments/course/${courseId}/students/${personId}/overview`,
      { params: params?.month ? { month: params.month } : undefined, signal: options?.signal },
    );
    return response.data;
  },
  async list(params?: StudentEnrollmentListParams, options?: { signal?: AbortSignal }): Promise<PageResponse<StudentEnrollmentSimpleResponse>> {
    const response = await javaApi.get<PageResponse<StudentEnrollmentSimpleResponse>>('/student-enrollments', { params, signal: options?.signal });
    return response.data;
  },
  async get(enrollmentId: string): Promise<StudentEnrollmentResponse> {
    const response = await javaApi.get<StudentEnrollmentResponse>(`/student-enrollments/${enrollmentId}`);
    return response.data;
  },
  async create(request: StudentEnrollmentCreateRequest): Promise<unknown[]> {
    const response = await javaApi.post<unknown[]>('/student-enrollments', request);
    return response.data;
  },
  async update(enrollmentId: string, request: StudentEnrollmentUpdateRequest): Promise<string> {
    const response = await javaApi.put<string>(`/student-enrollments/${enrollmentId}`, request);
    return response.data;
  },
  async remove(enrollmentId: string): Promise<void> {
    await javaApi.delete(`/student-enrollments/${enrollmentId}`);
  },
  async getByStudent(studentCode: string): Promise<StudentEnrollmentSimpleResponse[]> {
    const response = await javaApi.get<StudentEnrollmentSimpleResponse[]>(`/student-enrollments/student/${studentCode}`);
    return response.data;
  },
  async getDetailedByStudent(studentCode: string): Promise<StudentEnrollmentResponse[]> {
    const response = await javaApi.get<StudentEnrollmentResponse[]>(`/student-enrollments/student/${studentCode}/detailed`);
    return response.data;
  },
};
