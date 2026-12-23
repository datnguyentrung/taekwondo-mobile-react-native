import type { SessionType } from "@/features/training-plan/constants/training-plan.constants";
import type {
  BranchResponse,
  BranchSimpleResponse,
} from "@/features/branch/api/branch.dto";
import type { PersonBriefResponse } from "@/features/person/domain/person.types";
import type { AssignmentType } from "@/features/course-staff-assignment/constants/course-staff-assignment.constants";
import type { CourseLevel, CourseStatus } from "../constants/course.constants";
import type { ScheduleStatus, Weekday } from "../constants/schedule.constants";

export interface CourseScheduleResponse {
  successorScheduleId?: string | null;
  sessionType?: SessionType;
  courseScheduleId: string;
  courseId?: string;
  branch: BranchResponse;
  weekday: Weekday;
  startTime: string;
  endTime: string;
  staffAssignments: CourseScheduleStaffAssignmentResponse[];
  startDate: string;
  endDate: string | null;
  status: ScheduleStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CourseScheduleStaffAssignmentResponse {
  courseStaffAssignmentId: string;
  staffPerson: PersonBriefResponse;
  assignmentType: AssignmentType;
}

export interface CourseScheduleSimpleResponse {
  successorScheduleId?: string | null;
  sessionType?: SessionType;
  courseScheduleId: string;
  course?: CourseBriefResponse;
  branch: BranchSimpleResponse;
  weekday: Weekday;
  startTime: string;
  endTime: string;
  startDate: string;
  endDate: string | null;
  status: ScheduleStatus;
  learningProgress?: LearningProgress | null;
}

export interface CourseScheduleUpsertRequest {
  branchId: number;
  weekday: Weekday;
  startTime: string;
  endTime: string;
  startDate: string;
  endDate: string | null;
  status: ScheduleStatus;
  sessionType: SessionType;
}

export interface CourseScheduleUpdateRequest extends CourseScheduleUpsertRequest {
  effectiveFrom?: string;
}

export interface CourseScheduleTypeChangePolicy {
  requiresEffectiveDate: boolean;
  enrollmentCount: number;
  bookingCount: number;
  suggestedEffectiveFrom: string;
}

export interface CourseCreateRequest {
  courseSchedules: CourseScheduleUpsertRequest[];
  name: string;
  level: CourseLevel;
  capacity: number;
  status: CourseStatus;
}

export interface CourseUpdateRequest {
  name: string;
  level: CourseLevel;
  capacity: number;
  status: CourseStatus;
}

export interface CourseResponse {
  courseId: string;
  courseSchedules: CourseScheduleResponse[];
  name: string;
  level: CourseLevel;
  capacity: number;
  currentStudentCount: number;
  status: CourseStatus;
  classSessionGeneratedUntil: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CourseSimpleResponse {
  courseId: string;
  courseSchedules: CourseScheduleSimpleResponse[];
  name: string;
  level: CourseLevel;
  capacity: number;
  currentStudentCount: number;
  status: CourseStatus;
}

export interface CourseBriefResponse {
  courseId: string;
  name: string;
}

export interface LearningProgress {
  scheduled: number;
  active: number;
  completed: number;
  terminated: number;
  cancelled: number;
  postponed: number;
  total: number;
}

export interface CourseListParams {
  search?: string;
  status?: CourseStatus;
  page?: number;
  size?: number;
  sort?: string | string[];
}

export interface CourseScheduleLinkResponse {
  courseScheduleLinkId: string;
  courseId: string;
  courseSchedule: CourseScheduleSimpleResponse;
  sessionType: SessionType;
  status: ScheduleStatus;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CourseScheduleLinkCreateRequest {
  courseScheduleIds: string[];
  sessionType: SessionType;
  startDate?: string | null;
  endDate?: string | null;
}

export interface CourseScheduleLinkUpdateRequest {
  sessionType: SessionType;
  status: ScheduleStatus;
  startDate?: string | null;
  endDate?: string | null;
}

export interface CourseScheduleLinkDeleteRequest {
  linkIds: string[];
}
