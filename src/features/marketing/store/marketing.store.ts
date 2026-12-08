import { allMarketingPages, fetchMarketingRoster } from "../services/marketingRoster";
import { create } from "zustand";
import { type InfiniteData } from "@tanstack/react-query";
import { queryClient } from "@/infrastructure/query/queryClient";
import type { PageResponse } from "@/infrastructure/http/pagination.types";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import type { MarketingTeamOption } from "../api/socialAccounts.api";
import type { MarketingTeamMemberRole } from "@/contract/java-enums";
import {
  marketingApi,
  type MarketingDashboardParams,
  type MarketingTeamMemberResponse,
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
  membersByTeam: Record<string, MarketingTeamMemberResponse[]>;
  cacheTeamMembers: (teamId: string, members: MarketingTeamMemberResponse[]) => void;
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
  groupsParams: { keyword?: string; status?: string };
  alertRules: AlertRuleConfig[];

  fetchOverview: (params?: MarketingDashboardParams) => Promise<void>;
  fetchGroups: (params?: {
    keyword?: string;
    status?: string;
    page?: number;
    size?: number;
  }) => Promise<void>;
  fetchContents: () => Promise<void>;
  cacheContent: (response: Record<string, any>) => void;
  fetchStaff: (params?: MarketingDashboardParams) => Promise<void>;
  fetchLeads: () => Promise<void>;
  addStaffMember: (input: {
    teamId: string;
    userId: string;
    personId: string;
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
  membersByTeam: {},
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
  groupsParams: {},
  alertRules: [],

  cacheTeamMembers: (teamId, members) => {
    set(state => {
      const membersByTeam = {...state.membersByTeam, [teamId]: members.filter(m => !m.leftAt)};
      const leader = membersByTeam[teamId].find(m => m.role === "LEADER");
      const groups = state.groups.map(group => group.id === teamId ? {...group,
        memberCount: membersByTeam[teamId].length, leaderId: leader?.userId ?? "",
        leaderName: leader?.fullName ?? "Chưa phân công"} : group);
      const users = new Map<string, MarketingStaffMember>();
      for (const [id, rows] of Object.entries(membersByTeam)) {
        for (const member of rows) {
          const prior = users.get(member.userId);
          const name = groups.find(g => g.id === id)?.name ?? id;
          if (prior) { prior.groupIds?.push(id); prior.groupName += ", " + name; }
          else users.set(member.userId, {...(state.staff.find(item => item.id === member.userId)
            ?? mapUserPerformanceDtoToStaff({userId: member.userId})),
            name: member.fullName || member.userId, groupId: id, groupIds: [id], groupName: name});
        }
      }
      return {membersByTeam, groups, staff: [...users.values()]};
    });
  },

  fetchOverview: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const [overview, alertsData] = await Promise.all([
        marketingApi.getDashboardOverview(params),
        marketingApi.getDashboardAlerts(params),
      ]);
      set({
        isLoading: false,
        monthlyPaidCount: overview.recruitment.paidEnrollmentCount,
        monthlyPaidTarget: overview.recruitmentTarget ?? 0,
        weeklyContentDone: overview.kpi.find(p => p.target.targetType === 'CONTENT_PUBLISHED' && p.target.periodType === 'WEEKLY')?.actualValue ?? 0,
        weeklyContentTarget: overview.kpi.find(p => p.target.targetType === 'CONTENT_PUBLISHED' && p.target.periodType === 'WEEKLY')?.target.targetValue ?? 0,
        alerts: Array.isArray(alertsData) ? alertsData.map(mapAlertDtoToItem) : get().alerts,
      });
    } catch (err) {
      set({ isLoading: false, error: err instanceof Error ? err.message : "Không thể tải tổng quan Marketing" });
    }
  },

  fetchGroups: async (params) => {
    set({ isGroupsLoading: true, groupsError: null, groupsParams: params ?? {} });
    try {
      const roster = await fetchMarketingRoster();
      const list = roster.map(({team, members}) => {
        const leader = members.find(member => member.role === "LEADER");
        return {...team, memberCount: members.length, leaderId: leader?.userId, leaderName: leader?.fullName};
      });
      const data = { totalElements: list.length };
      const totalElements =
        !Array.isArray(data) && typeof data?.totalElements === "number"
          ? data.totalElements
          : list.length;
      set({
        isGroupsLoading: false,
        membersByTeam: Object.fromEntries(roster.map(entry => [entry.team.marketingTeamId, entry.members])),
        groups: list.map(mapTeamDtoToGroup).filter(group =>
          (!params?.keyword || group.name.toLowerCase().includes(params.keyword.trim().toLowerCase()))
          && (!params?.status || group.status === params.status)),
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

  cacheContent: (response) => {
    const item = mapContentDtoToItem(response);
    set(state => ({ contents: state.contents.some(existing => existing.id === item.id)
      ? state.contents.map(existing => existing.id === item.id ? item : existing)
      : [item, ...state.contents] }));
  },

  fetchStaff: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const [roster, performance] = await Promise.all([
        fetchMarketingRoster(),
        allMarketingPages(page => marketingApi.getUsersPerformance({...params, page, size: 100})),
      ]);
      const metrics = new Map(performance.map(row => [String(row.subjectId ?? row.userId), row]));
      const staffByUser = new Map<string, MarketingStaffMember>();
      for (const {team, members} of roster) {
        if (params?.teamId && String(params.teamId) !== team.marketingTeamId) continue;
        for (const member of members) {
          const existing = staffByUser.get(member.userId);
          if (existing) {
            existing.groupIds?.push(team.marketingTeamId);
            existing.groupName += ", " + team.name;
          } else {
            staffByUser.set(member.userId, {
              ...mapUserPerformanceDtoToStaff({...metrics.get(member.userId), userId: member.userId,
                fullName: member.fullName, teamId: team.marketingTeamId, teamName: team.name}),
              groupIds: [team.marketingTeamId],
            });
          }
        }
      }
      set(state => ({ membersByTeam: Object.fromEntries(roster.map(entry => [entry.team.marketingTeamId, entry.members])), isLoading: false, staff: [...staffByUser.values()], groups: state.groups.map(group => {
        const entry = roster.find(({team}) => team.marketingTeamId === group.id);
        if (!entry) return group;
        const leader = entry.members.find(member => member.role === "LEADER");
        return {...group, memberCount: entry.members.length, leaderId: leader?.userId ?? "", leaderName: leader?.fullName ?? "Chưa phân công"};
      }) }));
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

  addStaffMember: async ({ teamId, userId, personId, role }) => {
    const response = await marketingApi.addTeamMember(teamId, { userId, personId, role });
    const rows = get().membersByTeam[teamId] ?? [];
    get().cacheTeamMembers(teamId, [...rows.filter(m => m.marketingTeamMemberId !== response.marketingTeamMemberId), response]);
  },

  createTeam: async ({ name, description }) => {
    const auth = useAuthStore.getState();
    const queryKey = ["marketing-social-teams", auth.activeTenant?.tenantId, auth.user?.userId];
    const response = await marketingApi.createTeam({
      name: name.trim(),
      description: description?.trim() || undefined,
    });
    const group = mapTeamDtoToGroup(response);
    set(state => {
      const exists = state.groups.some(item => item.id === group.id);
      const matches = (!state.groupsParams.keyword || group.name.toLowerCase().includes(state.groupsParams.keyword.trim().toLowerCase()))
        && (!state.groupsParams.status || group.status === state.groupsParams.status);
      return {
        groups: exists ? state.groups.map(item => item.id === group.id ? group : item)
          : matches ? [group, ...state.groups] : state.groups,
        groupsTotalCount: state.groupsTotalCount + (exists ? 0 : 1),
      };
    });
    await queryClient.cancelQueries({ queryKey });
    queryClient.setQueriesData<InfiniteData<PageResponse<MarketingTeamOption>, number>>({ queryKey }, old => {
      if (!old?.pages.length) return old;
      const exists = old.pages.some(page => page.content.some(team => team.marketingTeamId === group.id));
      return { ...old, pages: old.pages.map((page, index) => {
        const content = page.content.map(team => team.marketingTeamId === group.id ? { marketingTeamId: group.id, name: group.name } : team);
        if (!exists && index === 0) content.unshift({ marketingTeamId: group.id, name: group.name });
        const totalElements = page.totalElements + (exists ? 0 : 1);
        const totalPages = Math.ceil(totalElements / page.pageSize);
        return { ...page, content, totalElements, totalPages, last: page.pageNumber >= totalPages - 1, empty: content.length === 0 };
      }) };
    });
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
