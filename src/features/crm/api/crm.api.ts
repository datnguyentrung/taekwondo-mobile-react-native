import type {
  BranchLocation,
  LeadAcquisitionSource,
  LeadStatus,
  ScheduleLevel,
  TrialRegistrationStatus,
  Weekday,
} from "@/contract/java-enums";
import { javaApi as apiClient } from "@/infrastructure/http/httpClient";

export type PageResponse<T> = {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
};

export type LeadListItem = {
  leadId: string;
  fullName: string;
  phoneNumber: string;
  status: LeadStatus;
  assignedUserId: string | null;
  assignedUserName: string | null;
  assignedPersonName?: string | null;
  intakeChannel?: string | null;
  nextFollowUpAt: string | null;
  createdAt: string;
  birthDate: string | null;
  acquisitionSource: LeadAcquisitionSource | null;
  referredByUserId: string | null;
  referredByPersonName: string | null;
};

export type LeadDetail = {
  leadId: string;
  fullName: string;
  phoneNumber: string;
  email: string | null;
  birthDate: string | null;
  status: LeadStatus;
  assignedUserId: string | null;
  assignedPersonId?: string | null;
  assignedPersonName?: string | null;
  nextFollowUpAt: string | null;
  lastContactedAt: string | null;
  note: string | null;
  convertedPersonId: string | null;
  convertedAt: string | null;
  createdAt: string;
  updatedAt: string;
  referredByUserId: string | null;
  referredByPersonId?: string | null;
  referredByPersonName?: string | null;
  acquisitionSource: LeadAcquisitionSource | null;
  marketingContentId: string | null;
};

export type CreateLeadPayload = {
  fullName: string;
  birthDate: string;
  phoneNumber: string;
  email?: string | null;
  status: LeadStatus;
  note: string | null;
  referredByUserId: string | null;
  referredByPersonId?: string | null;
  acquisitionSource: LeadAcquisitionSource;
};

export type UpdateLeadPayload = {
  referredByUserId?: string | null;
  referredByPersonId?: string | null;
  fullName: string;
  birthDate: string;
  phoneNumber: string;
  email?: string | null;
  status: LeadStatus;
  assignedUserId?: string | null;
  nextFollowUpAt?: string | null;
  lastContactedAt?: string | null;
  note: string | null;
  convertedPersonId?: string | null;
  convertedAt?: string | null;
  acquisitionSource: LeadAcquisitionSource | null;
  marketingContentId?: string | null;
};

export type ReferrerOption = {
  userId: string;
  displayName: string;
  phoneNumber: string | null;
};

export type TrialRegistrationListItem = {
  trialRegistrationId: string;
  leadId: string;
  leadFullName: string;
  leadPhoneNumber: string | null;
  status: TrialRegistrationStatus;
  classSessionId: string | null;
  sessionDate: string | null;
  startTime: string | null;
  endTime: string | null;
  courseId: string | null;
  courseName: string | null;
  branchId: number | null;
  branchName: string | null;
  shift: string | null;
  weekday: Weekday | null;
  scheduleLevel: ScheduleLevel | null;
  location: BranchLocation | null;
  coachPersonId: string | null;
  coachPersonName: string | null;
  checkedInAt: string | null;
};

