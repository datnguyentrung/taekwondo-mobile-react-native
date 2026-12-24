import type { BranchLocation } from '@/contract/java-enums';

export type { BranchLocation };

export const BranchLocationValues = ['INDOOR', 'OUTDOOR', 'ONLINE'] as const satisfies readonly BranchLocation[];

export const BranchLocationLabel: Record<BranchLocation, string> = {
  INDOOR: 'Trong nhà',
  OUTDOOR: 'Ngoài trời',
  ONLINE: 'Trực tuyến',
};

export function getBranchLocationLabel(
  location?: string | null,
  fallback = 'Chưa cập nhật địa điểm',
): string {
  if (!location) return fallback;
  return (BranchLocationLabel as Record<string, string>)[location] ?? location;
}

export type BranchStatus = 'OPERATING' | 'CLOSED' | 'MAINTENANCE';

export const BranchStatusValues = ['OPERATING', 'CLOSED', 'MAINTENANCE'] as const satisfies readonly BranchStatus[];

export const BranchStatusLabel: Record<BranchStatus, string> = {
  OPERATING: 'Đang hoạt động',
  CLOSED: 'Đã đóng cửa',
  MAINTENANCE: 'Đang bảo trì',
};
