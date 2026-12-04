import {
  filterBranches,
  formatBranchOpenedDate,
  getBranchStatusTone,
  validateBranchForm,
} from './branch.domain';
import type { BranchSimpleResponse } from '../api/branch.dto';

const SAMPLE_BRANCHES: BranchSimpleResponse[] = [
  {
    branchId: 1,
    name: 'Cơ sở Văn Quán',
    address: '123 Nguyễn Khuyến, Hà Đông',
    hotline: '0912345678',
    status: 'OPERATING',
  },
  {
    branchId: 2,
    name: 'Cơ sở Mỹ Đình',
    address: '45 Lê Đức Thọ, Nam Từ Liêm',
    hotline: '0987654321',
    status: 'MAINTENANCE',
  },
];

describe('branch.domain', () => {
  it('filters branches by search across name, address, hotline and by status', () => {
    expect(filterBranches(SAMPLE_BRANCHES, '')).toHaveLength(2);
    expect(filterBranches(SAMPLE_BRANCHES, 'văn quán')).toEqual([SAMPLE_BRANCHES[0]]);
    expect(filterBranches(SAMPLE_BRANCHES, 'lê đức thọ')).toEqual([SAMPLE_BRANCHES[1]]);
    expect(filterBranches(SAMPLE_BRANCHES, '0987654321')).toEqual([SAMPLE_BRANCHES[1]]);
    expect(filterBranches(SAMPLE_BRANCHES, '', 'MAINTENANCE')).toEqual([SAMPLE_BRANCHES[1]]);
    expect(filterBranches(SAMPLE_BRANCHES, 'văn quán', 'CLOSED')).toEqual([]);
  });

  it('validates branch form values and trims request fields', () => {
    expect(
      validateBranchForm({
        name: '  ',
        address: '123',
        hotline: '0912',
        openedDate: '2026-01-01',
        branchLocation: 'INDOOR',
        status: 'OPERATING',
      }),
    ).toEqual({ valid: false, error: 'Vui lòng nhập tên cơ sở.' });

    expect(
      validateBranchForm({
        name: 'Cơ sở A',
        address: 'Địa chỉ A',
        hotline: '0912345678',
        openedDate: '01/01/2026',
        branchLocation: 'INDOOR',
        status: 'OPERATING',
      }),
    ).toEqual({ valid: false, error: 'Ngày khai trương phải theo định dạng YYYY-MM-DD.' });

    expect(
      validateBranchForm({
        name: ' Cơ sở A ',
        address: ' Địa chỉ A ',
        hotline: ' 0912345678 ',
        openedDate: '2026-01-15',
        branchLocation: 'OUTDOOR',
        status: 'OPERATING',
      }),
    ).toEqual({
      valid: true,
      request: {
        name: 'Cơ sở A',
        address: 'Địa chỉ A',
        hotline: '0912345678',
        openedDate: '2026-01-15',
        branchLocation: 'OUTDOOR',
        status: 'OPERATING',
      },
    });
  });

  it('formats openedDate and maps status tone', () => {
    expect(formatBranchOpenedDate('2026-01-15')).toBe('15/01/2026');
    expect(formatBranchOpenedDate(null)).toBe('Chưa cập nhật');
    expect(getBranchStatusTone('OPERATING')).toBe('success');
    expect(getBranchStatusTone('MAINTENANCE')).toBe('warning');
    expect(getBranchStatusTone('CLOSED')).toBe('danger');
  });
});
