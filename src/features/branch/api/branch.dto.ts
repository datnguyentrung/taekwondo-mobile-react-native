import type { ScheduleStatus, Weekday } from '@/features/course/constants/schedule.constants';
import type { SessionType } from '@/features/training-plan/constants/training-plan.constants';
import type { BranchLocation, BranchStatus } from '../constants/branch.constants';

export interface BranchCourseScheduleItem {
  courseScheduleId: string;
  weekday: Weekday;
  startTime: string;
  endTime: string;
  startDate: string;
  endDate: string | null;
  status: ScheduleStatus;
  sessionType: SessionType;
}

export interface BranchCreateRequest {
  name: string;
  address: string;
  hotline: string;
  openedDate: string;
  branchLocation?: BranchLocation;
  status: BranchStatus;
}

export type BranchUpdateRequest = BranchCreateRequest;

export interface BranchResponse {
  branchId: number;
  name: string;
  address: string;
  hotline: string;
  openedDate: string;
  branchLocation?: BranchLocation;
  status: BranchStatus;
  courseSchedules?: BranchCourseScheduleItem[];
  createdAt: string;
  updatedAt: string;
}

export interface BranchSimpleResponse {
  branchId: number;
  name: string;
  address: string;
  hotline: string;
  branchLocation?: BranchLocation;
  status: BranchStatus;
}

export interface BranchListParams {
  page?: number;
  size?: number;
  sort?: string | string[];
}
