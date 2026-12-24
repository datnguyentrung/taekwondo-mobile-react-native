import { useRouter } from "expo-router";
import { useMemo, useState } from "react";

import {
  AnnouncementSelectableRow,
  AnnouncementSelectionBar,
  usePersonAnnouncementSelection,
} from "@/features/announcement";
import { PersonListItem } from "@/features/person/components/PersonListItem";
import { PersonListView } from "@/features/person/components/PersonListView";
import type {
  Belt,
  PersonStatus,
} from "@/features/person/constants/person.constants";
import {
  ALL_BELTS,
  BeltLabel,
} from "@/features/person/constants/person.constants";
import {
  useCoaches,
  useInfiniteStudents,
} from "@/features/person/queries/personQueries";
import { StudentListItem } from "@/features/student/components/StudentListItem";
import { useShortListPrefetch } from "@/infrastructure/query/useShortListPrefetch";
import { useDebounce } from "@/shared/hooks/useDebounce";
import {
  toggleMultiSelectFilterValue,
  type MultiSelectFilterGroup,
} from "@/shared/ui/MultiSelectFilterContent";

export type StudentMultiFilterState = {
  statuses: readonly PersonStatus[];
  genders: readonly ("true" | "false")[];
  belts: readonly Belt[];
};

const PERSON_GROUP_TABS = [
  { value: "student", label: "Học viên" },
  { value: "coach", label: "HLV" },
] as const;

export type PersonListGroupTab = (typeof PERSON_GROUP_TABS)[number]["value"];

const emptyPersonFilters: StudentMultiFilterState = {
  statuses: [],
  genders: [],
  belts: [],
};

const defaultPersonFilters: StudentMultiFilterState = {
  statuses: ["ACTIVE"],
  genders: [],
  belts: [],
};

