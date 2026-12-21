import {
  LeadAcquisitionSourceContract,
  type LeadAcquisitionSource,
  type LeadStatus,
} from '@/contract/java-enums';
import { normalizeVietnameseSearch } from '@/shared/utils/string';
import type { LeadListItem } from '../api/crm.api';

export interface LeadStatusBadgeConfig {
  label: string;
  backgroundColor: string;
  dotColor: string;
  textColor: string;
  isClosed: boolean;
}

export interface LeadAssigneeDisplay {
  text: string;
  tone: 'assigned' | 'assignedMuted' | 'unassigned';
}

export interface LeadTimestampDisplay {
  text: string;
  tone: 'overdue' | 'upcoming' | 'normal';
}

const CLOSED_STATUSES = new Set<string>(['LOST', 'CLOSED', 'CANCELLED']);
const TRIAL_STATUSES = new Set<string>([
  'TRIAL',
  'APPOINTMENT',
  'TRIAL_BOOKED',
  'TRIAL_ATTENDED',
]);
const ENROLLED_STATUSES = new Set<string>(['ENROLLED', 'CONVERTED']);
const FOLLOW_UP_STATUSES = new Set<string>(['CONTACTED', 'FOLLOW_UP']);

/**
 * Maps a LeadStatus code to its pill badge colors, label, and closed-state flag.
 */
export function getLeadStatusBadge(
  status?: LeadStatus | string | null,
): LeadStatusBadgeConfig {
  const code = status ?? '';
  if (code === 'NEW') {
    return {
      label: 'Mới',
      backgroundColor: '#FEE4E2',
      dotColor: '#D92D20',
      textColor: '#B42318',
      isClosed: false,
    };
  }
  if (FOLLOW_UP_STATUSES.has(code)) {
    return {
      label: 'Đã liên hệ',
      backgroundColor: '#E0F2FE',
      dotColor: '#0284C7',
      textColor: '#0369A1',
      isClosed: false,
    };
  }
  if (code === 'TRIAL_ATTENDED') {
    return {
      label: 'Đã thử',
      backgroundColor: '#FEF0C7',
      dotColor: '#F79009',
      textColor: '#B54708',
      isClosed: false,
    };
  }
  if (TRIAL_STATUSES.has(code)) {
    return {
      label: 'Hẹn thử',
      backgroundColor: '#FEF0C7',
      dotColor: '#F79009',
      textColor: '#B54708',
      isClosed: false,
    };
  }
  if (ENROLLED_STATUSES.has(code)) {
    return {
      label: 'Chính thức',
      backgroundColor: '#D1FADF',
      dotColor: '#12B76A',
      textColor: '#027A48',
      isClosed: false,
    };
  }
  if (CLOSED_STATUSES.has(code)) {
    return {
      label: 'Ngừng chăm sóc',
      backgroundColor: '#F2F4F7',
      dotColor: '#98A2B3',
      textColor: '#667085',
      isClosed: true,
    };
  }
  return {
    label: code || 'Không rõ',
    backgroundColor: '#F2F4F7',
    dotColor: '#98A2B3',
    textColor: '#667085',
    isClosed: false,
  };
}

const EXTRA_SOURCE_LABELS: Record<string, string> = {
  WEBSITE: 'Website',
  WALK_IN: 'Tự đến',
};

/**
 * Maps acquisitionSource to a Vietnamese tag label, or null when missing.
 */
export function getLeadSourceLabel(
  source?: LeadAcquisitionSource | string | null,
): string | null {
  if (!source) return null;
  if (EXTRA_SOURCE_LABELS[source]) {
    return EXTRA_SOURCE_LABELS[source];
  }
  return LeadAcquisitionSourceContract.getLabel(source as LeadAcquisitionSource);
}

/**
 * Resolves assignee display text without ever exposing raw UUIDs.
 */
export function getLeadAssigneeDisplay(
  assignedUserId?: string | null,
  assignedUserName?: string | null,
): LeadAssigneeDisplay {
  const trimmedName = assignedUserName?.trim();
  if (trimmedName) {
    return { text: trimmedName, tone: 'assigned' };
  }
  if (assignedUserId) {
    return { text: 'Đã phân công', tone: 'assignedMuted' };
  }
  return { text: 'Chưa phân công', tone: 'unassigned' };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatTimeDdMm(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}, ${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`;
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Formats nextFollowUpAt (overdue/upcoming) or falls back to createdAt.
 */
export function getLeadTimestampDisplay(
  nextFollowUpAt?: string | null,
  createdAt?: string | null,
  now: Date = new Date(),
): LeadTimestampDisplay {
  if (nextFollowUpAt) {
    const followDate = new Date(nextFollowUpAt);
    if (!Number.isNaN(followDate.getTime())) {
      const formatted = formatTimeDdMm(followDate);
      if (followDate.getTime() < now.getTime()) {
        return { text: `Quá hẹn ${formatted}`, tone: 'overdue' };
      }
      return { text: `Hẹn ${formatted}`, tone: 'upcoming' };
    }
  }

  if (createdAt) {
    const createdDate = new Date(createdAt);
    if (!Number.isNaN(createdDate.getTime())) {
      if (isSameCalendarDay(createdDate, now)) {
        return {
          text: `Hôm nay, ${pad2(createdDate.getHours())}:${pad2(createdDate.getMinutes())}`,
          tone: 'normal',
        };
      }
      return { text: formatTimeDdMm(createdDate), tone: 'normal' };
    }
  }

  return { text: '--', tone: 'normal' };
}

/**
 * Sorts leads: overdue nextFollowUpAt first, then status === 'NEW' newest first, then remaining by createdAt desc.
 */
export function sortLeadsForList(
  leads: readonly LeadListItem[],
  now: Date = new Date(),
): LeadListItem[] {
  const nowMs = now.getTime();

  return [...leads].sort((a, b) => {
    const aFollowMs = a.nextFollowUpAt ? Date.parse(a.nextFollowUpAt) : NaN;
    const bFollowMs = b.nextFollowUpAt ? Date.parse(b.nextFollowUpAt) : NaN;
    const aOverdue = Number.isFinite(aFollowMs) && aFollowMs < nowMs;
    const bOverdue = Number.isFinite(bFollowMs) && bFollowMs < nowMs;

    if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;
    if (aOverdue && bOverdue) return aFollowMs - bFollowMs;

    const aNew = a.status === 'NEW';
    const bNew = b.status === 'NEW';
    if (aNew !== bNew) return aNew ? -1 : 1;

    const aCreated = Date.parse(a.createdAt) || 0;
    const bCreated = Date.parse(b.createdAt) || 0;
    return bCreated - aCreated;
  });
}

/**
 * Filters leads with accent-insensitive Vietnamese matching for fullName and space-stripped matching for phoneNumber.
 */
export function filterLeadsLocally(
  leads: readonly LeadListItem[],
  search: string,
): LeadListItem[] {
  const normalizedNameQuery = normalizeVietnameseSearch(search);
  const normalizedPhoneQuery = search.replace(/\s+/g, '');

  if (!normalizedNameQuery && !normalizedPhoneQuery) {
    return [...leads];
  }

  return leads.filter((item) => {
    const nameMatch =
      Boolean(normalizedNameQuery) &&
      normalizeVietnameseSearch(item.fullName ?? '').includes(normalizedNameQuery);
    const phoneMatch =
      Boolean(normalizedPhoneQuery) &&
      (item.phoneNumber ?? '').replace(/\s+/g, '').includes(normalizedPhoneQuery);
    return nameMatch || phoneMatch;
  });
}
