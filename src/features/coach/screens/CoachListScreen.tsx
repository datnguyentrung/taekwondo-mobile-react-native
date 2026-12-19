import { useRouter } from "expo-router";
import { useMemo, useState } from "react";

import { PersonListView } from "@/features/person/components/PersonListView";
import type {
  Belt,
  PersonStatus,
} from "@/features/person/constants/person.constants";
import {
  ALL_BELTS,
  BeltLabel,
} from "@/features/person/constants/person.constants";
import { useCoaches } from "@/features/person/queries/personQueries";
import {
  toggleMultiSelectFilterValue,
  type MultiSelectFilterGroup,
} from "@/shared/ui/MultiSelectFilterContent";

export type CoachMultiFilterState = {
  statuses: readonly PersonStatus[];
  genders: readonly ("true" | "false")[];
  belts: readonly Belt[];
};

const emptyCoachFilters: CoachMultiFilterState = {
  statuses: [],
  genders: [],
  belts: [],
};

const COACH_TABS = [
  { value: "all", label: "Tất cả" },
  { value: "active", label: "Đang hoạt động" },
  { value: "inactive", label: "Tạm dừng" },
] as const;

type CoachListTab = (typeof COACH_TABS)[number]["value"];

export function CoachListScreen() {
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<CoachListTab>("active");

  const [filters, setFilters] =
    useState<CoachMultiFilterState>(emptyCoachFilters);
  const [draftFilters, setDraftFilters] =
    useState<CoachMultiFilterState>(emptyCoachFilters);

  const appliedCount =
    filters.statuses.length + filters.genders.length + filters.belts.length;

  const queryStatus: PersonStatus | undefined = useMemo(() => {
    if (filters.statuses.length === 1) return filters.statuses[0];
    if (activeTab === "active") return "ACTIVE";
    if (activeTab === "inactive") return "INACTIVE";
    return undefined;
  }, [activeTab, filters.statuses]);

  const queryGender =
    filters.genders.length === 1 ? filters.genders[0] === "true" : undefined;
  const queryBelt = filters.belts.length === 1 ? filters.belts[0] : undefined;

  const trimmedSearch = searchQuery.trim();

  const coachesQuery = useCoaches({
    search: trimmedSearch || undefined,
    status: queryStatus,
    gender: queryGender,
    currentBelt: queryBelt,
  });

  const rawCoaches = coachesQuery.data?.content ?? [];

  const visibleCoaches = useMemo(() => {
    let list = rawCoaches;

    if (trimmedSearch) {
      const q = trimmedSearch.toLowerCase();
      list = list.filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          (s.personCode && s.personCode.toLowerCase().includes(q)),
      );
    }

    if (filters.statuses.length === 0) {
      if (activeTab === "active") {
        list = list.filter((s) => s.status === "ACTIVE");
      } else if (activeTab === "inactive") {
        list = list.filter((s) => s.status !== "ACTIVE");
      }
    } else if (filters.statuses.length > 1) {
      list = list.filter((s) => filters.statuses.includes(s.status));
    }

    if (filters.genders.length > 0 && filters.genders.length < 2) {
      const g = filters.genders[0] === "true";
      list = list.filter((s) => Boolean(s.gender) === g);
    }

    if (filters.belts.length > 1) {
      list = list.filter((s) => filters.belts.includes(s.currentBelt));
    }

    return list;
  }, [rawCoaches, activeTab, filters, trimmedSearch]);

  const filterGroups: readonly MultiSelectFilterGroup[] = [
    {
      key: "statuses",
      title: "Trạng thái",
      options: [
        { value: "ACTIVE", label: "Đang hoạt động" },
        { value: "INACTIVE", label: "Tạm dừng" },
        { value: "SUSPENDED", label: "Đình chỉ" },
      ],
      selectedValues: draftFilters.statuses,
      onToggle: (val) =>
        setDraftFilters((prev) => ({
          ...prev,
          statuses: toggleMultiSelectFilterValue(
            prev.statuses,
            val as PersonStatus,
          ),
        })),
      onSelectAll: () =>
        setDraftFilters((prev) => ({
          ...prev,
          statuses: ["ACTIVE", "INACTIVE", "SUSPENDED"],
        })),
      onClear: () => setDraftFilters((prev) => ({ ...prev, statuses: [] })),
    },
    {
      key: "genders",
      title: "Giới tính",
      options: [
        { value: "true", label: "Nam" },
        { value: "false", label: "Nữ" },
      ],
      selectedValues: draftFilters.genders,
      onToggle: (val) =>
        setDraftFilters((prev) => ({
          ...prev,
          genders: toggleMultiSelectFilterValue(
            prev.genders,
            val as "true" | "false",
          ),
        })),
      onSelectAll: () =>
        setDraftFilters((prev) => ({
          ...prev,
          genders: ["true", "false"],
        })),
      onClear: () => setDraftFilters((prev) => ({ ...prev, genders: [] })),
    },
    {
      key: "belts",
      title: "Cấp đai",
      options: ALL_BELTS.map((belt) => ({
        value: belt,
        label: `${BeltLabel[belt]} (${belt})`,
      })),
      selectedValues: draftFilters.belts,
      onToggle: (val) =>
        setDraftFilters((prev) => ({
          ...prev,
          belts: toggleMultiSelectFilterValue(prev.belts, val as Belt),
        })),
      onSelectAll: () =>
        setDraftFilters((prev) => ({
          ...prev,
          belts: ALL_BELTS,
        })),
      onClear: () => setDraftFilters((prev) => ({ ...prev, belts: [] })),
    },
  ];

  return (
    <PersonListView
      kind="coach"
      title="Huấn luyện viên"
      items={visibleCoaches}
      activeTab={activeTab}
      tabs={COACH_TABS}
      onChangeTab={setActiveTab}
      searchQuery={searchQuery}
      onChangeSearchQuery={setSearchQuery}
      searchPlaceholder="Tìm theo họ tên, mã..."
      searchAccessibilityLabel="Tìm kiếm huấn luyện viên"
      createAccessibilityLabel="Tạo huấn luyện viên"
      filterButtonTestID="coach-list-filter-button"
      filterAccessibilityLabel="Lọc danh sách huấn luyện viên"
      appliedFilterCount={appliedCount}
      filterGroups={filterGroups}
      onOpenFilter={() => setDraftFilters(filters)}
      onResetFilters={() => setDraftFilters(emptyCoachFilters)}
      onApplyFilters={() => setFilters(draftFilters)}
      isInitialLoading={coachesQuery.isLoading}
      isRefreshing={coachesQuery.isRefetching}
      onRefresh={() => void coachesQuery.refetch()}
      emptyFilteredMessage="Không tìm thấy huấn luyện viên phù hợp với bộ lọc."
      emptyDefaultMessage="Chưa có huấn luyện viên trong trạng thái này."
      footerNoteText="Chọn huấn luyện viên để xem thông tin chi tiết."
      onPressItem={(coach) =>
        router.push(`/students/${coach.personId}?personType=coach`)
      }
    />
  );
}