export function StudentListScreen({
  initialTab = "student",
}: {
  initialTab?: PersonListGroupTab;
} = {}) {
  const router = useRouter();
  const announceSelection = usePersonAnnouncementSelection("student-list");

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<PersonListGroupTab>(initialTab);
  const isStudentTab = activeTab === "student";

  const [filters, setFilters] =
    useState<StudentMultiFilterState>(defaultPersonFilters);
  const [draftFilters, setDraftFilters] =
    useState<StudentMultiFilterState>(defaultPersonFilters);

  const appliedCount =
    filters.statuses.length + filters.genders.length + filters.belts.length;

  const queryStatus: PersonStatus | undefined =
    filters.statuses.length === 1 ? filters.statuses[0] : undefined;

  const queryGender =
    filters.genders.length === 1 ? filters.genders[0] === "true" : undefined;
  const queryBelt = filters.belts.length === 1 ? filters.belts[0] : undefined;

  const trimmedSearch = useDebounce(searchQuery.trim(), 400);

  const studentsQuery = useInfiniteStudents({
    search: trimmedSearch || undefined,
    status: queryStatus,
    gender: queryGender,
    currentBelt: queryBelt,
  });

  const coachesQuery = useCoaches({
    search: trimmedSearch || undefined,
    status: queryStatus,
    gender: queryGender,
    currentBelt: queryBelt,
  });

  const rawItems = isStudentTab
    ? studentsQuery.items
    : (coachesQuery.data?.content ?? []);

  const visibleItems = useMemo(() => {
    let list = rawItems;

    if (trimmedSearch) {
      const q = trimmedSearch.toLowerCase();
      list = list.filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          (s.personCode && s.personCode.toLowerCase().includes(q)),
      );
    }

    if (filters.statuses.length > 1) {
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
  }, [rawItems, filters, trimmedSearch]);

  const filterGroups: readonly MultiSelectFilterGroup[] = [
    {
      key: "statuses",
      title: "Trạng thái",
      options: isStudentTab
        ? [
            { value: "ACTIVE", label: "Đang học" },
            { value: "INACTIVE", label: "Bảo lưu" },
            { value: "SUSPENDED", label: "Tạm ngưng" },
          ]
        : [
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

  const shortListPrefetch = useShortListPrefetch({
    identity: JSON.stringify({
      activeTab,
      trimmedSearch,
      queryStatus,
      queryGender,
      queryBelt,
    }),
    hasNextPage: isStudentTab ? Boolean(studentsQuery.hasNextPage) : false,
    isFetchingNextPage: isStudentTab ? studentsQuery.isFetchingNextPage : false,
    loadNextPage: studentsQuery.loadNextPage,
  });

  const handleChangeTab = (nextTab: PersonListGroupTab) => {
    if (nextTab === activeTab) return;
    if (announceSelection.selecting) {
      announceSelection.cancel();
    }
    setActiveTab(nextTab);
  };

  return (
    <PersonListView
      kind={activeTab}
      title="Học viên & HLV"
      items={visibleItems}
      activeTab={activeTab}
      tabs={PERSON_GROUP_TABS}
      onChangeTab={handleChangeTab}
      searchQuery={searchQuery}
      onChangeSearchQuery={setSearchQuery}
      searchPlaceholder={
        isStudentTab ? "Tìm theo họ tên, mã, SĐT..." : "Tìm theo họ tên, mã..."
      }
      searchAccessibilityLabel={
        isStudentTab ? "Tìm kiếm học viên" : "Tìm kiếm huấn luyện viên"
      }
      createAccessibilityLabel={
        isStudentTab ? "Tạo học viên" : "Tạo huấn luyện viên"
      }
      filterButtonTestID={
        isStudentTab ? "student-list-filter-button" : "coach-list-filter-button"
      }
      filterAccessibilityLabel={
        isStudentTab
          ? "Lọc danh sách học viên"
          : "Lọc danh sách huấn luyện viên"
      }
      appliedFilterCount={appliedCount}
      filterGroups={filterGroups}
      onOpenFilter={() => setDraftFilters(filters)}
      onResetFilters={() => setDraftFilters(emptyPersonFilters)}
      onApplyFilters={() => setFilters(draftFilters)}
      isInitialLoading={
        isStudentTab ? studentsQuery.isInitialLoading : coachesQuery.isLoading
      }
      isRefreshing={
        isStudentTab ? studentsQuery.isRefreshing : coachesQuery.isRefetching
      }
      onRefresh={() =>
        void (isStudentTab
          ? studentsQuery.refreshFirstPage()
          : coachesQuery.refetch())
      }
      isFetchingNextPage={isStudentTab ? studentsQuery.isFetchingNextPage : false}
      isLoadMoreError={isStudentTab ? studentsQuery.isLoadMoreError : false}
      onLoadMore={
        isStudentTab ? () => void studentsQuery.loadNextPage() : undefined
      }
      onRetryNextPage={
        isStudentTab ? () => void studentsQuery.retryNextPage() : undefined
      }
      onListLayout={shortListPrefetch.onLayout}
      onListContentSizeChange={shortListPrefetch.onContentSizeChange}
      emptyFilteredMessage={
        isStudentTab
          ? "Không tìm thấy học viên phù hợp với bộ lọc."
          : "Không tìm thấy huấn luyện viên phù hợp với bộ lọc."
      }
      emptyDefaultMessage={
        isStudentTab
          ? "Chưa có học viên trong trạng thái này."
          : "Chưa có huấn luyện viên trong trạng thái này."
      }
      footerNoteText={
        isStudentTab
          ? "Chọn học viên để xem hồ sơ, số dư học phí và khóa học."
          : "Chọn huấn luyện viên để xem thông tin chi tiết."
      }
      extraData={announceSelection.ids}
      floatingContent={
        announceSelection.canSelect ? (
          <AnnouncementSelectionBar
            selecting={announceSelection.selecting}
            selectedCount={announceSelection.ids.length}
            maxTargets={announceSelection.maxTargets}
            noun={isStudentTab ? "học viên" : "HLV"}
            startLabel={
              isStudentTab
                ? "Chọn nhiều học viên để gửi"
                : "Chọn nhiều HLV để gửi"
            }
            onStart={announceSelection.start}
            onCancel={announceSelection.cancel}
            onSend={announceSelection.send}
            sendDisabled={announceSelection.sendDisabled}
          />
        ) : undefined
      }
      onPressItem={(person) =>
        announceSelection.selecting
          ? announceSelection.toggle(person)
          : isStudentTab
            ? router.push(
                `/students/${person.personId}?title=${encodeURIComponent(person.fullName)}` as any,
              )
            : router.push(`/students/${person.personId}?personType=coach`)
      }
      renderItem={
        isStudentTab
          ? (student, onPress) =>
              announceSelection.selecting ? (
                <AnnouncementSelectableRow
                  selected={announceSelection.ids.includes(student.personId)}
                  label={`Chọn học viên ${student.fullName}`}
                  onPress={onPress}
                >
                  <StudentListItem student={student} onPress={onPress} />
                </AnnouncementSelectableRow>
              ) : (
                <StudentListItem student={student} onPress={onPress} />
              )
          : announceSelection.selecting
            ? (coach, onPress) => (
                <AnnouncementSelectableRow
                  selected={announceSelection.ids.includes(coach.personId)}
                  label={`Chọn HLV ${coach.fullName}`}
                  onPress={onPress}
                >
                  <PersonListItem person={coach} onPress={onPress} />
                </AnnouncementSelectableRow>
              )
            : undefined
      }
    />
  );
}
