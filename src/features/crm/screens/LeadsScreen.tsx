import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import {
  type LeadAcquisitionSource,
  LeadAcquisitionSourceContract,
  type LeadStatus,
  LeadStatusContract,
} from "@/contract/java-enums";
import { Permission, useCan } from "@/features/authorization";
import { DefaultHeaderActions } from "@/routes/navigation/components/DefaultHeaderActions";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import {
  FilterSheetActions,
  MultiSelectFilterContent,
  type MultiSelectFilterGroup,
} from "@/shared/ui/MultiSelectFilterContent";
import { SkeletonCardList } from "@/shared/ui/SkeletonCardList";
import {
  SegmentedControl,
  type SegmentedControlOption,
} from "@/shared/ui/SegmentedControl";
import {
  AdminAddIconButton,
  AdminButton,
  AdminCard,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors } from "@/theme";

import { LeadListCard } from "../components/LeadListCard";
import {
  filterLeadsLocally,
  getLeadStatusBadge,
  sortLeadsForList,
} from "../domain/leadList.domain";
import { useLeadsQuery } from "../queries/crm.queries";
import { Tuning } from "reicon-react-native";

type StaffLeadFilterMode = "referred" | "assigned";

const STAFF_LEAD_FILTER_OPTIONS: readonly SegmentedControlOption<StaffLeadFilterMode>[] =
  [
    { value: "referred", label: "Giới thiệu" },
    { value: "assigned", label: "Phụ trách tư vấn & CSKH" },
  ];

type LeadsScreenProps = {
  initialStatus?: LeadStatus;
  initialSource?: LeadAcquisitionSource;
  initialStaffId?: string;
};

