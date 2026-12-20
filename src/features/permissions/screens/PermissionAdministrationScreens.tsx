import { useState, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";

import { Permission, useCan } from "@/features/authorization";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import {
  AdminButton,
  AdminCard,
  AdminChip,
  AdminEmptyState,
  AdminField,
  AdminIntro,
  AdminListRow,
  AdminLoadingState,
  AdminSearchField,
  AdminSectionHeader,
  adminStyles,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { Colors } from "@/theme";

import type {
  PermissionClassification,
  PermissionResponse,
} from "../api/permission.dto";
import { PermissionCatalogSkeleton } from "../components/PermissionSkeletons";
import { filterAndGroupCatalog } from "../domain/permissionSelection";
import {
  usePermission,
  usePermissionsCatalog,
  useUpdatePermission,
} from "../queries/permissionQueries";

function go(router: ReturnType<typeof useRouter>, path: string) {
  router.push(path as Href);
}

function usePermissionId() {
  const { permissionId } = useLocalSearchParams<{ permissionId: string }>();
  const value = Array.isArray(permissionId) ? permissionId[0] : permissionId;
  const id = Number(value);
  return Number.isFinite(id) ? id : undefined;
}

function classificationBadge(classification: PermissionClassification): {
  label: string;
  tone: "neutral" | "info" | "warning" | "danger";
} | null {
  switch (classification) {
    case "SENSITIVE":
      return { label: "Nhạy cảm", tone: "warning" };
    case "INTERNAL":
      return { label: "Nội bộ", tone: "neutral" };
    case "PLATFORM_ONLY":
      return { label: "Hệ thống", tone: "danger" };
    default:
      return null;
  }
}

export function PermissionsTabContent({
  permissions: permissionsProp,
}: {
  permissions?: ReturnType<typeof usePermissionsCatalog>;
} = {}) {
  const router = useRouter();
  const canReadPermissions = useCan(Permission.PERMISSION_READ);
  const canUpdatePermission = useCan(Permission.PERMISSION_UPDATE);
  const internalPermissions = usePermissionsCatalog({
    enabled: canReadPermissions && !permissionsProp,
  });
  const permissions = permissionsProp ?? internalPermissions;
  const [search, setSearch] = useState("");

  const categories = useMemo(
    () => filterAndGroupCatalog(permissions.data ?? [], [], search),
    [permissions.data, search],
  );

  const totalMatching = useMemo(
    () =>
      categories.reduce(
        (sum, cat) =>
          sum + cat.models.reduce((mSum, model) => mSum + model.items.length, 0),
        0,
      ),
    [categories],
  );

  return (
    <>
      <AdminSearchField
        value={search}
        onChangeText={setSearch}
        placeholder="Tìm kiếm quyền..."
        clearButtonMode="while-editing"
      />
      <AdminSectionHeader title={`${totalMatching} quyền`} />
      {permissions.isPending ? (
        <PermissionCatalogSkeleton count={4} />
      ) : categories.length === 0 ? (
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
              {category.models.map((modelGroup) => (
                <AdminCard key={modelGroup.model} style={styles.permissionGroup}>
                  <View style={styles.groupHeader}>
                    <ThemedText type="title">{modelGroup.modelLabel}</ThemedText>
                    {modelGroup.modelDescription ? (
                      <ThemedText type="bodySmall" style={adminStyles.muted}>
                        {modelGroup.modelDescription}
                      </ThemedText>
                    ) : null}
                  </View>
                  {modelGroup.items.map((item) => {
                    const badge = classificationBadge(item.classification);
                    return (
                      <AdminListRow
                        key={item.permissionId}
                        title={item.label}
                        subtitle={item.description ?? undefined}
                        meta={
                          badge ? (
                            <AdminChip label={badge.label} tone={badge.tone} />
                          ) : undefined
                        }
                        onPress={
                          canUpdatePermission
                            ? () =>
                                go(
                                  router,
                                  `/admin/permissions/${item.permissionId}/edit`,
                                )
                            : undefined
                        }
                      />
                    );
                  })}
                </AdminCard>
              ))}
            </View>
          ))}
        </View>
      )}
    </>
  );
}

export function PermissionListScreen() {
  const canReadPermissions = useCan(Permission.PERMISSION_READ);
  const permissions = usePermissionsCatalog({ enabled: canReadPermissions });
  const { refreshing, onRefresh } = useScreenRefresh(
    canReadPermissions ? permissions : undefined,
  );

  return (
    <StackScreenLayout
      title="Vai trò & quyền"
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <View style={[adminStyles.screen, styles.content]}>
        <AdminIntro>
          Danh mục quyền hệ thống được dùng để cấu hình các vai trò.
        </AdminIntro>
        <PermissionsTabContent permissions={permissions} />
      </View>
    </StackScreenLayout>
  );
}

function PermissionEditForm({
  permission,
}: {
  permission: PermissionResponse;
}) {
  const router = useRouter();
  const toast = useToast();
  const [description, setDescription] = useState(permission.description ?? "");
  const [confirming, setConfirming] = useState(false);

  const save = useUpdatePermission({
    onSuccess: async () => {
      toast.show({
        message: "Đã cập nhật quyền",
        variant: "success",
      });
      setConfirming(false);
      router.replace("/admin/permissions" as Href);
    },
    onError: () =>
      toast.show({ message: "Không thể lưu quyền", variant: "error" }),
  });

  return (
    <>
      <AdminField
        label="Mã quyền"
        value={permission.code}
        editable={false}
        helper="Mã quyền kỹ thuật cố định của hệ thống."
      />
      <AdminField
        label="Phân hệ"
        value={permission.model}
        editable={false}
      />
      <AdminField
        label="Hành động"
        value={permission.action}
        editable={false}
      />
      <AdminField
        label="Mô tả"
        value={description}
        onChangeText={setDescription}
        multiline
        placeholder="Mô tả phạm vi quyền"
      />
      <AdminButton
        requiresNetwork
        label="Lưu thay đổi"
        onPress={() => setConfirming(true)}
      />
      <AdminButton
        label="Hủy"
        variant="secondary"
        onPress={() => router.back()}
      />
      <ConfirmationDialog
        requiresNetwork
        visible={confirming}
        title="Lưu thay đổi?"
        description="Thông tin mô tả quyền sẽ được cập nhật."
        confirmLabel="Lưu"
        pending={save.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() =>
          save.mutate({
            id: permission.permissionId,
            request: {
              code: permission.code,
              model: permission.model,
              action: permission.action,
              description: description.trim(),
            },
          })
        }
      />
    </>
  );
}

export function PermissionEditScreen() {
  const permissionId = usePermissionId();
  const permission = usePermission(permissionId);
  const { refreshing, onRefresh } = useScreenRefresh(
    permissionId ? permission : undefined,
  );

  return (
    <StackScreenLayout
      title="Sửa quyền"
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <View style={[adminStyles.screen, styles.content]}>
        {permission.isPending ? (
          <AdminLoadingState />
        ) : !permission.data ? (
          <AdminEmptyState message="Không tìm thấy quyền" />
        ) : (
          <PermissionEditForm
            key={permission.data.permissionId}
            permission={permission.data}
          />
        )}
      </View>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16 },
  categories: { gap: 20 },
  categorySection: { gap: 10 },
  categoryHeader: { gap: 6 },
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
  permissionGroup: { padding: 0, overflow: "hidden" },
  groupHeader: {
    padding: 14,
    gap: 2,
    backgroundColor: Colors.light.backgroundElement,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.light.divider,
  },
});