export type TrialRegistrationDetail = TrialRegistrationListItem & {
  coachFeedback: string | null;
  outcomeNote: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateTrialRegistrationPayload = {
  leadId: string;
  classSessionId: string;
  coachPersonId?: string | null;
  status: TrialRegistrationStatus;
  checkedInAt?: string | null;
  coachFeedback?: string | null;
  outcomeNote?: string | null;
};

export type UpdateTrialRegistrationPayload = {
  classSessionId: string | null;
  coachPersonId: string | null;
  status: TrialRegistrationStatus;
  checkedInAt: string | null;
  coachFeedback: string | null;
  outcomeNote: string | null;
};

export type TrialRegistrationListParams = {
  fromDate?: string;
  toDate?: string;
  search?: string;
  status?: TrialRegistrationStatus;
  leadId?: string;
  courseId?: string;
  branchIds?: number[];
  shifts?: string[];
  weekdays?: Weekday[];
  scheduleLevels?: string[];
  locations?: BranchLocation[];
  page?: number;
  size?: number;
};

export async function fetchLeads(params: {
  search?: string;
  status?: LeadStatus;
  acquisitionSource?: LeadAcquisitionSource;
  assignedUserId?: string;
  referredByUserId?: string;
  page?: number;
  size?: number;
}): Promise<PageResponse<LeadListItem>> {
  const { data } = await apiClient.get<PageResponse<LeadListItem>>("/leads", {
    params: {
      page: params.page ?? 0,
      size: params.size ?? 20,
      ...(params.search?.trim() ? { search: params.search.trim() } : {}),
      ...(params.status ? { status: params.status } : {}),
      ...(params.acquisitionSource
        ? { acquisitionSource: params.acquisitionSource }
        : {}),
      ...(params.assignedUserId ? { assignedUserId: params.assignedUserId } : {}),
      ...(params.referredByUserId
        ? { referredByUserId: params.referredByUserId }
        : {}),
    },
  });
  return data;
}

export async function fetchLeadById(leadId: string): Promise<LeadDetail> {
  const { data } = await apiClient.get<LeadDetail>(`/leads/${leadId}`);
  return data;
}

export async function createLead(
  payload: CreateLeadPayload,
): Promise<LeadDetail> {
  const { data } = await apiClient.post<LeadDetail>("/leads", payload);
  return data;
}

export async function updateLead(
  leadId: string,
  payload: UpdateLeadPayload,
): Promise<LeadDetail> {
  const { data } = await apiClient.put<LeadDetail>(`/leads/${leadId}`, payload);
  return data;
}

export type AssignLeadPayload = {
  assignedUserId: string;
  assignedPersonId: string;
};

export async function assignLead(
  leadId: string,
  payload: AssignLeadPayload,
): Promise<LeadDetail> {
  const { data } = await apiClient.patch<LeadDetail>(
    `/leads/${leadId}/assignee`,
    payload,
  );
  return data;
}

export async function deleteLead(
  leadId: string,
  signal?: AbortSignal,
): Promise<void> {
  await apiClient.delete(`/leads/${leadId}`, { signal });
}

export async function confirmLeadContact(leadId: string): Promise<LeadDetail> {
  const { data } = await apiClient.post<LeadDetail>(`/leads/${leadId}/contact`);
  return data;
}

export async function markLeadLost(leadId: string): Promise<LeadDetail> {
  const { data } = await apiClient.post<LeadDetail>(`/leads/${leadId}/lost`);
  return data;
}

export async function reopenLead(leadId: string): Promise<LeadDetail> {
  const { data } = await apiClient.post<LeadDetail>(`/leads/${leadId}/reopen`);
  return data;
}

export async function convertLeadOfficial(
  leadId: string,
  convertedPersonId?: string | null,
): Promise<LeadDetail> {
  const { data } = await apiClient.post<LeadDetail>(
    `/leads/${leadId}/convert`,
    convertedPersonId ? { convertedPersonId } : undefined,
  );
  return data;
}

export async function fetchLeadReferrers(params: {
  search?: string;
  page?: number;
  size?: number;
}): Promise<PageResponse<ReferrerOption>> {
  const { data } = await apiClient.get<PageResponse<ReferrerOption>>(
    "/leads/referrers",
    {
      params: {
        page: params.page ?? 0,
        size: params.size ?? 20,
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
      },
    },
  );
  return data;
}

export async function fetchTrialRegistrations(
  params: TrialRegistrationListParams,
): Promise<PageResponse<TrialRegistrationListItem>> {
  const { data } = await apiClient.get<PageResponse<TrialRegistrationListItem>>(
    "/trial-registrations",
    {
      params: {
        page: params.page ?? 0,
        size: params.size ?? 20,
        ...params,
      },
    },
  );
  return data;
}

export async function fetchTrialRegistrationById(
  id: string,
): Promise<TrialRegistrationDetail> {
  const { data } = await apiClient.get<TrialRegistrationDetail>(
    `/trial-registrations/${id}`,
  );
  return data;
}

export async function createTrialRegistration(
  payload: CreateTrialRegistrationPayload,
): Promise<TrialRegistrationDetail> {
  const { data } = await apiClient.post<TrialRegistrationDetail>(
    "/trial-registrations",
    payload,
  );
  return data;
}

export async function updateTrialRegistration(
  id: string,
  payload: UpdateTrialRegistrationPayload,
): Promise<TrialRegistrationDetail> {
  const { data } = await apiClient.put<TrialRegistrationDetail>(
    `/trial-registrations/${id}`,
    payload,
  );
  return data;
}
