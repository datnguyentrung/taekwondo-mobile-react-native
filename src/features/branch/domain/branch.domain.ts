import { normalizeVietnameseSearch } from '@/shared/utils/string';
import type { BranchCreateRequest, BranchSimpleResponse } from '../api/branch.dto';
import type { BranchLocation, BranchStatus } from '../constants/branch.constants';

export interface BranchFormValues {
  name: string;
  address: string;
  hotline: string;
  openedDate: string;
  branchLocation: BranchLocation;
  status: BranchStatus;
}

export type BranchFilterStatus = 'ALL' | BranchStatus;

const YMD_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Filters branches by status and case-insensitive Vietnamese search across name, address, and hotline.
 */
export function filterBranches(
  branches: readonly BranchSimpleResponse[],
  search: string,
  status: BranchFilterStatus = 'ALL',
): BranchSimpleResponse[] {
  const normalizedQuery = normalizeVietnameseSearch(search);

  return branches.filter((branch) => {
    if (status !== 'ALL' && branch.status !== status) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      normalizeVietnameseSearch(branch.name).includes(normalizedQuery) ||
      normalizeVietnameseSearch(branch.address).includes(normalizedQuery) ||
      normalizeVietnameseSearch(branch.hotline).includes(normalizedQuery)
    );
  });
}

/**
 * Validates branch create/update form values and produces the API payload when valid.
 */
export function validateBranchForm(values: BranchFormValues):
  | { valid: true; request: BranchCreateRequest }
  | { valid: false; error: string } {
  const name = values.name.trim();
  const address = values.address.trim();
  const hotline = values.hotline.trim();
  const openedDate = values.openedDate.trim();

  if (!name) {
    return { valid: false, error: 'Vui lòng nhập tên cơ sở.' };
  }
  if (!address) {
    return { valid: false, error: 'Vui lòng nhập địa chỉ cơ sở.' };
  }
  if (!hotline) {
    return { valid: false, error: 'Vui lòng nhập số hotline.' };
  }
  if (!YMD_DATE_REGEX.test(openedDate)) {
    return { valid: false, error: 'Ngày khai trương phải theo định dạng YYYY-MM-DD.' };
  }

  return {
    valid: true,
    request: {
      name,
      address,
      hotline,
      openedDate,
      branchLocation: values.branchLocation,
      status: values.status,
    },
  };
}

/**
 * Formats an ISO YYYY-MM-DD date string into DD/MM/YYYY for Vietnamese display.
 */
export function formatBranchOpenedDate(date?: string | null): string {
  if (!date) return 'Chưa cập nhật';
  const [year, month, day] = date.split('-');
  return year && month && day ? `${day}/${month}/${year}` : date;
}

/**
 * Maps a branch status to an AdminChip semantic tone.
 */
export function getBranchStatusTone(
  status: BranchStatus,
): 'success' | 'warning' | 'danger' {
  switch (status) {
    case 'OPERATING':
      return 'success';
    case 'MAINTENANCE':
      return 'warning';
    case 'CLOSED':
      return 'danger';
  }
}
