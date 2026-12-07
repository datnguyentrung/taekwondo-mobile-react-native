import { create } from "zustand";
import type { MarketingTeamMemberRole } from "@/contract/java-enums";
import {
  marketingApi,
  type MarketingDashboardParams,
} from "../api/marketing.api";
import {
  mapAlertDtoToItem,
  mapContentDtoToItem,
  mapTeamDtoToGroup,
  mapUserPerformanceDtoToStaff,
} from "../api/marketing.mapper";
import type {
  AlertRuleConfig,
  MarketingAlertItem,
  MarketingContentItem,
  MarketingGroup,
  MarketingLead,
  MarketingStaffMember,
} from "../domain/marketing.types";

interface MarketingStoreState {
  isLoading: boolean;
  error: string | null;
  monthlyPaidCount: number;
  monthlyPaidTarget: number;
  weeklyContentDone: number;
  weeklyContentTarget: number;
  alerts: MarketingAlertItem[];
  leads: MarketingLead[];
  contents: MarketingContentItem[];
  staff: MarketingStaffMember[];
  groups: MarketingGroup[];
  groupsTotalCount: number;
  isGroupsLoading: boolean;
  groupsError: string | null;
  alertRules: AlertRuleConfig[];

  fetchOverview: (params?: MarketingDashboardParams) => Promise<void>;
  fetchGroups: (params?: {
    keyword?: string;
    status?: string;
    page?: number;
    size?: number;
  }) => Promise<void>;
  fetchContents: () => Promise<void>;
  fetchStaff: (params?: MarketingDashboardParams) => Promise<void>;
  fetchLeads: () => Promise<void>;
  addStaffMember: (input: {
    teamId: string;
    userId: string;
    role: MarketingTeamMemberRole;
  }) => Promise<void>;
  createTeam: (input: { name: string; description?: string }) => Promise<void>;
  reassignLead: (leadId: string, staffId: string) => void;
  scheduleLeadCare: (leadId: string, nextCareAt: string) => void;
  updateStaffTarget: (staffId: string, monthlyTarget: number) => void;
  createGroup: (name: string, leaderId: string, monthlyTarget: number) => void;
  toggleAlertRule: (ruleId: string) => void;
  updateGoals: (monthlyPaidTarget: number, weeklyContentTarget: number) => void;
}

