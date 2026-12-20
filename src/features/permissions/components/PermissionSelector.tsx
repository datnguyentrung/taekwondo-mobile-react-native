import { useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AdminEmptyState, AdminSearchField } from "@/shared/ui/admin/AdministrationPrimitives";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors } from "@/theme";

import type { PermissionCatalogItem } from "../api/permission.dto";
import {
  applyCascadeRemove,
  filterAndGroupCatalog,
  planPermissionToggle,
} from "../domain/permissionSelection";
import { PermissionAccordion } from "./PermissionAccordion";

export type PermissionSelectorProps = {
  catalog: readonly PermissionCatalogItem[];
  selectedCodes: readonly string[];
  onChangeSelected: (nextCodes: string[]) => void;
  disabled?: boolean;
  searchPlaceholder?: string;
};

type PendingRemovalState = {
  target: PermissionCatalogItem;
  dependents: PermissionCatalogItem[];
};

export function PermissionSelector({
  catalog,
  selectedCodes,
  onChangeSelected,
  disabled = false,
  searchPlaceholder = "Tìm kiếm quyền...",
}: PermissionSelectorProps) {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [expandedModels, setExpandedModels] = useState<Set<string>>(() => new Set());
  const preSearchExpandedRef = useRef<Set<string> | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<PendingRemovalState | null>(null);

  const selectedSet = useMemo(() => new Set(selectedCodes), [selectedCodes]);

  const categories = useMemo(
    () => filterAndGroupCatalog(catalog, selectedSet, search),
    [catalog, search, selectedSet],
  );

  const isSearching = search.trim().length > 0;

  const handleSearchChange = (nextSearch: string) => {
    const wasSearching = search.trim().length > 0;
    const willSearch = nextSearch.trim().length > 0;

    if (!wasSearching && willSearch) {
      preSearchExpandedRef.current = new Set(expandedModels);
    } else if (wasSearching && !willSearch && preSearchExpandedRef.current) {
      setExpandedModels(preSearchExpandedRef.current);
      preSearchExpandedRef.current = null;
    }

    setSearch(nextSearch);
  };

  const toggleModelExpanded = (model: string) => {
    setExpandedModels((prev) => {
      const next = new Set(prev);
      if (next.has(model)) {
        next.delete(model);
      } else {
        next.add(model);
      }
      return next;
    });
  };

  const handleTogglePermission = (item: PermissionCatalogItem) => {
    if (disabled) return;
    const plan = planPermissionToggle(selectedCodes, item.code, catalog);

    if (plan.blockedReason) {
      toast.show({
        message: plan.blockedReason,
        variant: "error",
      });
      return;
    }

    if (plan.dependentToRemove.length > 0) {
      setPendingRemoval({
        target: item,
        dependents: plan.dependentToRemove,
      });
      return;
    }

    onChangeSelected(plan.next);
    if (plan.autoAdded.length > 0) {
      toast.show({
        message: `Đã bật kèm quyền ${plan.autoAdded.map((p) => p.label).join(", ")}`,
        variant: "info",
      });
    }
  };

  const handleConfirmRemoval = () => {
    if (!pendingRemoval) return;
    const next = applyCascadeRemove(
      selectedCodes,
      pendingRemoval.target.code,
      catalog,
    );
    setPendingRemoval(null);
    onChangeSelected(next);
  };

  const dependentBullets = pendingRemoval
    ? pendingRemoval.dependents.map((dep) => `• ${dep.label}`).join("\n")
    : "";

  return (
    <View style={styles.container}>
      <AdminSearchField
        value={search}
        onChangeText={handleSearchChange}
        placeholder={searchPlaceholder}
        clearButtonMode="while-editing"
      />
      {categories.length === 0 ? (
        <AdminEmptyState message="Không tìm thấy quyền phù hợp" />
      ) : (
        <View style={styles.categories}>
          {categories.map((category) => (
            <View key={category.category} style={styles.categorySection}>
              <View style={styles.categoryHeader}>
                <ThemedText type="caption" style={styles.categoryHeading}>
                  {category.categoryLabel.toLocaleUpperCase("vi-VN")}
                </ThemedText>
                <View style={styles.categoryDivider} />
              </View>
              <View style={styles.models}>
                {category.models.map((modelGroup) => (
                  <PermissionAccordion
                    key={modelGroup.model}
                    group={modelGroup}
                    selectedSet={selectedSet}
                    expanded={isSearching || expandedModels.has(modelGroup.model)}
                    disabled={disabled}
                    onToggleExpand={() => toggleModelExpanded(modelGroup.model)}
                    onTogglePermission={handleTogglePermission}
                  />
                ))}
              </View>
            </View>
          ))}
        </View>
      )}
      <ConfirmationDialog
        visible={Boolean(pendingRemoval)}
        title={
          pendingRemoval
            ? `Tắt quyền ${pendingRemoval.target.label}?`
            : ""
        }
        description={
          pendingRemoval
            ? `Các quyền sau phụ thuộc vào quyền này và cũng sẽ bị tắt:\n${dependentBullets}`
            : ""
        }
        confirmLabel="Xác nhận tắt"
        cancelLabel="Hủy"
        confirmVariant="danger"
        onCancel={() => setPendingRemoval(null)}
        onConfirm={handleConfirmRemoval}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  categories: {
    gap: 20,
  },
  categorySection: {
    gap: 10,
  },
  categoryHeader: {
    gap: 6,
  },
  categoryHeading: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    color: Colors.light.textSecondary,
  },
  categoryDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
  },
  models: {
    gap: 10,
  },
});
