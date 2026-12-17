import type { CourseResponse, CourseSimpleResponse } from '@/features/course/api/course.dto';
import type { PersonSimpleResponse } from '@/features/person/domain/person.types';
import type { SessionStatus } from '../constants/class-session.constants';
import type { CourseLevel } from '@/features/course/constants/course.constants';

export interface SessionCreateRequest {
  courseId: string;
  sessionDate: string;
  status: SessionStatus;
  startTime: string;
  endTime: string;
  note: string;
}

export type SessionUpdateRequest = SessionCreateRequest;

export interface ReopenAttendanceRequest {
  attendanceReopenedUntil: string;
}

export interface SessionResponse {
  classSessionId: string;
  course: CourseResponse;
  scheduleLevel: CourseLevel;
  sessionDate: string;
  status: SessionStatus;
  attendanceClosed: boolean;
  attendanceReopenedUntil: string | null;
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
  courseName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  status: SessionStatus;
  attendanceClosed: boolean;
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
