import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useQueryCacheScope } from "@/features/authentication/hooks/useQueryCacheScope";
import { Permission, useCan } from "@/features/authorization";
import { invalidateEntity } from "@/infrastructure/query/invalidateEntity";
import { useCachedQuery } from "@/infrastructure/query/persistedQuery";

import type {
  CourseScheduleLinkCreateRequest,
  CourseScheduleLinkDeleteRequest,
  CourseScheduleLinkResponse,
  CourseScheduleLinkUpdateRequest,
} from "../api/course.dto";
import { courseApi } from "../api/courseApi";
import { courseCatalogKeys } from "./courseCatalogQueries";

export const courseScheduleLinkKeys = {
  all: ["course-schedule-links"] as const,
  byCourse: (courseId: string) => [...courseScheduleLinkKeys.all, courseId] as const,
  pool: (scopeKey: string) => [...courseScheduleLinkKeys.all, "pool", scopeKey] as const,
};

export function useCourseLinkedSchedules(courseId?: string, enabled = true) {
  const scope = useQueryCacheScope();
  const canRead = useCan(Permission.COURSE_READ);
  return useCachedQuery({
    queryKey: courseScheduleLinkKeys.byCourse(courseId ?? ""),
    queryFn: () => courseApi.listLinkedSchedules(courseId as string),
    enabled: enabled && canRead && Boolean(courseId),
    retry: false,
    persistence: { policy: "STANDARD", scope, level: "person" },
  });
}

export function useCourseSchedulePickerPool(enabled: boolean) {
  const { scopeKey } = useQueryCacheScope();
  const canRead = useCan(Permission.COURSE_READ);
  return useQuery({
    queryKey: courseScheduleLinkKeys.pool(scopeKey ?? "anon"),
    queryFn: ({ signal }) =>
      courseApi.listAllSchedules(
        { page: 0, size: 200, sort: "weekday,asc" },
        { signal },
      ),
    enabled: enabled && canRead,
    staleTime: 60_000,
  });
}

export function useCreateCourseScheduleLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      request,
      signal,
    }: {
      courseId: string;
      request: CourseScheduleLinkCreateRequest;
      signal?: AbortSignal;
    }) => courseApi.linkSchedule(courseId, request, { signal }),
    onSuccess: async (created: CourseScheduleLinkResponse[], variables) => {
      queryClient.setQueryData<CourseScheduleLinkResponse[]>(
        courseScheduleLinkKeys.byCourse(variables.courseId),
        (prev) => (prev ? [...prev, ...created] : created),
      );
      await Promise.all([
        invalidateEntity(queryClient, courseScheduleLinkKeys.byCourse(variables.courseId)),
        invalidateEntity(queryClient, courseCatalogKeys.detail(variables.courseId)),
        invalidateEntity(queryClient, ["training-plans"]),
      ]);
    },
  });
}

export function useUpdateCourseScheduleLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      linkId,
      request,
      signal,
    }: {
      courseId: string;
      linkId: string;
      request: CourseScheduleLinkUpdateRequest;
      signal?: AbortSignal;
    }) => courseApi.updateLinkedSchedule(courseId, linkId, request, { signal }),
    onSuccess: async (updated: CourseScheduleLinkResponse, variables) => {
      queryClient.setQueryData<CourseScheduleLinkResponse[]>(
        courseScheduleLinkKeys.byCourse(variables.courseId),
        (prev) =>
          prev
            ? prev.map((item) =>
                item.courseScheduleLinkId === updated.courseScheduleLinkId
                  ? updated
                  : item,
              )
            : [updated],
      );
      await Promise.all([
        invalidateEntity(queryClient, courseScheduleLinkKeys.byCourse(variables.courseId)),
        invalidateEntity(queryClient, courseCatalogKeys.detail(variables.courseId)),
        invalidateEntity(queryClient, ["training-plans"]),
      ]);
    },
  });
}

export function useDeleteCourseScheduleLink() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      linkId,
      signal,
    }: {
      courseId: string;
      linkId: string;
      signal?: AbortSignal;
    }) => courseApi.removeLinkedSchedule(courseId, linkId, { signal }),
    onSuccess: async (_, variables) => {
      queryClient.setQueryData<CourseScheduleLinkResponse[]>(
        courseScheduleLinkKeys.byCourse(variables.courseId),
        (prev) =>
          prev
            ? prev.filter((item) => item.courseScheduleLinkId !== variables.linkId)
            : [],
      );
      await Promise.all([
        invalidateEntity(queryClient, courseScheduleLinkKeys.byCourse(variables.courseId)),
        invalidateEntity(queryClient, courseCatalogKeys.detail(variables.courseId)),
        invalidateEntity(queryClient, ["training-plans"]),
      ]);
    },
  });
}

export function useDeleteCourseScheduleLinks() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      courseId,
      request,
      signal,
    }: {
      courseId: string;
      request: CourseScheduleLinkDeleteRequest;
      signal?: AbortSignal;
    }) => courseApi.removeLinkedSchedules(courseId, request, { signal }),
    onSuccess: async (_, variables) => {
      const removedIds = new Set(variables.request.linkIds);
      queryClient.setQueryData<CourseScheduleLinkResponse[]>(
        courseScheduleLinkKeys.byCourse(variables.courseId),
        (prev) =>
          prev
            ? prev.filter((item) => !removedIds.has(item.courseScheduleLinkId))
            : [],
      );
      await Promise.all([
        invalidateEntity(queryClient, courseScheduleLinkKeys.byCourse(variables.courseId)),
        invalidateEntity(queryClient, courseCatalogKeys.detail(variables.courseId)),
        invalidateEntity(queryClient, ["training-plans"]),
      ]);
    },
  });
}
