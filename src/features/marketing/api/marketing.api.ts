import { javaApi } from "@/infrastructure/http/httpClient";
import type { PageResponse } from "@/infrastructure/http/pagination.types";
import type { MarketingTimePeriod } from "../domain/marketing.types";

export interface MarketingDashboardParams {
  period?: MarketingTimePeriod | string;
  teamId?: string | number;
  startDate?: string;
  endDate?: string;
}

export const marketingApi = {
  // ==========================================
  // Dashboard & Analytics (MarketingTeamController)
  // ==========================================
  async getDashboardOverview(params?: MarketingDashboardParams) {
    const res = await javaApi.get<Record<string, any>>("/marketing/dashboard/overview", { params });
    return res.data;
  },
  async getRecruitmentTrends(params?: MarketingDashboardParams) {
    const res = await javaApi.get<any[]>("/marketing/dashboard/recruitment-trends", { params });
    return res.data;
  },
  async getRecruitmentFunnel(params?: MarketingDashboardParams) {
    const res = await javaApi.get<any[]>("/marketing/dashboard/recruitment-funnel", { params });
    return res.data;
  },
  async getAcquisitionSources(params?: MarketingDashboardParams) {
    const res = await javaApi.get<any[]>("/marketing/dashboard/acquisition-sources", { params });
    return res.data;
  },
  async getContentPerformance(params?: MarketingDashboardParams) {
    const res = await javaApi.get<Record<string, any>>("/marketing/dashboard/content-performance", { params });
    return res.data;
  },
  async getDashboardAlerts(params?: MarketingDashboardParams) {
    const res = await javaApi.get<any[]>("/marketing/dashboard/alerts", { params });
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
  async getTeamMembers(teamId: string | number) {
    const res = await javaApi.get<any[]>(`/marketing/teams/${teamId}/members`);
    return res.data;
  },
  async addTeamMember(teamId: string | number, payload: { userId: string | number; role?: string }) {
    const res = await javaApi.post<any>(`/marketing/teams/${teamId}/members`, payload);
    return res.data;
  },
  async setTeamLeader(teamId: string | number, payload: { userId: string | number }) {
    const res = await javaApi.put<any>(`/marketing/teams/${teamId}/leader`, payload);
    return res.data;
  },

  // ==========================================
  // Staff Performance (MarketingTeamController)
  // ==========================================
  async getUsersPerformance(params?: MarketingDashboardParams & { teamId?: string | number }) {
    const res = await javaApi.get<any[]>("/marketing/performance/users", { params });
    return res.data;
  },
  async getUserPerformance(userId: string | number, params?: MarketingDashboardParams) {
    const res = await javaApi.get<any>(`/marketing/performance/users/${userId}`, { params });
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
  async getContentById(id: string | number) {
    const res = await javaApi.get<any>(`/marketing/contents/${id}`);
    return res.data;
  },
  async declareContent(payload: Record<string, any>) {
    const res = await javaApi.post<any>("/marketing/contents", payload);
    return res.data;
  },
  async syncContent(id: string | number) {
    const res = await javaApi.post<any>(`/marketing/contents/${id}/sync`);
    return res.data;
  },
  async getContentGrowth(id: string | number, params?: MarketingDashboardParams) {
    const res = await javaApi.get<any[]>(`/marketing/contents/${id}/metrics/growth`, { params });
    return res.data;
  },
  async updateContentContributors(id: string | number, payload: { contributorIds: (string | number)[] }) {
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
