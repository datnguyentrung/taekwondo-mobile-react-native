import { javaApi } from "@/infrastructure/http/httpClient";
import { isAxiosError } from "axios";
import type { ManualSyncResult } from "../domain/manualSync";
import type { ContentCreateInput } from "./socialAccounts.api";
import type { PageResponse } from "@/infrastructure/http/pagination.types";
import type { MarketingTimePeriod } from "../domain/marketing.types";
import type { RecruitmentStats } from "../domain/enrollmentAnalytics";
import type { StaffPerformance, StaffDetail, StaffCurrent, StaffReport } from "../domain/staffAnalytics";
import type { LeadAcquisitionSource } from "@/contract/java-enums";
import type { MarketingOverviewData, OverviewAlert, OverviewPerformance } from "../domain/marketingOverview";
import type { RecruitmentTrendParams, RecruitmentTrendBucket } from "../domain/recruitmentTrends";

export interface ContentMetricSnapshot {
  capturedAt: string;
  viewCount: number | null;
  likeCount: number | null;
  commentCount: number | null;
  shareCount: number | null;
  reachCount: number | null;
}

export interface MarketingDashboardParams {
  acquisitionSource?: LeadAcquisitionSource;
  fromDate?: string;
  toDate?: string;
  userId?: string;
  granularity?: 'DAILY' | 'WEEKLY' | 'MONTHLY';
  comparePreviousPeriod?: boolean;
  period?: MarketingTimePeriod | string;
  teamId?: string | number;
  startDate?: string;
  endDate?: string;
}

export interface MarketingTeamMemberResponse {
  marketingTeamMemberId: string;
  marketingTeamId: string;
  userId: string;
  personId?: string | null;
  fullName?: string | null;
  role: "LEADER" | "MEMBER";
  joinedAt: string;
  leftAt: string | null;
}

