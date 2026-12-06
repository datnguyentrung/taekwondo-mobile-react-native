import type { CourseScheduleResponse, CourseScheduleSimpleResponse } from '@/features/course/api/course.dto';
export type EnrollmentCourseScheduleSimple = CourseScheduleSimpleResponse;
export interface StudentEnrollmentScheduleSimpleResponse { studentEnrollmentScheduleId: string; studentEnrollmentId: string; courseSchedule: CourseScheduleSimpleResponse }
export interface StudentEnrollmentScheduleResponse { studentEnrollmentScheduleId: string; studentEnrollmentId: string; courseSchedule: CourseScheduleResponse }
