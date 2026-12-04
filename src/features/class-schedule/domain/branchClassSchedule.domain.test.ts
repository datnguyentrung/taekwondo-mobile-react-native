import {
  filterBranchClassSchedules,
  formatScheduleDuration,
  formatScheduleTime,
  getScheduleDurationMinutes,
  getWeekdayShortCode,
  sortBranchClassSchedules,
  validateClassScheduleForm,
} from './branchClassSchedule.domain';
import type { ClassScheduleResponse } from '../api/class-schedule.dto';

const SAMPLE_BRANCH = {
  branchId: 1,
  name: 'Cơ sở Văn Quán',
  address: 'Hà Đông',
  hotline: '0912345678',
  openedDate: '2025-01-01',
  status: 'OPERATING' as const,
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
};

const SAMPLE_SCHEDULES: ClassScheduleResponse[] = [
  {
    scheduleId: 's3',
    branch: SAMPLE_BRANCH,
    weekday: 'WEDNESDAY',
    location: 'OUTDOOR',
    status: 'INACTIVE',
    startTime: '18:00:00',
    endTime: '19:30:00',
  },
  {
    scheduleId: 's2',
    branch: SAMPLE_BRANCH,
    weekday: 'MONDAY',
    location: 'INDOOR',
    status: 'ACTIVE',
    startTime: '19:00:00',
    endTime: '20:30:00',
  },
  {
    scheduleId: 's1',
    branch: SAMPLE_BRANCH,
    weekday: 'MONDAY',
    location: 'INDOOR',
    status: 'ACTIVE',
    startTime: '17:30:00',
    endTime: '19:00:00',
  },
];

describe('branchClassSchedule.domain', () => {
  it('formats HH:mm:ss into HH:mm', () => {
    expect(formatScheduleTime('17:30:00')).toBe('17:30');
    expect(formatScheduleTime('17:30')).toBe('17:30');
    expect(formatScheduleTime(null)).toBe('');
  });

  it('sorts active schedules first, then by weekday and startTime', () => {
    const sorted = sortBranchClassSchedules(SAMPLE_SCHEDULES);
    expect(sorted.map((item) => item.scheduleId)).toEqual(['s1', 's2', 's3']);
  });

  it('maps weekday short codes and computes/formats durations', () => {
    expect(getWeekdayShortCode('WEDNESDAY')).toBe('T4');
    expect(getWeekdayShortCode('SUNDAY')).toBe('CN');
    expect(getWeekdayShortCode(null)).toBe('--');
    expect(getWeekdayShortCode('INVALID' as never)).toBe('--');

    expect(getScheduleDurationMinutes('18:00:00', '19:00:00')).toBe(60);
    expect(getScheduleDurationMinutes('17:30', '19:00')).toBe(90);
    expect(getScheduleDurationMinutes('19:00', '18:00')).toBeNull();
    expect(getScheduleDurationMinutes(null, '19:00')).toBeNull();

    expect(formatScheduleDuration(60)).toBe('Thời lượng: 60 phút');
    expect(formatScheduleDuration(120)).toBe('Thời lượng: 2 giờ');
    expect(formatScheduleDuration(150)).toBe('Thời lượng: 2 giờ 30 phút');
  });

  it('filters schedules by weekday aliases (t4, thứ 4, thứ tư), time range, and location label', () => {
    expect(filterBranchClassSchedules(SAMPLE_SCHEDULES, '17:30').map((s) => s.scheduleId)).toEqual(['s1']);
    expect(filterBranchClassSchedules(SAMPLE_SCHEDULES, 'ngoai troi').map((s) => s.scheduleId)).toEqual(['s3']);
    expect(filterBranchClassSchedules(SAMPLE_SCHEDULES, 'thứ hai').map((s) => s.scheduleId)).toEqual(['s1', 's2']);
    expect(filterBranchClassSchedules(SAMPLE_SCHEDULES, 't4').map((s) => s.scheduleId)).toEqual(['s3']);
    expect(filterBranchClassSchedules(SAMPLE_SCHEDULES, 'thứ 4').map((s) => s.scheduleId)).toEqual(['s3']);
    expect(filterBranchClassSchedules(SAMPLE_SCHEDULES, 'thứ tư').map((s) => s.scheduleId)).toEqual(['s3']);
  });

  it('validates class schedule form inputs', () => {
    expect(
      validateClassScheduleForm({
        branchId: 1,
        weekday: 'MONDAY',
        location: 'INDOOR',
        status: 'ACTIVE',
        startTime: 'invalid',
        endTime: '19:00',
      }),
    ).toEqual({
      valid: false,
      error: 'Giờ bắt đầu phải theo định dạng HH:mm (VD: 17:30).',
    });

    expect(
      validateClassScheduleForm({
        branchId: 1,
        weekday: 'MONDAY',
        location: 'INDOOR',
        status: 'ACTIVE',
        startTime: '19:00',
        endTime: '18:00',
      }),
    ).toEqual({
      valid: false,
      error: 'Giờ kết thúc phải sau giờ bắt đầu.',
    });

    expect(
      validateClassScheduleForm({
        branchId: 1,
        weekday: 'MONDAY',
        location: 'INDOOR',
        status: 'ACTIVE',
        startTime: '17:30',
        endTime: '19:00',
      }),
    ).toEqual({
      valid: true,
      request: {
        branchId: 1,
        weekday: 'MONDAY',
        location: 'INDOOR',
        status: 'ACTIVE',
        startTime: '17:30',
        endTime: '19:00',
      },
    });
  });
});