export const useMarketingStore = create<MarketingStoreState>((set, get) => ({
  isLoading: false,
  error: null,
  monthlyPaidCount: 0,
  monthlyPaidTarget: 0,
  weeklyContentDone: 0,
  weeklyContentTarget: 0,
  alerts: [],
  leads: [],
  contents: [],
  staff: [],
  groups: [],
  groupsTotalCount: 0,
  isGroupsLoading: false,
  groupsError: null,
  alertRules: [],

  fetchOverview: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const [overview, alertsData] = await Promise.all([
        marketingApi.getDashboardOverview(params),
        marketingApi.getDashboardAlerts(params),
      ]);
      set({
        isLoading: false,
        monthlyPaidCount: Number(overview?.monthlyPaidCount ?? overview?.paidCount ?? get().monthlyPaidCount),
        monthlyPaidTarget: Number(overview?.monthlyPaidTarget ?? overview?.paidTarget ?? get().monthlyPaidTarget),
        weeklyContentDone: Number(overview?.weeklyContentDone ?? overview?.contentCount ?? get().weeklyContentDone),
        weeklyContentTarget: Number(overview?.weeklyContentTarget ?? overview?.contentTarget ?? get().weeklyContentTarget),
        alerts: Array.isArray(alertsData) ? alertsData.map(mapAlertDtoToItem) : get().alerts,
      });
    } catch (err) {
      set({ isLoading: false, error: err instanceof Error ? err.message : "Không thể tải tổng quan Marketing" });
    }
  },

  fetchGroups: async (params) => {
    set({ isGroupsLoading: true, groupsError: null });
    try {
      const data = await marketingApi.getTeams({ page: 0, size: 50, ...params });
      const list = Array.isArray(data) ? data : (data?.content ?? []);
      const totalElements =
        !Array.isArray(data) && typeof data?.totalElements === "number"
          ? data.totalElements
          : list.length;
      set({
        isGroupsLoading: false,
        groups: list.map(mapTeamDtoToGroup),
        groupsTotalCount: params?.keyword?.trim()
          ? get().groupsTotalCount
          : totalElements,
      });
    } catch (err) {
      set({
        isGroupsLoading: false,
        groupsError:
          err instanceof Error
            ? err.message
            : "Không thể tải danh sách nhóm đội",
      });
    }
  },

  fetchContents: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await marketingApi.getContents();
      const list = Array.isArray(data) ? data : data?.content ?? [];
      set({ isLoading: false, contents: list.map(mapContentDtoToItem) });
    } catch (err) {
      set({ isLoading: false, error: err instanceof Error ? err.message : "Không thể tải danh sách nội dung" });
    }
  },

  fetchStaff: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const data = await marketingApi.getUsersPerformance(params);
      const list = Array.isArray(data) ? data : [];
      set({ isLoading: false, staff: list.map(mapUserPerformanceDtoToStaff) });
    } catch (err) {
      set({ isLoading: false, error: err instanceof Error ? err.message : "Không thể tải hiệu suất nhân sự" });
    }
  },

  fetchLeads: async () => {
    try {
      const data = await marketingApi.getLeads();
      const list = Array.isArray(data) ? data : data?.content ?? [];
      if (list.length > 0) {
        set({ leads: list });
      }
    } catch {
      // MarketingLeadController chưa có trên backend — giữ fallback hiện tại
    }
  },

  addStaffMember: async ({ teamId, userId, role }) => {
    await marketingApi.addTeamMember(teamId, { userId, role });
    await Promise.all([get().fetchStaff(), get().fetchGroups()]);
  },

  createTeam: async ({ name, description }) => {
    await marketingApi.createTeam({
      name: name.trim(),
      description: description?.trim() || undefined,
    });
    await get().fetchGroups();
  },

  reassignLead: (leadId, staffId) => {
    const targetStaff = get().staff.find((s) => s.id === staffId);
    if (!targetStaff) return;

    set((state) => ({
      leads: state.leads.map((lead) => {
        if (lead.id !== leadId) return lead;
        const nextStep = lead.timeline.length + 1;
        return {
          ...lead,
          assigneeId: targetStaff.id,
          assigneeName: targetStaff.name,
          updatedLabel: "Vừa xong",
          timeline: [
            ...lead.timeline,
            {
              id: `t-${Date.now()}`,
              step: nextStep,
              title: `Chuyển phụ trách cho ${targetStaff.name}`,
              meta: "Hôm nay · Cập nhật phân công",
            },
          ],
        };
      }),
    }));
  },

  scheduleLeadCare: (leadId, nextCareAt) => {
    set((state) => ({
      leads: state.leads.map((lead) => {
        if (lead.id !== leadId) return lead;
        const nextStep = lead.timeline.length + 1;
        return {
          ...lead,
          nextCareAt,
          isOverdueCare: false,
          updatedLabel: "Vừa xong",
          timeline: [
            ...lead.timeline,
            {
              id: `t-${Date.now()}`,
              step: nextStep,
              title: "Đặt lịch chăm sóc mới",
              meta: `${nextCareAt} · ${lead.assigneeName}`,
            },
          ],
        };
      }),
    }));
  },

  updateStaffTarget: (staffId, monthlyTarget) => {
    set((state) => ({
      staff: state.staff.map((member) =>
        member.id === staffId ? { ...member, monthlyTarget } : member,
      ),
    }));
  },

  createGroup: (name, leaderId, monthlyTarget) => {
    const leader = get().staff.find((s) => s.id === leaderId) ?? get().staff[0];
    const newGroup: MarketingGroup = {
      id: `group-${Date.now()}`,
      name: name.trim(),
      memberCount: 1,
      leaderId: leader.id,
      leaderName: leader.name,
      monthlyPaid: 0,
      monthlyTarget,
      weeklyContentDone: 0,
      weeklyContentTarget: 10,
    };

    set((state) => ({
      groups: [...state.groups, newGroup],
    }));
  },

  toggleAlertRule: (ruleId) => {
    set((state) => ({
      alertRules: state.alertRules.map((rule) =>
        rule.id === ruleId ? { ...rule, enabled: !rule.enabled } : rule,
      ),
    }));
  },

  updateGoals: (monthlyPaidTarget, weeklyContentTarget) => {
    set({ monthlyPaidTarget, weeklyContentTarget });
  },
}));
