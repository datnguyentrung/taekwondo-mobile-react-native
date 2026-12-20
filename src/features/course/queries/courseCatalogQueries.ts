import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { invalidateEntity } from '@/infrastructure/query/invalidateEntity';
import { deleteQueryCacheByQueryKey } from '@/infrastructure/query/queryCacheStore';
import { Permission, useCan } from '@/features/authorization';
import { useCallback, useMemo } from "react";
import { useQueryCacheScope } from "@/features/authentication/hooks/useQueryCacheScope";
import { useCachedQuery } from "@/infrastructure/query/persistedQuery";
import { useInfinitePageQuery } from "@/infrastructure/query/useInfinitePageQuery";

import { courseApi } from "../api/courseApi";
import type { CourseCreateRequest, CourseResponse, CourseScheduleResponse, CourseScheduleUpsertRequest, CourseScheduleUpdateRequest, CourseUpdateRequest } from "../api/course.dto";
import { branchApi } from "@/features/branch/api/branchApi";
import { mapCourseApiToView } from "../domain/course.mappers";
import type { CourseCatalogTab } from "../domain/course.types";

export const courseCatalogKeys = {
  all: ["courses"] as const,
  list: () => [...courseCatalogKeys.all, "list"] as const,
  detail: (courseId: string) => [...courseCatalogKeys.all, courseId] as const,
};

export function useCourseCatalog(
  tabOrTabs: CourseCatalogTab | readonly CourseCatalogTab[],
  search: string,
  enabled = true,
) {
  const queryClient = useQueryClient();
  const cacheScope = useQueryCacheScope();
  const { scopeKey } = cacheScope;
  const tabs = useMemo(
    () => (Array.isArray(tabOrTabs) ? tabOrTabs : [tabOrTabs]) as readonly CourseCatalogTab[],
    [tabOrTabs],
  );
  const singleTab = tabs.length === 1 ? tabs[0] : undefined;
  const status =
    singleTab === "registration"
      ? "OPEN"
      : singleTab === "active"
        ? "ACTIVE"
        : undefined;
  const normalizedSearch = search.trim();
  const canRead = useCan(Permission.COURSE_READ);
  const query = useInfinitePageQuery({
    queryKey: [
      ...courseCatalogKeys.list(),
      "infinite",
      scopeKey ?? "anon",
      { tabs, status, search: normalizedSearch || undefined },
    ],
    fetchPage: ({ page, size, signal }) =>
      courseApi.list(
        { page, size, status, search: normalizedSearch || undefined, sort: "name,asc" },
        { signal },
      ),
    getItemId: (course) => course.courseId,
    enabled: enabled && canRead,
    persistence: {
      policy: "STANDARD",
      scope: cacheScope,
      level: "person",
      disabled: Boolean(normalizedSearch),
    },
  });
  const courses = useMemo(() => {
    const rawList = query.items.map((item) => mapCourseApiToView(item));
    return rawList.filter((course) => tabs.includes(course.catalogStatus));
  }, [query.items, tabs]);
  const registerCreatedCourse = useCallback(
    async (createdCourse: CourseResponse) => {
      queryClient.setQueryData(
        courseCatalogKeys.detail(createdCourse.courseId),
        createdCourse,
      );
      await invalidateEntity(queryClient, courseCatalogKeys.all);
    },
    [queryClient],
  );

  return { ...query, courses, registerCreatedCourse };
}

export function useCourseDetail(courseId?: string, enabled = true) {
  const scope = useQueryCacheScope();
  const canRead = useCan(Permission.COURSE_READ);
  return useCachedQuery({
    queryKey: courseCatalogKeys.detail(courseId ?? ""),
    queryFn: () => courseApi.get(courseId as string),
    enabled: enabled && canRead && Boolean(courseId),
    retry: false,
    persistence: { policy: "STANDARD", scope, level: "person" },
  });
}

export function useCourseCacheActions() {
  const queryClient = useQueryClient();
  return {
    registerCourse: async (course: CourseResponse) => {
      queryClient.setQueryData(courseCatalogKeys.detail(course.courseId), course);
      await invalidateEntity(queryClient, courseCatalogKeys.all);
    },
  };
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, signal }: { courseId: string; signal?: AbortSignal }) =>
      courseApi.remove(courseId, { signal }),
    onSuccess: async () => {
      await invalidateEntity(queryClient, courseCatalogKeys.all);
    },
  });
}

