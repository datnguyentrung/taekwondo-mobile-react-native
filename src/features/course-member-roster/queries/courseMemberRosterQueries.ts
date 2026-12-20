import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { invalidateEntity } from '@/infrastructure/query/invalidateEntity';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';
import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';

import { courseStaffAssignmentApi } from "@/features/course-staff-assignment/api/courseStaffAssignmentApi";
import type {
  CourseStaffAssignmentCreateRequest,
  CourseStaffAssignmentSimpleResponse,
} from "@/features/course-staff-assignment/api/course-staff-assignment.dto";
import { courseCatalogKeys } from "@/features/course/queries/courseCatalogQueries";
import { personApi } from "@/features/person/api/personApi";
import { studentEnrollmentApi } from "@/features/student-enrollment/api/studentEnrollmentApi";
import { useInfinitePageQuery } from "@/infrastructure/query/useInfinitePageQuery";

import {
  courseMemberConfig,
  groupStaffAssignments,
  type CourseMemberKind,
} from "../domain/courseMemberRoster";

export const courseMemberRosterKeys = {
  all: ["course-member-roster"] as const,
  list: (courseId: string, memberKind: CourseMemberKind, search: string) =>
    [...courseMemberRosterKeys.all, courseId, memberKind, search] as const,
};

export function getLocalDate() {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date()).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function useCourseStudents(courseId: string) {
  return useCachedQuery({
    persistence: useQueryPersistence('STANDARD', 'person'),
    queryKey: ['student-enrollments', 'course-students', courseId],
    queryFn: ({ signal }) => studentEnrollmentApi.getStudentsByCourse(courseId, { signal }),
    enabled: Boolean(courseId),
  });
}

export function useCourseStaffRoster(
  courseId: string,
  memberKind: Exclude<CourseMemberKind, 'students'>,
  search: string,
) {
  const effectiveOn = getLocalDate();
  const query = useInfinitePageQuery<CourseStaffAssignmentSimpleResponse>({
    persistence: useQueryPersistence('STANDARD', 'person', Boolean(search)),
    queryKey: courseMemberRosterKeys.list(courseId, memberKind, search),
    fetchPage: ({ page, size, signal }) => courseStaffAssignmentApi.list({
      courseId,
      assignmentTypes: courseMemberConfig[memberKind].assignmentTypes,
      effectiveOn,
      search: search || undefined,
      page, size, sort: 'staffPerson.fullName,asc',
    }, { signal }),
    getItemId: (item) => item.courseStaffAssignmentId,
  });
  return { ...query, members: groupStaffAssignments(query.items) };
}

export function useStaffCandidates(search: string, enabled: boolean) {
  return useQuery({
    queryKey: ["course-member-roster", "staff-candidates", search],
    queryFn: () => personApi.list({
      search: search || undefined,
      status: "ACTIVE",
      isStudent: false,
      page: 0,
      size: 100,
      sort: "fullName,asc",
    }),
    enabled,
  });
}

export function useCreateCourseStaffAssignment(courseId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      request,
      signal,
    }: {
      request: CourseStaffAssignmentCreateRequest;
      signal?: AbortSignal;
    }) => courseStaffAssignmentApi.create(request, { signal }),
    onSuccess: async () => {
      await Promise.all([
        invalidateEntity(queryClient, courseMemberRosterKeys.all),
        invalidateEntity(queryClient, courseCatalogKeys.detail(courseId)),
      ]);
    },
  });
}
