import { useRouter } from "expo-router";
import { useMemo, useState } from "react";

import {
  AnnouncementSelectableRow,
  AnnouncementSelectionBar,
  usePersonAnnouncementSelection,
} from "@/features/announcement";
import { PersonListView } from "@/features/person/components/PersonListView";
import type {
  Belt,
  PersonStatus,
} from "@/features/person/constants/person.constants";
import {
  ALL_BELTS,
  BeltLabel,
} from "@/features/person/constants/person.constants";
import { useInfiniteStudents } from "@/features/person/queries/personQueries";
import { StudentListItem } from "@/features/student/components/StudentListItem";
import {
  STUDENT_TABS,
  type StudentListTab,
} from "@/features/student/utils/studentListViewModel";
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

const emptyStudentFilters: StudentMultiFilterState = {
  statuses: [],
  genders: [],
  belts: [],
};

export function StudentListScreen() {
  const router = useRouter();
  const announceSelection = usePersonAnnouncementSelection("student-list");

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<StudentListTab>("learning");

  const [filters, setFilters] =
    useState<StudentMultiFilterState>(emptyStudentFilters);
  const [draftFilters, setDraftFilters] =
    useState<StudentMultiFilterState>(emptyStudentFilters);

  const appliedCount =
    filters.statuses.length + filters.genders.length + filters.belts.length;

  const queryStatus: PersonStatus | undefined = useMemo(() => {
    if (filters.statuses.length === 1) return filters.statuses[0];
    if (activeTab === "learning") return "ACTIVE";
    if (activeTab === "paused") return "INACTIVE";
    return undefined;
  }, [activeTab, filters.statuses]);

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

  const rawStudents = studentsQuery.items;

  const visibleStudents = useMemo(() => {
    let list = rawStudents;

    if (trimmedSearch) {
      const q = trimmedSearch.toLowerCase();
      list = list.filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          (s.personCode && s.personCode.toLowerCase().includes(q)),
      );
    }

    if (filters.statuses.length === 0) {
      if (activeTab === "learning") {
        list = list.filter((s) => s.status === "ACTIVE");
      } else if (activeTab === "paused") {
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
  }, [rawStudents, activeTab, filters, trimmedSearch]);

  const filterGroups: readonly MultiSelectFilterGroup[] = [
    {
      key: "statuses",
      title: "Trạng thái",
      options: [
        { value: "ACTIVE", label: "Đang học" },
        { value: "INACTIVE", label: "Bảo lưu" },
        { value: "SUSPENDED", label: "Tạm ngưng" },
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
      trimmedSearch,
      queryStatus,
      queryGender,
      queryBelt,
    }),
    hasNextPage: Boolean(studentsQuery.hasNextPage),
    isFetchingNextPage: studentsQuery.isFetchingNextPage,
    loadNextPage: studentsQuery.loadNextPage,
  });

  return (
    <PersonListView
      kind="student"
      title="Học viên"
      items={visibleStudents}
      activeTab={activeTab}
      tabs={STUDENT_TABS}
      onChangeTab={setActiveTab}
      searchQuery={searchQuery}
      onChangeSearchQuery={setSearchQuery}
      searchPlaceholder="Tìm theo họ tên, mã, SĐT..."
      searchAccessibilityLabel="Tìm kiếm học viên"
      createAccessibilityLabel="Tạo học viên"
      filterButtonTestID="student-list-filter-button"
      filterAccessibilityLabel="Lọc danh sách học viên"
      appliedFilterCount={appliedCount}
      filterGroups={filterGroups}
      onOpenFilter={() => setDraftFilters(filters)}
      onResetFilters={() => setDraftFilters(emptyStudentFilters)}
      onApplyFilters={() => setFilters(draftFilters)}
      isInitialLoading={studentsQuery.isInitialLoading}
      isRefreshing={studentsQuery.isRefreshing}
      onRefresh={() => void studentsQuery.refreshFirstPage()}
      isFetchingNextPage={studentsQuery.isFetchingNextPage}
      isLoadMoreError={studentsQuery.isLoadMoreError}
      onLoadMore={() => void studentsQuery.loadNextPage()}
      onRetryNextPage={() => void studentsQuery.retryNextPage()}
      onListLayout={shortListPrefetch.onLayout}
      onListContentSizeChange={shortListPrefetch.onContentSizeChange}
      emptyFilteredMessage="Không tìm thấy học viên phù hợp với bộ lọc."
      emptyDefaultMessage="Chưa có học viên trong trạng thái này."
      footerNoteText="Chọn học viên để xem hồ sơ, ví và khóa học."
      extraData={announceSelection.ids}
      floatingContent={
        announceSelection.canSelect ? (
          <AnnouncementSelectionBar
            selecting={announceSelection.selecting}
            selectedCount={announceSelection.ids.length}
            maxTargets={announceSelection.maxTargets}
            noun="học viên"
            startLabel="Chọn nhiều học viên để gửi"
            onStart={announceSelection.start}
            onCancel={announceSelection.cancel}
            onSend={announceSelection.send}
            sendDisabled={announceSelection.sendDisabled}
          />
        ) : undefined
      }
      onPressItem={(student) =>
        announceSelection.selecting
          ? announceSelection.toggle(student)
          : router.push(
              `/students/${student.personId}?title=${encodeURIComponent(student.fullName)}` as any,
            )
      }
      renderItem={(student, onPress) =>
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
      }
    />
  );
}
