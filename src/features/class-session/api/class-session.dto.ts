import type { BranchSimpleResponse } from '@/features/branch/api/branch.dto';
import type { CourseResponse, CourseSimpleResponse } from '@/features/course/api/course.dto';
import type { PersonSimpleResponse } from '@/features/person/domain/person.types';
import type { SessionStatus } from '../constants/class-session.constants';
import type { CourseLevel } from '@/features/course/constants/course.constants';

export interface SessionCreateRequest {
  courseId: string;
  courseScheduleId?: string | null;
  branchId?: number | null;
  sessionDate: string;
  status: SessionStatus;
  startTime: string;
  endTime: string;
  note: string;
  studentEnrollmentIds?: string[];
  coachPersonIds?: string[];
}

export interface SessionScheduleOption {
  courseScheduleId: string;
  weekday: number | null;
  startTime: string | null;
  endTime: string | null;
  branchName: string | null;
}

export interface SessionCoachOption {
  personId: string;
  fullName: string;
  personCode: string | null;
  assignmentType: string | null;
}

export interface SessionStudentOption {
  studentEnrollmentId: string;
  personId: string;
  fullName: string;
  personCode: string | null;
  enrollmentStatus: string | null;
  faceImagePath?: string | null;
}

export interface SessionCreationContextResponse {
  courseId: string;
  courseName: string;
  courseSchedules: SessionScheduleOption[];
  coaches: SessionCoachOption[];
  activeStudentEnrollments: SessionStudentOption[];
  summary: {
    coachCount: number;
    activeStudentCount: number;
  };
  permissions: {
    canCreateSession: boolean;
    canCustomizeCoaches: boolean;
    canCustomizeStudents: boolean;
  };
}

export type SessionUpdateRequest = SessionCreateRequest;

export interface ReopenAttendanceRequest {
  attendanceReopenedUntil: string;
}

export interface ClassSessionCapabilities {
  canTakeAttendance: boolean;
  canEdit: boolean;
  canCancel: boolean;
  canDelete: boolean;
  canReopenAttendance: boolean;
  canRequestLeave: boolean;
}

export interface ClassSessionCalendarCapabilities {
  canTakeAttendance: boolean;
  canRequestLeave: boolean;
  canNotify: boolean;
}

export interface SessionResponse {
  classSessionId: string;
  course: CourseResponse;
  scheduleLevel: CourseLevel;
  sessionDate: string;
  status: SessionStatus;
  attendanceClosed: boolean;
  attendanceReopenedUntil: string | null;
  hasOperationalRecords?: boolean;
  hasDependentData?: boolean;
  capabilities?: ClassSessionCapabilities;
  startTime: string;
  endTime: string;
  note: string | null;
  primaryCoach?: PersonSimpleResponse | null;
  learningProgress?: {
    scheduled: number;
    active: number;
    completed: number;
    terminated: number;
    cancelled: number;
    postponed: number;
    total: number;
  } | null;
}

export interface SessionSimpleResponse {
  classSessionId: string;
  course: CourseSimpleResponse;
  scheduleLevel: CourseLevel;
  sessionDate: string;
  status: SessionStatus;
  attendanceClosed: boolean;
  attendanceReopenedUntil: string | null;
  startTime: string;
  endTime: string;
  primaryCoach?: PersonSimpleResponse | null;
}

export interface ClassSessionCalendarResponse {
  participationStatus?: 'EXPECTED' | 'EXCUSED' | 'CANCELLED';
  participationSource?: string;
  leaveRequestId?: string | null;
  relatedSessionId?: string | null;
  classSessionId: string;
  courseId: string;
  branch?: BranchSimpleResponse | null;
  courseName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  status: SessionStatus;
  attendanceClosed: boolean;
  capabilities?: ClassSessionCalendarCapabilities;
  primaryCoach?: PersonSimpleResponse | null;
}

export interface ClassSessionCalendarParams {
  fromDate: string;
  toDate: string;
}

export interface ClassSessionFilterParams {
  courseId?: string;
  page?: number;
  size?: number;
  sort?: string | string[];
}
