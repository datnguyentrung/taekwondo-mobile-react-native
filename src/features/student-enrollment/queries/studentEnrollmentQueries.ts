import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Permission, useCan } from "@/features/authorization";
import { invalidateEntity } from '@/infrastructure/query/invalidateEntity';
import { useCachedQuery } from '@/infrastructure/query/persistedQuery';
import { useQueryPersistence } from '@/features/authentication/hooks/useQueryPersistence';
import { useInfinitePageQuery } from "@/infrastructure/query/useInfinitePageQuery";

import type { StudentEnrollmentResponse } from "../api/student-enrollment.dto";
import { studentEnrollmentApi } from "../api/studentEnrollmentApi";
import { courseStaffAssignmentApi } from "@/features/course-staff-assignment/api/courseStaffAssignmentApi";

const FROM = "2000-01-01";
const TO = "2100-12-31";

export function useStudentCourseOverview(
  courseId?: string,
  personId?: string,
  month?: string,
) {
  const canRead = useCan(Permission.STUDENT_ENROLLMENT_READ);
  return useQuery({
    queryKey: ["student-enrollments", "course-overview", courseId ?? "", personId ?? "", month ?? "current"],
    enabled: Boolean(courseId) && Boolean(personId) && canRead,
    staleTime: 0,
    gcTime: 0,
    queryFn: ({ signal }) =>
      studentEnrollmentApi.getCourseOverview(
        courseId!,
        personId!,
        month ? { month } : undefined,
        { signal },
      ),
  });
}

export function useStudentEnrollmentDetail(enrollmentId?: string) {
  const canRead = useCan(Permission.STUDENT_ENROLLMENT_READ);
  const persistence = useQueryPersistence('STANDARD', 'person');
  const scopeKey = persistence.scope.personCacheScope ?? persistence.scope.scopeKey ?? 'anon';
  return useCachedQuery<StudentEnrollmentResponse>({
    persistence,
    queryKey: ["student-enrollments", "detail", enrollmentId ?? "", scopeKey],
    enabled: Boolean(enrollmentId) && canRead,
    queryFn: () => studentEnrollmentApi.get(enrollmentId!),
  });
}

export function useStudentEnrollments(personId?: string) {
  const canRead = useCan(Permission.STUDENT_ENROLLMENT_READ);
  const query = useInfinitePageQuery({
    persistence: useQueryPersistence('STANDARD', 'person'),
    queryKey: ["student-enrollments", "by-person", personId ?? ""],
    enabled: Boolean(personId) && canRead,
    fetchPage: ({ page, size, signal }) =>
      studentEnrollmentApi.list({ from: FROM, to: TO, studentPersonId: personId, page, size, sort: "startDate,desc" }, { signal }),
    getItemId: (item) => item.studentEnrollmentId,
  });
  return query;
}

export function useCoachAssignments(personId?: string) {
  const canRead = useCan(Permission.COURSE_STAFF_ASSIGNMENT_READ);
  const query = useInfinitePageQuery({
    persistence: useQueryPersistence('STANDARD', 'person'),
    queryKey: ["course-staff-assignments", "by-person", personId ?? ""],
    enabled: Boolean(personId) && canRead,
    fetchPage: ({ page, size, signal }) => courseStaffAssignmentApi.list({ staffPersonId: personId, page, size, sort: "startDate,desc" }, { signal }),
    getItemId: (item) => item.courseStaffAssignmentId,
  });
  return query;
}

export function useCancelStudentEnrollmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enrollmentId: string) => studentEnrollmentApi.remove(enrollmentId),
    onSuccess: async () => {
      await Promise.all([
        invalidateEntity(queryClient, ["student-enrollments"]),
        invalidateEntity(queryClient, ["courses"]),
      ]);
    },
  });
}