export function LeadsScreen({
  initialStatus,
  initialSource,
  initialStaffId,
}: LeadsScreenProps) {
  const canCreate = useCan(Permission.LEAD_CREATE);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [staffFilterMode, setStaffFilterMode] =
    useState<StaffLeadFilterMode>("referred");
  const [status, setStatus] = useState<LeadStatus | undefined>(initialStatus);
  const [source, setSource] = useState<LeadAcquisitionSource | undefined>(
    initialSource,
  );
  const [draftStatus, setDraftStatus] = useState<LeadStatus | undefined>(
    initialStatus,
  );
  const [draftSource, setDraftSource] = useState<
    LeadAcquisitionSource | undefined
  >(initialSource);
  const [filterVisible, setFilterVisible] = useState(false);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const query = useLeadsQuery({
    search: debouncedSearch,
    status,
    acquisitionSource: source,
    ...(initialStaffId
      ? staffFilterMode === "referred"
        ? { referredByUserId: initialStaffId }
        : { assignedUserId: initialStaffId }
      : {}),
    page,
    size: 20,
  });

  const rawLeads = query.data?.content ?? [];
  const leads = useMemo(() => {
    const filtered = filterLeadsLocally(rawLeads, search).filter((lead) => {
      if (!initialStaffId) return true;
      return staffFilterMode === "referred"
        ? lead.referredByUserId === initialStaffId
        : lead.assignedUserId === initialStaffId;
    });
    return sortLeadsForList(filtered);
  }, [initialStaffId, rawLeads, search, staffFilterMode]);
  const appliedFilterCount = Number(Boolean(status)) + Number(Boolean(source));
  const hasActiveFilterOrSearch = Boolean(search.trim()) || appliedFilterCount > 0;
  const filterGroups: MultiSelectFilterGroup[] = [
    {
      key: "status",
      title: "Trạng thái",
      options: LeadStatusContract.options.map((option) => ({
        value: option.code,
        label: getLeadStatusBadge(option.code).label,
      })),
      selectedValues: draftStatus ? [draftStatus] : [],
      onToggle: (value) => {
        if (typeof value !== "string") return;
        setDraftStatus((current) =>
          current === value ? undefined : (value as LeadStatus),
        );
      },
      onSelectAll: () => setDraftStatus(undefined),
      onClear: () => setDraftStatus(undefined),
    },
    {
      key: "source",
      title: "Nền tảng tiếp cận",
      options: LeadAcquisitionSourceContract.options.map((option) => ({
        value: option.code,
        label: option.label,
      })),
      selectedValues: draftSource ? [draftSource] : [],
      onToggle: (value) => {
        if (typeof value !== "string") return;
        setDraftSource((current) =>
          current === value ? undefined : (value as LeadAcquisitionSource),
        );
      },
      onSelectAll: () => setDraftSource(undefined),
      onClear: () => setDraftSource(undefined),
    },
  ];

  const openFilter = () => {
    setDraftStatus(status);
    setDraftSource(source);
    setFilterVisible(true);
  };

  const applyFilter = () => {
    setStatus(draftStatus);
    setSource(draftSource);
    setPage(0);
    setFilterVisible(false);
  };

  const resetFilter = () => {
    setDraftStatus(undefined);
    setDraftSource(undefined);
  };

  return (
    <StackScreenLayout
      title="Ghi danh"
      scrollEnabled={false}
      refreshEnabled={false}
      rightActions={
        <>
          <HeaderActionButton
            icon={<Tuning />}
            label="Lọc ghi danh"
            badge={appliedFilterCount || undefined}
            onPress={openFilter}
            testID="leads-filter-button"
          />
          <DefaultHeaderActions />
        </>
      }
    >
      <FlatList
        data={query.isLoading || query.isError ? [] : leads}
        keyExtractor={(item) => item.leadId}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={Colors.light.primary}
            colors={[Colors.light.primary]}
          />
        }
        ListHeaderComponent={
          <View style={styles.listHeader}>
            {initialStaffId ? (
              <SegmentedControl
                options={STAFF_LEAD_FILTER_OPTIONS}
                value={staffFilterMode}
                onChange={(mode) => {
                  setStaffFilterMode(mode);
                  setPage(0);
                }}
              />
            ) : null}
            <View style={styles.searchRow}>
              <View style={styles.searchField}>
                <AdminSearchField
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Tìm theo họ tên hoặc SĐT..."
                />
              </View>
              {canCreate ? (
                <AdminAddIconButton
                  accessibilityLabel="Thêm ghi danh"
                  onPress={() => router.push("/marketing/leads/create")}
                  testID="leads-add-button"
                />
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <LeadListCard
            lead={item}
            onPress={() =>
              router.push(
                `/marketing/leads/${item.leadId}?name=${encodeURIComponent(item.fullName)}`,
              )
            }
          />
        )}
        ListEmptyComponent={
          query.isLoading ? (
            <SkeletonCardList variant="lead" count={4} />
          ) : query.isError ? (
            <AdminCard style={styles.emptyCard}>
              <ThemedText type="bodySmall" style={styles.errorText}>
                Không tải được danh sách ghi danh. Vui lòng thử lại.
              </ThemedText>
              <AdminButton
                label="Thử lại"
                variant="secondary"
                onPress={() => void query.refetch()}
              />
            </AdminCard>
          ) : hasActiveFilterOrSearch ? (
            <AdminCard style={styles.emptyCard}>
              <ThemedText type="bodySmall" style={styles.meta}>
                Không tìm thấy hồ sơ ghi danh phù hợp.
              </ThemedText>
              <AdminButton
                label="Xóa bộ lọc"
                variant="secondary"
                onPress={() => {
                  setSearch("");
                  setStatus(undefined);
                  setSource(undefined);
                  setDraftStatus(undefined);
                  setDraftSource(undefined);
                  setPage(0);
                }}
              />
            </AdminCard>
          ) : (
            <AdminCard style={styles.emptyCard}>
              <ThemedText type="bodySmall" style={styles.meta}>
                Chưa có hồ sơ ghi danh nào.
              </ThemedText>
              {canCreate ? (
                <AdminButton
                  label="+ Thêm ghi danh"
                  variant="primary"
                  onPress={() => router.push("/marketing/leads/create")}
                />
              ) : null}
            </AdminCard>
          )
        }
        ListFooterComponent={
          !query.isLoading && !query.isError && query.data && query.data.totalPages > 1 ? (
            <View style={styles.pagination}>
              <Pressable
                disabled={query.data.first}
                onPress={() => setPage((p) => Math.max(0, p - 1))}
              >
                <ThemedText style={styles.pageBtn}>Trang trước</ThemedText>
              </Pressable>
              <ThemedText type="caption">
                Trang {query.data.pageNumber + 1} / {query.data.totalPages}
              </ThemedText>
              <Pressable
                disabled={query.data.last}
                onPress={() => setPage((p) => p + 1)}
              >
                <ThemedText style={styles.pageBtn}>Trang sau</ThemedText>
              </Pressable>
            </View>
          ) : undefined
        }
      />

      <BottomSheetWindow
        visible={filterVisible}
        title="Lọc ghi danh"
        accessibilityLabel="Lọc danh sách ghi danh"
        backdropAccessibilityLabel="Đóng lọc ghi danh"
        onClose={() => setFilterVisible(false)}
        footer={
          <FilterSheetActions
            canApply
            onReset={resetFilter}
            onApply={applyFilter}
          />
        }
      >
        <MultiSelectFilterContent groups={filterGroups} />
      </BottomSheetWindow>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  listContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 12,
  },
  listHeader: {
    gap: 12,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
  searchField: { flex: 1, minWidth: 0 },
  emptyCard: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 24,
  },
  meta: { color: Colors.light.textSecondary },
  errorText: { color: Colors.light.error },
  pagination: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  pageBtn: { color: Colors.light.primary, fontWeight: "600" },
});
