import { isAxiosError } from "axios";
import {
  useLocalSearchParams,
  useNavigation,
  useRouter,
  type Href,
} from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Trash6 } from "reicon-react-native";

import {
  Permission,
  useCan,
  useCanAny,
  usePermissionSet,
} from "@/features/authorization";
import { PermissionsTabContent } from "@/features/permissions";
import { PermissionSelector } from "@/features/permissions/components/PermissionSelector";
import { PermissionCatalogSkeleton } from "@/features/permissions/components/PermissionSkeletons";
import { isSelectionDirty } from "@/features/permissions/domain/permissionSelection";
import {
  groupAssignedPermissionsByCatalog,
  groupPermissions,
} from "@/features/permissions/domain/permissionViewModel";
import { usePermissionsCatalog } from "@/features/permissions/queries/permissionQueries";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import {
  AdminButton,
  AdminCard,
  AdminChip,
  AdminEmptyState,
  AdminField,
  AdminInfoBanner,
  AdminListRow,
  AdminLoadingState,
  AdminSearchField,
  AdminSectionHeader,
  AdminTabs,
  adminStyles,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { AppIcon } from "@/shared/ui/AppIcon";
import { CancellableLoadingOverlay } from "@/shared/ui/CancellableLoadingOverlay";
import { Checkbox } from "@/shared/ui/Checkbox";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { containsSearch } from "@/shared/utils/string";
import { Colors, radii } from "@/theme";
import type { RoleResponse } from "../api/role.dto";
import {
  useCreateRole,
  useDeleteRole,
  useReplaceRolePermissions,
  useRole,
  useRoles,
  useUpdateRole,
} from "../queries/roleQueries";

const tabs = [
  { value: "roles", label: "Vai trò" },
  { value: "permissions", label: "Quyền" },
] as const;

function go(router: ReturnType<typeof useRouter>, path: string) {
  router.push(path as Href);
}

function useRoleCode() {
  const { roleCode } = useLocalSearchParams<{ roleCode: string }>();
  return Array.isArray(roleCode) ? roleCode[0] : roleCode;
}

function RolesTabContent({
  roles,
}: {
  roles: ReturnType<typeof useRoles>;
}) {
  const router = useRouter();
  const canCreateRole = useCan(Permission.ROLE_CREATE);
  const isReadOnly = useIsReadOnly();
  const [search, setSearch] = useState("");
  const visibleRoles = (roles.data?.content ?? []).filter((role) =>
    containsSearch(search, role.name, role.code),
  );

  return (
    <>
      <AdminSearchField
        value={search}
        onChangeText={setSearch}
        placeholder="Tìm theo tên hoặc mã vai trò"
      />
      <AdminSectionHeader
        title={`${visibleRoles.length} vai trò`}
        actionLabel={canCreateRole && !isReadOnly ? "Tạo vai trò" : undefined}
        onAction={
          canCreateRole && !isReadOnly
            ? () => go(router, "/admin/roles/create")
            : undefined
        }
      />
      {roles.isPending ? (
        <AdminLoadingState />
      ) : visibleRoles.length === 0 ? (
        <AdminEmptyState message="Không tìm thấy vai trò phù hợp" />
      ) : (
        <View style={styles.list}>
          {visibleRoles.map((role) => {
            const count = role.permissions?.length ?? 0;
            return (
              <AdminListRow
                key={role.code}
                title={role.name}
                subtitle={`${role.code} · ${count} quyền`}
                onPress={() => go(router, `/admin/roles/${role.code}`)}
              />
            );
          })}
        </View>
      )}
    </>
  );
}

export function RoleListScreen({
  initialTab,
}: { initialTab?: "roles" | "permissions" } = {}) {
  const { tab } = useLocalSearchParams<{ tab?: "roles" | "permissions" }>();
  const canReadRoles = useCan(Permission.ROLE_READ);
  const canReadPermissions = useCan(Permission.PERMISSION_READ);
  const visibleTabs = canReadPermissions
    ? tabs
    : tabs.filter((item) => item.value === "roles");
  const [activeTab, setActiveTab] = useState<"roles" | "permissions">(() => {
    if (!canReadPermissions) return "roles";
    if (initialTab) return initialTab;
    if (tab === "permissions" || tab === "roles") return tab;
    return "roles";
  });
  const roles = useRoles({ enabled: canReadRoles });
  const permissions = usePermissionsCatalog({ enabled: canReadPermissions });
  const { refreshing, onRefresh } = useScreenRefresh(
    activeTab === "roles"
      ? canReadRoles
        ? roles
        : undefined
      : canReadPermissions
        ? permissions
        : undefined,
  );

  return (
    <StackScreenLayout
      title="Vai trò & quyền"
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <View style={adminStyles.listScreen}>
        <AdminTabs
          items={visibleTabs}
          value={activeTab}
          onChange={(value) => setActiveTab(value as "roles" | "permissions")}
        />
        {activeTab === "roles" ? (
          <RolesTabContent roles={roles} />
        ) : (
          <PermissionsTabContent permissions={permissions} />
        )}
      </View>
    </StackScreenLayout>
  );
}

export function RoleDetailScreen() {
  const router = useRouter();
  const roleCode = useRoleCode();
  const role = useRole(roleCode);
  const canReadPermissions = useCan(Permission.PERMISSION_READ);
  const catalog = usePermissionsCatalog(roleCode, {
    enabled: Boolean(roleCode) && canReadPermissions,
  });
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const deleteController = useRef<AbortController | null>(null);
  const canUpdate = useCan(Permission.ROLE_UPDATE);
  const canAssignPermissions = useCanAny([
    Permission.ROLE_PERMISSION_READ,
    Permission.ROLE_PERMISSION_UPDATE,
  ]);
  const canDelete = useCan(Permission.ROLE_DELETE);
  const isReadOnly = useIsReadOnly();
  const remove = useDeleteRole();
  const { refreshing, onRefresh } = useScreenRefresh([
    roleCode ? role : undefined,
    roleCode && canReadPermissions ? catalog : undefined,
  ]);

  const handleDelete = async () => {
    if (!roleCode) return;

    setConfirming(false);
    setDeleting(true);
    const controller = new AbortController();
    deleteController.current = controller;

    try {
      await remove.mutateAsync({ roleCode, signal: controller.signal });
      toast.show({ message: "Đã xóa vai trò", variant: "success" });
      router.replace("/admin/roles" as Href);
    } catch (error) {
      if ((error as { name?: string }).name !== "AbortError") {
        toast.show({
          message: "Không thể xóa vai trò đang được sử dụng",
          variant: "error",
        });
      }
    } finally {
      deleteController.current = null;
      setDeleting(false);
    }
  };

  const assigned = useMemo(
    () => role.data?.permissions ?? [],
    [role.data?.permissions],
  );
  const assignedCodes = useMemo(
    () => assigned.map((item) => item.code),
    [assigned],
  );
  const catalogCategories = useMemo(
    () =>
      catalog.data?.length
        ? groupAssignedPermissionsByCatalog(assignedCodes, catalog.data)
        : [],
    [assignedCodes, catalog.data],
  );
  const fallbackGrouped = useMemo(() => groupPermissions(assigned), [assigned]);

  return (
    <>
      <StackScreenLayout
        title="Chi tiết vai trò"
        refreshing={refreshing}
        onRefresh={onRefresh}
        floatingContent={
          role.data ? (
            <FloatingActionBar
              actions={[
                ...(canUpdate
                  ? [
                      {
                        label: "Chỉnh sửa",
                        accessibilityLabel: "Chỉnh sửa vai trò",
                        variant: "outline" as const,
                        disabled: isReadOnly,
                        onPress: () => go(router, `/admin/roles/${roleCode}/edit`),
                      },
                    ]
                  : []),
                ...(canAssignPermissions
                  ? [
                      {
                        label: "Phân quyền",
                        accessibilityLabel: "Phân quyền cho vai trò",
                        variant: "primary" as const,
                        flex: 1.3,
                        onPress: () =>
                          go(router, `/admin/roles/${roleCode}/permissions`),
                      },
                    ]
                  : []),
                ...(canDelete
                  ? [
                      {
                        key: "delete",
                        label: "",
                        accessibilityLabel: "Xóa vai trò",
                        requiresNetwork: true,
                        variant: "ghost" as const,
                        disabled: deleting || isReadOnly,
                        flex: 0,
                        onPress: () => setConfirming(true),
                        style: {
                          width: 44,
                          minWidth: 44,
                          paddingHorizontal: 0,
                          backgroundColor: "transparent",
                          borderWidth: 0,
                        },
                        icon: (
                          <AppIcon
                            icon={<Trash6 />}
                            size={30}
                            color={
                              deleting
                                ? Colors.light.textSecondary
                                : Colors.light.error
                            }
                          />
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          ) : undefined
        }
      >
        <View style={[adminStyles.screen, styles.detailContent]}>
          {role.isPending ? (
            <AdminLoadingState />
          ) : !role.data ? (
            <AdminEmptyState message="Không tìm thấy vai trò" />
          ) : (
            <>
              <AdminCard style={adminStyles.gap}>
                <ThemedText type="heading">{role.data.name}</ThemedText>
                <ThemedText type="code" style={styles.code}>
                  {role.data.code}
                </ThemedText>
                <ThemedText type="bodySmall" style={adminStyles.muted}>
                  {role.data.description || "Chưa có mô tả"}
                </ThemedText>
                <View style={styles.stats}>
                  <View>
                    <ThemedText type="heading">{assigned.length}</ThemedText>
                    <ThemedText type="bodySmall" style={adminStyles.muted}>
                      Quyền
                    </ThemedText>
                  </View>
                  <View>
                    <ThemedText type="heading">
                      v{role.data.permissionVersion}
                    </ThemedText>
                    <ThemedText type="bodySmall" style={adminStyles.muted}>
                      Phiên bản
                    </ThemedText>
                  </View>
                </View>
              </AdminCard>
              <AdminSectionHeader title="Quyền đã gán" />
              {assigned.length === 0 ? (
                <AdminEmptyState message="Vai trò chưa được gán quyền" />
              ) : catalogCategories.length > 0 ? (
                <View style={styles.categories}>
                  {catalogCategories.map((category) => (
                    <View key={category.category} style={styles.categorySection}>
                      <View style={styles.categoryHeader}>
                        <ThemedText type="caption" style={styles.categoryHeading}>
                          {category.categoryLabel.toLocaleUpperCase("vi-VN")}
                        </ThemedText>
                        <View style={styles.categoryDivider} />
                      </View>
                      {category.models.map((modelGroup) => (
                        <AdminCard key={modelGroup.model} style={adminStyles.gap}>
                          <ThemedText type="title">
                            {modelGroup.modelLabel}
                          </ThemedText>
                          <View style={adminStyles.chips}>
                            {modelGroup.items.map((item) => (
                              <AdminChip
                                key={item.code}
                                label={item.label}
                                tone="info"
                              />
                            ))}
                          </View>
                        </AdminCard>
                      ))}
                    </View>
                  ))}
                </View>
              ) : (
                Object.entries(fallbackGrouped).map(([model, items]) => (
                  <AdminCard key={model} style={adminStyles.gap}>
                    <ThemedText type="title">{model}</ThemedText>
                    <View style={adminStyles.chips}>
                      {items.map((permission) => (
                        <AdminChip
                          key={permission.code}
                          label={permission.action}
                          tone="info"
                        />
                      ))}
                    </View>
                  </AdminCard>
                ))
              )}
            </>
          )}
        </View>
      </StackScreenLayout>
      <ConfirmationDialog requiresNetwork
        visible={confirming}
        title="Xóa vai trò"
        description={`Vai trò “${role.data?.name ?? roleCode}” sẽ bị xóa vĩnh viễn. Thao tác này không thể hoàn tác.`}
        confirmLabel="Xóa"
        confirmVariant="danger"
        onCancel={() => setConfirming(false)}
        onConfirm={handleDelete}
      />
      <CancellableLoadingOverlay
        visible={deleting}
        message="Đang xóa vai trò..."
        cancelLabel="Hủy"
        onCancel={() => deleteController.current?.abort()}
      />
    </>
  );
}

const BASIC_READ_PERMISSION_CODES = [
  Permission.COURSE_READ,
  Permission.CLASS_SESSION_READ,
  Permission.BRANCH_READ,
] as const;

function RoleCreateForm() {
  const router = useRouter();
  const toast = useToast();
  const permissionSet = usePermissionSet();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [grantBasicRead, setGrantBasicRead] = useState(true);
  const [confirming, setConfirming] = useState(false);

  const availableBasicCodes = useMemo(
    () => BASIC_READ_PERMISSION_CODES.filter((item) => permissionSet.has(item)),
    [permissionSet],
  );

  const save = useCreateRole({
    onSuccess: async (saved) => {
      toast.show({
        message: "Đã tạo vai trò",
        variant: "success",
      });
      setConfirming(false);
      router.replace(`/admin/roles/${saved.code}/permissions` as Href);
    },
    onError: () =>
      toast.show({
        message: "Không thể lưu vai trò. Vui lòng kiểm tra dữ liệu.",
        variant: "error",
      }),
  });

  const valid = code.trim().length > 1 && name.trim().length > 1;

  return (
    <>
      <AdminField
        label="Mã vai trò"
        value={code}
        onChangeText={setCode}
        placeholder="Ví dụ: ROLE_MANAGER"
        helper="Dùng chữ in hoa và dấu gạch dưới."
      />
      <AdminField
        label="Tên vai trò"
        value={name}
        onChangeText={setName}
        placeholder="Nhập tên hiển thị"
      />
      <AdminField
        label="Mô tả"
        value={description}
        onChangeText={setDescription}
        multiline
        placeholder="Mô tả phạm vi trách nhiệm"
      />
      {availableBasicCodes.length > 0 ? (
        <Checkbox
          checked={grantBasicRead}
          onChange={setGrantBasicRead}
          label="Cấp bộ quyền xem cơ bản (Xem khóa học, Xem buổi tập, Xem cơ sở)"
          testID="role-create-basic-read-checkbox"
        />
      ) : null}
      <AdminButton
        requiresNetwork
        label="Tạo vai trò"
        disabled={!valid}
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
        title="Tạo vai trò mới?"
        description={`Vai trò “${name}” sẽ được tạo và chuyển sang bước phân quyền.`}
        confirmLabel="Tạo mới"
        pending={save.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          const initialCodes =
            grantBasicRead && availableBasicCodes.length > 0
              ? [...availableBasicCodes]
              : undefined;
          save.mutate({
            code: code.trim().toUpperCase(),
            name: name.trim(),
            description: description.trim(),
            ...(initialCodes ? { permissionCodes: initialCodes } : {}),
          });
        }}
      />
    </>
  );
}

function RoleEditForm({ role }: { role: RoleResponse }) {
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description);
  const [version, setVersion] = useState(String(role.permissionVersion));
  const [confirming, setConfirming] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = useUpdateRole({
    onSuccess: async (saved) => {
      toast.show({
        message: "Đã cập nhật vai trò",
        variant: "success",
      });
      setConfirming(false);
      router.replace(`/admin/roles/${saved.code}` as Href);
    },
    onError: () =>
      toast.show({
        message: "Không thể lưu vai trò. Vui lòng kiểm tra dữ liệu.",
        variant: "error",
      }),
  });

  const remove = useDeleteRole({
    onSuccess: async () => {
      router.replace("/admin/roles" as Href);
    },
    onError: () =>
      toast.show({ message: "Không thể xóa vai trò", variant: "error" }),
  });

  const valid = name.trim().length > 1;

  return (
    <>
      <AdminField
        label="Mã vai trò"
        value={role.code}
        editable={false}
        helper="Mã vai trò không thể thay đổi."
      />
      <AdminField
        label="Tên vai trò"
        value={name}
        onChangeText={setName}
        placeholder="Nhập tên hiển thị"
      />
      <AdminField
        label="Mô tả"
        value={description}
        onChangeText={setDescription}
        multiline
        placeholder="Mô tả phạm vi trách nhiệm"
      />
      <AdminField
        label="Phiên bản quyền"
        value={version}
        onChangeText={setVersion}
        keyboardType="number-pad"
        helper="Tăng phiên bản để buộc phiên đăng nhập làm mới quyền."
      />
      <AdminInfoBanner>
        Mọi thay đổi quyền cần được kiểm tra với các tài khoản đang mang vai trò
        này.
      </AdminInfoBanner>
      <AdminButton requiresNetwork
        label="Lưu thay đổi"
        disabled={!valid}
        onPress={() => setConfirming(true)}
      />
      <AdminButton requiresNetwork
        label="Xóa vai trò"
        variant="text"
        onPress={() => setConfirmDelete(true)}
      />
      <ConfirmationDialog requiresNetwork
        visible={confirming}
        title="Lưu thay đổi?"
        description="Thông tin vai trò sẽ được cập nhật ngay."
        confirmLabel="Lưu"
        pending={save.isPending}
        onCancel={() => setConfirming(false)}
        onConfirm={() =>
          save.mutate({
            code: role.code,
            request: {
              name: name.trim(),
              description: description.trim(),
              permissionVersion: Number(version) || 0,
            },
          })
        }
      />
      <ConfirmationDialog requiresNetwork
        visible={confirmDelete}
        title="Xóa vai trò?"
        description="Vai trò sẽ bị xóa vĩnh viễn và không thể hoàn tác."
        confirmLabel="Xóa"
        confirmVariant="danger"
        pending={remove.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => remove.mutate(role.code)}
      />
    </>
  );
}

export function RoleCreateScreen() {
  return (
    <StackScreenLayout title="Tạo vai trò">
      <View style={[adminStyles.screen, styles.screenContent]}>
        <RoleCreateForm />
      </View>
    </StackScreenLayout>
  );
}

export function RoleEditScreen() {
  const roleCode = useRoleCode();
  const role = useRole(roleCode);
  const { refreshing, onRefresh } = useScreenRefresh(
    roleCode ? role : undefined,
  );

  return (
    <StackScreenLayout
      title="Sửa vai trò"
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <View style={[adminStyles.screen, styles.screenContent]}>
        {role.isPending ? (
          <AdminLoadingState />
        ) : !role.data ? (
          <AdminEmptyState message="Không tìm thấy vai trò" />
        ) : (
          <RoleEditForm key={role.data.code} role={role.data} />
        )}
      </View>
    </StackScreenLayout>
  );
}

export function RolePermissionsScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const toast = useToast();
  const roleCode = useRoleCode();
  const isReadOnly = useIsReadOnly();
  const canReadRole = useCan(Permission.ROLE_READ);
  const canReadPermissions = useCan(Permission.PERMISSION_READ);
  const canUpdatePermissions = useCan(Permission.ROLE_PERMISSION_UPDATE);
  const role = useRole(roleCode, { enabled: canReadRole });
  const permissions = usePermissionsCatalog(roleCode, {
    enabled: Boolean(roleCode) && canReadPermissions,
  });
  const { refreshing, onRefresh } = useScreenRefresh([
    canReadRole ? role : undefined,
    canReadPermissions ? permissions : undefined,
  ]);

  const catalogCodeSet = useMemo(
    () => new Set((permissions.data ?? []).map((item) => item.code)),
    [permissions.data],
  );
  const initialCodes = useMemo(() => {
    const raw = role.data?.permissions?.map((p) => p.code) ?? [];
    if (!permissions.data) {
      return raw;
    }
    return raw.filter((code) => catalogCodeSet.has(code));
  }, [catalogCodeSet, permissions.data, role.data?.permissions]);
  const [selected, setSelected] = useState<string[]>(initialCodes);
  const [initializedForRole, setInitializedForRole] = useState<string | null>(
    null,
  );
  const [discardDialogVisible, setDiscardDialogVisible] = useState(false);
  const pendingNavActionRef = useRef<unknown>(null);
  const allowLeaveRef = useRef(false);

  if (role.data && permissions.data && initializedForRole !== role.data.code) {
    setInitializedForRole(role.data.code);
    setSelected(initialCodes);
  }

  const dirty = useMemo(
    () => isSelectionDirty(initialCodes, selected),
    [initialCodes, selected],
  );

  const isLockedRole = Boolean(
    role.data &&
      (role.data.systemRole === true ||
        role.data.editable === false ||
        role.data.code === "SUPER_ADMIN"),
  );

  const save = useReplaceRolePermissions({
    onSuccess: async () => {
      allowLeaveRef.current = true;
      toast.show({
        message: "Đã cập nhật quyền của vai trò",
        variant: "success",
      });
      router.replace(`/admin/roles/${roleCode}` as Href);
    },
    onError: async (error) => {
      if (isAxiosError(error) && error.response?.status === 409) {
        toast.show({
          message:
            "Phân quyền đã được cập nhật bởi người khác. Đã tải lại dữ liệu mới nhất.",
          variant: "warning",
        });
        const refreshed = await role.refetch();
        const refreshedCatalog = await permissions.refetch();
        const refreshedCatalogSet = new Set(
          (refreshedCatalog.data ?? permissions.data ?? []).map((item) => item.code),
        );
        const latestCodes = (
          refreshed.data?.permissions?.map((item) => item.code) ?? []
        ).filter((code) =>
          refreshedCatalogSet.size > 0 ? refreshedCatalogSet.has(code) : true,
        );
        setSelected(latestCodes);
        return;
      }
      toast.show({
        message: "Không thể cập nhật phân quyền",
        variant: "error",
      });
    },
  });

  useEffect(() => {
    type BeforeRemoveEvent = {
      preventDefault: () => void;
      data: { action: unknown };
    };
    const unsubscribe = (
      navigation as unknown as {
        addListener: (
          type: "beforeRemove",
          listener: (event: BeforeRemoveEvent) => void,
        ) => () => void;
      }
    ).addListener("beforeRemove", (event) => {
      if (allowLeaveRef.current || !dirty || save.isPending) {
        return;
      }
      event.preventDefault();
      pendingNavActionRef.current = event.data.action;
      setDiscardDialogVisible(true);
    });
    return unsubscribe;
  }, [dirty, navigation, save.isPending]);

  const handleBackPress = useCallback(() => {
    if (dirty && !save.isPending) {
      pendingNavActionRef.current = null;
      setDiscardDialogVisible(true);
      return;
    }
    router.back();
  }, [dirty, router, save.isPending]);

  const handleConfirmDiscard = () => {
    setDiscardDialogVisible(false);
    allowLeaveRef.current = true;
    const pendingAction = pendingNavActionRef.current;
    pendingNavActionRef.current = null;
    if (pendingAction) {
      navigation.dispatch(pendingAction as never);
    } else {
      router.back();
    }
  };

  const canSave =
    Boolean(role.data) &&
    canUpdatePermissions &&
    !isLockedRole &&
    dirty &&
    !isReadOnly &&
    !save.isPending;

  return (
    <>
      <StackScreenLayout
        title="Phân quyền"
        refreshing={refreshing}
        onRefresh={onRefresh}
        onBackPress={handleBackPress}
        floatingContent={
          role.data && !isLockedRole && canUpdatePermissions ? (
            <FloatingActionBar
              actions={[
                {
                  label: "Đặt lại",
                  variant: "outline",
                  disabled: !dirty || save.isPending,
                  onPress: () => setSelected(initialCodes),
                },
                {
                  label: "Lưu thay đổi",
                  variant: "primary",
                  requiresNetwork: true,
                  flex: 1.3,
                  loading: save.isPending,
                  disabled: !canSave,
                  onPress: () => {
                    if (!role.data) return;
                    const manageableSelection = permissions.data
                      ? selected.filter((code) => catalogCodeSet.has(code))
                      : selected;
                    save.mutate({
                      roleCode: role.data.code,
                      permissionCodes: manageableSelection,
                      expectedPermissionVersion: role.data.permissionVersion,
                    });
                  },
                },
              ]}
            />
          ) : undefined
        }
      >
        <View style={[adminStyles.screen, styles.permissionsContent]}>
          {role.isPending || permissions.isPending ? (
            <PermissionCatalogSkeleton count={5} />
          ) : !role.data ? (
            <AdminEmptyState message="Không tìm thấy vai trò" />
          ) : (
            <>
              <AdminCard style={styles.roleSummaryCard}>
                <View style={styles.roleSummaryRow}>
                  <View style={styles.roleSummaryCopy}>
                    <ThemedText type="title">{role.data.name}</ThemedText>
                    <ThemedText type="bodySmall" style={adminStyles.muted}>
                      {selected.length} quyền đã chọn
                    </ThemedText>
                  </View>
                  {dirty ? (
                    <AdminChip label="Chưa lưu" tone="warning" />
                  ) : null}
                </View>
                {isLockedRole ? (
                  <AdminInfoBanner tone="warning">
                    Vai trò hệ thống này không cho phép chỉnh sửa phân quyền trực
                    tiếp.
                  </AdminInfoBanner>
                ) : null}
              </AdminCard>
              <PermissionSelector
                catalog={permissions.data ?? []}
                selectedCodes={selected}
                onChangeSelected={setSelected}
                disabled={isLockedRole || !canUpdatePermissions || save.isPending}
              />
            </>
          )}
        </View>
      </StackScreenLayout>
      <ConfirmationDialog
        visible={discardDialogVisible}
        title="Thay đổi chưa được lưu"
        description="Bạn có thay đổi phân quyền chưa lưu. Rời màn hình sẽ hủy các thay đổi này."
        cancelLabel="Ở lại"
        confirmLabel="Rời đi"
        confirmVariant="danger"
        onCancel={() => {
          pendingNavActionRef.current = null;
          setDiscardDialogVisible(false);
        }}
        onConfirm={handleConfirmDiscard}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screenContent: { paddingHorizontal: 16 },
  detailContent: { paddingHorizontal: 16, paddingBottom: 140 },
  permissionsContent: { paddingHorizontal: 16, paddingBottom: 140 },
  roleSummaryCard: { gap: 10 },
  roleSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  roleSummaryCopy: {
    flex: 1,
    gap: 2,
  },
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
  list: { overflow: "hidden", borderRadius: radii.md },
  code: {
    alignSelf: "flex-start",
    color: Colors.light.primary,
    backgroundColor: Colors.light.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 8,
  },
});
