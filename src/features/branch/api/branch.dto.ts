import type { BranchLocation, BranchStatus } from '../constants/branch.constants';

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