export function useCourseCreateOptions(enabled: boolean) {
  return useQuery({
    queryKey: ["branches", "course-create-options"],
    queryFn: () => branchApi.list({ page: 0, size: 200, sort: "name,asc" }),
    enabled,
  });
}

export function useCreateCourse() {
  return useMutation({
    mutationFn: ({ request, signal }: { request: CourseCreateRequest; signal?: AbortSignal }) =>
      courseApi.create(request, { signal }),
  });
}

export function useUpdateCourse() {
  return useMutation({
    mutationFn: ({ courseId, request, signal }: {
      courseId: string;
      request: CourseUpdateRequest;
      signal?: AbortSignal;
    }) => courseApi.update(courseId, request, { signal }),
  });
}

export function useUpdateCourseSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseScheduleId, request, signal }: {
      courseId: string;
      courseScheduleId: string;
      request: CourseScheduleUpdateRequest;
      signal?: AbortSignal;
    }) => courseApi.updateSchedule(courseScheduleId, request, { signal }),
    onSuccess: async (schedule: CourseScheduleResponse, variables) => {
      const { courseId } = variables;
      queryClient.setQueryData<CourseResponse>(courseCatalogKeys.detail(courseId), (course) =>
        course ? {
          ...course,
          courseSchedules: schedule.courseScheduleId === variables.courseScheduleId
            ? course.courseSchedules.map((item) => item.courseScheduleId === schedule.courseScheduleId ? schedule : item)
            : [...course.courseSchedules.map((item) => item.courseScheduleId === variables.courseScheduleId
              ? { ...item, endDate: variables.request.effectiveFrom
                ? formatPreviousDate(variables.request.effectiveFrom) : item.endDate, successorScheduleId: schedule.courseScheduleId } : item), schedule],
        } : course,
      );
      await deleteQueryCacheByQueryKey(courseCatalogKeys.list());
      await Promise.all([
        invalidateEntity(queryClient, courseCatalogKeys.detail(courseId)),
        queryClient.invalidateQueries({
          queryKey: courseCatalogKeys.list(),
          refetchType: "none",
        }),
      ]);
      await Promise.all([
        ['training-plan-registration'], ['student-enrollments'], ['student-enrollment-schedules'],
        ['class-sessions'], ['course-schedule-type-change-policy'],
        ['enrollment-schedule-change-options'], ['student-session-bookings'],
      ].map((queryKey) => invalidateEntity(queryClient, queryKey)));
    },
  });
}

function formatPreviousDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function useCourseScheduleTypeChangePolicy(id?: string, enabled = false) {
  return useQuery({
    queryKey: ['course-schedule-type-change-policy', id],
    queryFn: ({ signal }) => courseApi.typeChangePolicy(id!, signal),
    enabled: enabled && Boolean(id),
    retry: false,
    gcTime: 0,
  });
}

export function useAddCourseSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, request }: {
      courseId: string;
      request: CourseScheduleUpsertRequest;
    }) => courseApi.addSchedule(courseId, request),
    onSuccess: async (schedule: CourseScheduleResponse, { courseId }) => {
      queryClient.setQueryData<CourseResponse>(courseCatalogKeys.detail(courseId), (course) =>
        course
          ? { ...course, courseSchedules: [...course.courseSchedules, schedule] }
          : course,
      );
      await deleteQueryCacheByQueryKey(courseCatalogKeys.list());
      await Promise.all([
        invalidateEntity(queryClient, courseCatalogKeys.detail(courseId)),
        queryClient.invalidateQueries({
          queryKey: courseCatalogKeys.list(),
          refetchType: "none",
        }),
      ]);
    },
  });
}

export function useDeleteCourseSchedule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ courseId, courseScheduleId, signal }: {
      courseId: string;
      courseScheduleId: string;
      signal?: AbortSignal;
    }) =>
      courseApi.removeSchedule(courseScheduleId, { signal }),
    onSuccess: async (_result, { courseId, courseScheduleId }) => {
      queryClient.setQueryData<CourseResponse>(courseCatalogKeys.detail(courseId), (course) =>
        course
          ? {
              ...course,
              courseSchedules: course.courseSchedules.filter(
                (schedule) => schedule.courseScheduleId !== courseScheduleId,
              ),
            }
          : course,
      );
      await invalidateEntity(queryClient, courseCatalogKeys.all);
    },
  });
}
