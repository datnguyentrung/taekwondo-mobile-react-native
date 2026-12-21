import {
  filterLeadsLocally,
  getLeadAssigneeDisplay,
  getLeadSourceLabel,
  getLeadStatusBadge,
  getLeadTimestampDisplay,
  sortLeadsForList,
} from './leadList.domain';
import type { LeadListItem } from '../api/crm.api';

const BASE_LEAD: LeadListItem = {
  leadId: 'l1',
  fullName: 'Nguyễn Trung A',
  phoneNumber: '0912 345 678',
  status: 'NEW',
  assignedUserId: null,
  assignedUserName: null,
  nextFollowUpAt: null,
  createdAt: '2026-12-04T14:45:00',
  birthDate: '2000-01-01',
  acquisitionSource: 'REFERRAL',
  referredByUserId: null,
  referredByPersonName: null,
};

describe('leadList.domain', () => {
  it('maps status badges and closed flag accurately', () => {
    expect(getLeadStatusBadge('NEW')).toMatchObject({ label: 'Mới', isClosed: false });
    expect(getLeadStatusBadge('CONTACTED')).toMatchObject({ label: 'Đã liên hệ', isClosed: false });
    expect(getLeadStatusBadge('TRIAL_BOOKED')).toMatchObject({ label: 'Hẹn thử', isClosed: false });
    expect(getLeadStatusBadge('TRIAL_ATTENDED')).toMatchObject({ label: 'Đã thử', isClosed: false });
    expect(getLeadStatusBadge('CONVERTED')).toMatchObject({ label: 'Chính thức', isClosed: false });
    expect(getLeadStatusBadge('LOST')).toMatchObject({ label: 'Ngừng chăm sóc', isClosed: true });
  });

  it('maps acquisitionSource and hides when null or empty', () => {
    expect(getLeadSourceLabel('REFERRAL')).toBe('Giới thiệu');
    expect(getLeadSourceLabel('FACEBOOK')).toBe('Facebook');
    expect(getLeadSourceLabel(null)).toBeNull();
    expect(getLeadSourceLabel('' as never)).toBeNull();
  });

  it('resolves assignee without exposing UUIDs', () => {
    expect(getLeadAssigneeDisplay('uuid-1', 'HLV Minh')).toEqual({
      text: 'HLV Minh',
      tone: 'assigned',
    });
    expect(getLeadAssigneeDisplay('uuid-1', null)).toEqual({
      text: 'Đã phân công',
      tone: 'assignedMuted',
    });
    expect(getLeadAssigneeDisplay(null, null)).toEqual({
      text: 'Chưa phân công',
      tone: 'unassigned',
    });
  });

  it('formats overdue, upcoming, and fallback createdAt timestamps', () => {
    const now = new Date('2026-12-04T15:00:00');
    expect(getLeadTimestampDisplay('2026-12-04T14:00:00', BASE_LEAD.createdAt, now)).toEqual({
      text: 'Quá hẹn 14:00, 04/12',
      tone: 'overdue',
    });
    expect(getLeadTimestampDisplay('2026-12-04T16:30:00', BASE_LEAD.createdAt, now)).toEqual({
      text: 'Hẹn 16:30, 04/12',
      tone: 'upcoming',
    });
    expect(getLeadTimestampDisplay(null, '2026-12-04T14:45:00', now)).toEqual({
      text: 'Hôm nay, 14:45',
      tone: 'normal',
    });
    expect(getLeadTimestampDisplay(null, '2026-12-03T09:15:00', now)).toEqual({
      text: '09:15, 03/12',
      tone: 'normal',
    });
  });

  it('sorts overdue follow-ups first, then NEW newest first, and filters accent-insensitively', () => {
    const now = new Date('2026-12-04T15:00:00');
    const items: LeadListItem[] = [
      { ...BASE_LEAD, leadId: 'contacted', status: 'CONTACTED', createdAt: '2026-12-04T14:50:00' },
      { ...BASE_LEAD, leadId: 'new-old', status: 'NEW', createdAt: '2026-12-04T10:00:00' },
      { ...BASE_LEAD, leadId: 'overdue', status: 'CONTACTED', nextFollowUpAt: '2026-12-04T13:00:00' },
      { ...BASE_LEAD, leadId: 'new-fresh', status: 'NEW', createdAt: '2026-12-04T14:55:00' },
    ];

    expect(sortLeadsForList(items, now).map((l) => l.leadId)).toEqual([
      'overdue',
      'new-fresh',
      'new-old',
      'contacted',
    ]);

    expect(filterLeadsLocally(items, 'nguyen trung a')).toHaveLength(4);
    expect(filterLeadsLocally(items, '0912345678')).toHaveLength(4);
    expect(filterLeadsLocally(items, 'khong ton tai')).toHaveLength(0);
  });
});
