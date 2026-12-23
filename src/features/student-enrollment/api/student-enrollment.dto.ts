import type { PersonResponse, PersonSimpleResponse } from '@/features/person/api/person.dto';
import type { StudentSummary } from '@/features/student/api/student-summary.dto';
import type { StudentEnrollmentStatus } from '../constants/student-enrollment.constants';

export interface StudentEnrollmentCreateRequest {
  studentPersonId: string;
  coursePurchaseId: string;
  courseScheduleIds: string[];
  startDate: string;
  endDate: string;
  status: StudentEnrollmentStatus;
}

export type StudentEnrollmentUpdateRequest = StudentEnrollmentCreateRequest;

export interface StudentEnrollmentResponse {
  studentEnrollmentId: string;
  studentPerson: PersonResponse;
  coursePurchaseId: string;
  courseSchedules: import('@/features/course/api/course.dto').CourseScheduleResponse[];
  startDate: string;
  endDate: string;
  status: StudentEnrollmentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StudentEnrollmentSimpleResponse {
  studentEnrollmentId: string;
  studentPerson: PersonSimpleResponse;
  coursePurchaseId: string;
  courseSchedules: import('@/features/course/api/course.dto').CourseScheduleSimpleResponse[];
  startDate: string;
  endDate: string;
  status: StudentEnrollmentStatus;
}

export interface StudentEnrollmentListParams {
  from: string;
  to: string;
  courseId?: string;
  studentPersonId?: string;
  status?: StudentEnrollmentStatus;
  search?: string;
  page?: number;
  size?: number;
  sort?: string | string[];
}

export interface EnrolledStudentItem {
  enrollmentId: string;
  studentSummary: StudentSummary;
  joinDate: string;
  status: StudentEnrollmentStatus;
}

export interface EnrollmentHistoryItem {
  scheduleId: string;
  joinDate: string;
  leaveDate: string | null;
}

export interface StudentCourseOverviewStudent {
  personId: string;
  fullName: string;
  gender: boolean | null;
  personCode: string | null;
  currentBelt: string | null;
  status: string | null;
  avatarUrl: string | null;
}

export interface StudentCourseOverviewCourse {
  courseId: string;
  name: string;
  level: string | null;
  status: string | null;
}

export interface StudentCourseOverviewSchedule {
  courseScheduleId: string;
  branchId: number | null;
  branchName: string | null;
  branchAddress: string | null;
  weekday: string;
  startTime: string;
  endTime: string;
  sessionType: string | null;
  scheduleStatus: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
}

export interface StudentCourseOverviewPackage {
  studentEnrollmentId: string;
  coursePurchaseId: string | null;
  trainingPlanId: string | null;
  packageLabel: string;
  durationMonths: number | null;
  includedSessionCount: number | null;
  requiredSessionsPerWeek: number | null;
  standardSessionsPerWeek: number | null;
  status: StudentEnrollmentStatus;
  startDate: string;
  endDate: string;
  schedules: StudentCourseOverviewSchedule[];
}

export interface StudentCourseOverviewAttendanceStats {
  month: string;
  totalRecords: number;
  presentCount: number;
  absentCount: number;
  excusedCount: number;
  makeupCount: number;
  lateCount: number;
  attendanceRate: number;
}

export interface StudentCourseOverviewResponse {
  student: StudentCourseOverviewStudent;
  course: StudentCourseOverviewCourse;
  asOfDate: string;
  activePackages: StudentCourseOverviewPackage[];
  attendanceStats: StudentCourseOverviewAttendanceStats;
}