export const marketingApi = {
  // ==========================================
  // Dashboard & Analytics (MarketingTeamController)
  // ==========================================
  async getDashboardOverview(params?: MarketingDashboardParams, signal?: AbortSignal) {
    const res = await javaApi.get<MarketingOverviewData>("/marketing/dashboard/overview", { params, signal });
    return res.data;
  },
  async getRecruitmentTrends(params?: RecruitmentTrendParams, signal?: AbortSignal) {
    const res = await javaApi.get<RecruitmentTrendBucket[]>("/marketing/dashboard/recruitment-trends", { params, signal });
    return res.data;
  },
  async getRecruitmentFunnel(params?: MarketingDashboardParams, signal?: AbortSignal) {
    const res = await javaApi.get<RecruitmentStats>("/marketing/dashboard/recruitment-funnel", { params, signal });
    return res.data;
  },
  async getAcquisitionSources(params?: MarketingDashboardParams, signal?: AbortSignal) {
    const res = await javaApi.get<RecruitmentTrendBucket[]>("/marketing/dashboard/acquisition-sources", { params, signal });
    return res.data;
  },
  async getContentPerformance(params?: MarketingDashboardParams) {
    const res = await javaApi.get<Record<string, any>>("/marketing/dashboard/content-performance", { params });
    return res.data;
  },
  async getDashboardAlerts(params?: MarketingDashboardParams, signal?: AbortSignal) {
    const res = await javaApi.get<OverviewAlert[]>("/marketing/dashboard/alerts", { params, signal });
    return res.data;
  },
  async getOverviewPerformance(params: MarketingDashboardParams, signal?: AbortSignal) {
    const res = await javaApi.get<PageResponse<OverviewPerformance>>("/marketing/performance/users", {
      params: { ...params, metric: 'PAID_ENROLLMENT', page: 0, size: 3 }, signal,
    });
    return res.data.content;
  },
  async getDashboardSummary(params: MarketingDashboardParams, signal?: AbortSignal) {
    const res = await javaApi.get<{
      overview: Awaited<ReturnType<typeof marketingApi.getDashboardOverview>>;
      weeklyOverview: Awaited<ReturnType<typeof marketingApi.getDashboardOverview>>;
      sources: RecruitmentTrendBucket[];
      alerts: OverviewAlert[];
      topPerformance: OverviewPerformance[];
    }>("/marketing/dashboard/summary", { params, signal });
    return res.data;
  },

  // ==========================================
  // Teams & Members (MarketingTeamController & MarketingTeamMemberController)
  // ==========================================
  async getTeams(params?: {
    page?: number;
    size?: number;
    status?: string;
    keyword?: string;
  }) {
    const res = await javaApi.get<PageResponse<any> | any[]>("/marketing/teams", { params });
    return res.data;
  },
  async getTeamsBrief() {
    const res = await javaApi.get<any[]>("/marketing/teams/brief");
    return res.data;
  },
  async getTeamById(id: string | number) {
    const res = await javaApi.get<any>(`/marketing/teams/${id}`);
    return res.data;
  },
  async createTeam(payload: { name: string; leaderId?: string | number; description?: string }) {
    const res = await javaApi.post<any>("/marketing/teams", payload);
    return res.data;
  },
  async updateTeam(id: string | number, payload: { name?: string; description?: string }) {
    const res = await javaApi.put<any>(`/marketing/teams/${id}`, payload);
    return res.data;
  },
  async getTeamPerformance(id: string | number, params?: MarketingDashboardParams) {
    const res = await javaApi.get<any>(`/marketing/teams/${id}/performance`, { params });
    return res.data;
  },
  async getTeamMembers(
    teamId: string | number,
    params?: { page?: number; size?: number },
  ) {
    const res = await javaApi.get<
      PageResponse<MarketingTeamMemberResponse> | MarketingTeamMemberResponse[]
    >(`/marketing/teams/${teamId}/members`, { params });
    return res.data;
  },
  async addTeamMember(
    teamId: string | number,
    payload: { userId: string | number; personId: string; role?: string },
  ) {
    const res = await javaApi.post<any>(`/marketing/teams/${teamId}/members`, payload);
    return res.data;
  },
  async removeTeamMember(teamId: string | number, memberId: string) {
    await javaApi.delete(`/marketing/teams/${teamId}/members/${memberId}`);
  },
  async updateTeamMemberRole(
    teamId: string | number,
    memberId: string,
    role: "LEADER" | "MEMBER",
  ) {
    const res = await javaApi.patch<MarketingTeamMemberResponse>(
      `/marketing/teams/${teamId}/members/${memberId}/role`,
      { role },
    );
    return res.data;
  },
  async setTeamLeader(teamId: string | number, payload: { userId: string | number }) {
    const res = await javaApi.put<any>(`/marketing/teams/${teamId}/leader`, payload);
    return res.data;
  },
  async updateTeamStatus(teamId: string | number, status: "ACTIVE" | "INACTIVE") {
    const res = await javaApi.patch<any>(`/marketing/teams/${teamId}/status`, { status });
    return res.data;
  },

  // ==========================================
  // Staff Performance (MarketingTeamController)
  // ==========================================
  async getStaffPerformanceRows(params: MarketingDashboardParams & { metric?: string; kpiType?: string; kpiPeriod?: string; page: number; size: number }, signal?: AbortSignal) {
    const res = await javaApi.get<PageResponse<StaffPerformance>>("/marketing/performance/users", { params, signal });
    return res.data;
  },
  async getUsersPerformance(params?: MarketingDashboardParams & { teamId?: string | number; page?: number; size?: number }) {
    const res = await javaApi.get<PageResponse<Record<string, any>> | Record<string, any>[]>("/marketing/performance/users", { params });
    return res.data;
  },
  async getUserPerformance(userId: string | number, params?: MarketingDashboardParams, signal?: AbortSignal) {
    const res = await javaApi.get<StaffDetail>(`/marketing/performance/users/${userId}`, { params, signal });
    return res.data;
  },
  async getStaffCurrent(userId: string, signal?: AbortSignal) {
    const res = await javaApi.get<StaffCurrent>(`/marketing/performance/users/${userId}`, {
      params: { view: "staff-current" }, signal,
    });
    return res.data;
  },
  async getStaffReport(userId: string, dates: { fromDate: string; toDate: string }, signal?: AbortSignal) {
    const res = await javaApi.get<StaffReport>(`/marketing/performance/users/${userId}`, {
      params: { view: "staff-report", ...dates }, signal,
    });
    return res.data;
  },

  // ==========================================
  // Targets (MarketingTargetController)
  // ==========================================
  async getTargets(params?: Record<string, any>) {
    const res = await javaApi.get<PageResponse<any> | any[]>("/marketing/targets", { params });
    return res.data;
  },
  async createTarget(payload: Record<string, any>) {
    const res = await javaApi.post<any>("/marketing/targets", payload);
    return res.data;
  },
  async updateTarget(id: string | number, payload: Record<string, any>) {
    const res = await javaApi.put<any>(`/marketing/targets/${id}`, payload);
    return res.data;
  },
  async getTeamTargetProgress(teamId: string | number, params?: MarketingDashboardParams) {
    const res = await javaApi.get<any>(`/marketing/targets/teams/${teamId}/progress`, { params });
    return res.data;
  },
  async getUserTargetProgress(userId: string | number, params?: MarketingDashboardParams) {
    const res = await javaApi.get<any>(`/marketing/targets/users/${userId}/progress`, { params });
    return res.data;
  },

  // ==========================================
  // Contents & Metrics (MarketingContentController & MetricSnapshotController)
  // ==========================================
  async getContents(params?: Record<string, any>) {
    const res = await javaApi.get<PageResponse<any> | any[]>("/marketing/contents", { params });
    return res.data;
  },
  async getContentById(id: string | number, signal?: AbortSignal) {
    const res = await javaApi.get<any>(`/marketing/contents/${id}`, { signal });
    return res.data;
  },
  async declareContent(payload: ContentCreateInput) {
    const res = await javaApi.post<any>("/marketing/contents", payload);
    return res.data;
  },
  async patchContent(
    id: string | number,
    payload: {
      canonicalUrl?: string;
      externalPostId?: string;
      contentType?: ContentCreateInput["contentType"];
      title?: string;
      note?: string;
    },
  ) {
    const res = await javaApi.patch<any>(`/marketing/contents/${id}`, payload);
    return res.data;
  },
  async deleteContent(id: string | number) {
    await javaApi.delete(`/marketing/contents/${id}`);
  },
  async syncContent(id: string | number) {
    try {
      return (await javaApi.post<ManualSyncResult>(`/marketing/contents/${id}/sync`)).data;
    } catch (error) {
      if (isAxiosError<ManualSyncResult>(error) && error.response?.status === 409
        && ['COOLDOWN', 'UNAVAILABLE'].includes(error.response.data?.status)) return error.response.data;
      throw error;
    }
  },
  async getContentHistory(
    id: string,
    signal?: AbortSignal,
    params?: { page?: number; size?: number },
  ) {
    return (
      await javaApi.get<PageResponse<ContentMetricSnapshot>>(
        `/marketing/contents/${id}/metrics/history`,
        {
          params: {
            page: params?.page ?? 0,
            size: params?.size ?? 100,
            sort: 'capturedAt,desc',
          },
          signal,
        },
      )
    ).data;
  },
  async getContentGrowth(id: string | number, params?: MarketingDashboardParams) {
    const res = await javaApi.get<any[]>(`/marketing/contents/${id}/metrics/growth`, { params });
    return res.data;
  },
  async updateContentContributors(id: string | number, payload: { contributors: ContentCreateInput["contributors"] }) {
    const res = await javaApi.put<any>(`/marketing/contents/${id}/contributors`, payload);
    return res.data;
  },

  // ==========================================
  // Social Accounts (MarketingSocialAccountController)
  // ==========================================
  async getSocialAccountsBrief() {
    const res = await javaApi.get<any[]>("/marketing/social-accounts/brief");
    return res.data;
  },

  // ==========================================
  // Referrals (MarketingReferralEventController)
  // ==========================================
  async getUserReferralStats(userId: string | number, params?: MarketingDashboardParams) {
    const res = await javaApi.get<any>(`/marketing/referrals/users/${userId}/statistics`, { params });
    return res.data;
  },
  async getUserReferralLink(userId: string | number) {
    const res = await javaApi.get<any>(`/marketing/referrals/users/${userId}/link`);
    return res.data;
  },

  // ==========================================
  // Leads / Enrollment (Crm/LeadController -> /api/v1/leads)
  // ==========================================
  async getLeads(params?: Record<string, any>) {
    const res = await javaApi.get<PageResponse<any> | any[]>("/leads", { params });
    return res.data;
  },
  async getLeadById(leadId: string | number) {
    const res = await javaApi.get<any>(`/leads/${leadId}`);
    return res.data;
  },
  async reassignLead(leadId: string | number, assigneeId: string | number) {
    const res = await javaApi.put<any>(`/leads/${leadId}`, { assigneeId });
    return res.data;
  },
  async scheduleLeadCare(leadId: string | number, nextCareAt: string) {
    const res = await javaApi.put<any>(`/leads/${leadId}`, { nextCareAt });
    return res.data;
  },

  // ==========================================
  // [MISSING BACKEND] Alert Rules (MarketingAlertRuleController)
  // ==========================================
  async getAlertRules() {
    const res = await javaApi.get<any[]>("/marketing/alert-rules");
    return res.data;
  },
  async toggleAlertRule(ruleId: string | number, enabled: boolean) {
    const res = await javaApi.patch<any>(`/marketing/alert-rules/${ruleId}`, { enabled });
    return res.data;
  },
};
