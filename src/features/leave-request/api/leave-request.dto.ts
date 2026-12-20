import type { SessionResponse, SessionSimpleResponse } from '@/features/class-session/api/class-session.dto';
import type { PersonResponse, PersonSimpleResponse } from '@/features/person/api/person.dto';
import type { UserSimpleResponse } from '@/features/user/api/user.dto';
import type { LeaveRequestPurpose, LeaveRequestStatus } from '../constants/leave-request.constants';

export interface LeaveRequestCreateRequest {
  personId: string;
  classSessionId: string;
  purpose: LeaveRequestPurpose;
  makeupClassSessionId?: string | null;
  acceptForfeit?: boolean;
  reason: string;
}

export interface StudentLeaveRequestCreateRequest {
  leaveBookingId: string;
  makeupClassSessionId: string;
  leaveContext: string;
}

export interface LeaveRequestReviewCommand {
  reviewNote?: string | null;
}

export interface MakeupOption {
  classSessionId: string;
  courseId: string;
  courseName: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  locationName?: string | null;
  sessionType: 'STANDARD' | 'REQUIRED' | string;
  remainingCapacity: number;
}

export interface MakeupOptionsResponse {
  studentEnrollmentId: string;
  courseId: string;
  courseName: string;
  trainingPlanLabel: string;
  durationMonths: number;
  leaveSessionType?: 'STANDARD' | 'REQUIRED' | string;
  options: MakeupOption[];
}

export interface LeaveRequestCapabilities {
  canApprove: boolean;
  canReject: boolean;
  canCancel: boolean;
}

export interface LeaveRequestResponse {
  leaveRequestId: string;
  person: PersonResponse;
  classSession: SessionResponse;
  makeupClassSession: SessionResponse | null;
  studentEnrollmentId: string | null;
  trainingPlanLabel: string | null;
  leaveLocationName?: string | null;
  leaveSessionType?: string | null;
  makeupLocationName?: string | null;
  makeupSessionType?: string | null;
  purpose: LeaveRequestPurpose;
  reason: string;
  acceptForfeit: boolean;
  status: LeaveRequestStatus;
  createdByUser: UserSimpleResponse | null;
  reviewedByUser: UserSimpleResponse | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
  capabilities?: LeaveRequestCapabilities;
}

export interface LeaveRequestSimpleResponse {
  leaveRequestId: string;
  person: PersonSimpleResponse;
  classSession: SessionSimpleResponse;
  makeupClassSession: SessionSimpleResponse | null;
  purpose: LeaveRequestPurpose;
  acceptForfeit: boolean;
  status: LeaveRequestStatus;
  reviewedAt: string | null;
  createdAt?: string | null;
  capabilities?: LeaveRequestCapabilities;
}

export interface LeaveRequestListParams {
  status?: LeaveRequestStatus;
  page?: number;
  size?: number;
  sort?: string | string[];
}

export interface LeaveRequestPendingCountResponse {
  pendingCount: number;
}
