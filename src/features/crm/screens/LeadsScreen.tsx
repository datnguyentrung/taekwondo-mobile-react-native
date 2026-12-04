import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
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
import {
  AdminAddIconButton,
  AdminSearchField,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, activeEffect, radii } from "@/theme";

import { useCrmTenantId, useLeadsQuery } from "../queries/crm.queries";
import { Tuning } from "reicon-react-native";

type LeadsScreenProps = {
  initialStatus?: LeadStatus;
  initialSource?: LeadAcquisitionSource;
};

export function LeadsScreen({
  initialStatus,
  initialSource,
}: LeadsScreenProps) {
  const tenantId = useCrmTenantId();
  const canCreate = useCan(Permission.LEAD_CREATE);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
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
    page,
    size: 20,
  });

  const leads = query.data?.content ?? [];
  const appliedFilterCount = Number(Boolean(status)) + Number(Boolean(source));
  const filterGroups: MultiSelectFilterGroup[] = [
    {
      key: "status",
      title: "Trạng thái",
      options: LeadStatusContract.options.map((option) => ({
        value: option.code,
        label: option.label,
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
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/marketing/leads/${item.leadId}`)}
            style={({ pressed }) => [
              styles.card,
              activeEffect(pressed, "pressedScale"),
            ]}
          >
            <View style={styles.cardTop}>
              <ThemedText style={styles.name}>{item.fullName}</ThemedText>
              <ThemedText type="caption" style={styles.badge}>
                {LeadStatusContract.getLabel(item.status)}
              </ThemedText>
            </View>
            <ThemedText type="caption" style={styles.meta}>
              {item.phoneNumber}
              {item.referredByUserName
                ? ` • GT: ${item.referredByUserName}`
                : ""}
            </ThemedText>
          </Pressable>
        )}
        ListEmptyComponent={
          query.isLoading ? (
            <ActivityIndicator
              style={styles.loader}
              color={Colors.light.primary}
            />
          ) : query.isError ? (
            <Pressable
              onPress={() => void query.refetch()}
              style={styles.emptyBox}
            >
              <ThemedText style={styles.errorText}>
                Không tải được danh sách ghi danh. Chạm để thử lại.
              </ThemedText>
            </Pressable>
          ) : (
            <View style={styles.emptyBox}>
              <ThemedText style={styles.meta}>
                Chưa có hồ sơ ghi danh phù hợp.
              </ThemedText>
            </View>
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
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
  searchField: { flex: 1, minWidth: 0 },
  loader: { marginTop: 32 },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.lg,
    padding: 14,
    gap: 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.light.divider,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  name: { fontWeight: "700", fontSize: 16 },
  badge: { color: Colors.light.primary, fontWeight: "700" },
  meta: { color: Colors.light.textSecondary },
  emptyBox: { paddingVertical: 32, alignItems: "center" },
  errorText: { color: Colors.light.primary },
  pagination: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  pageBtn: { color: Colors.light.primary, fontWeight: "600" },
});
