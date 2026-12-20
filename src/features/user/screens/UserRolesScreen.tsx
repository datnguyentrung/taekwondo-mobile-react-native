import { useRouter, type Href } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Permission, useCan, useCanAny } from "@/features/authorization";
import { useRoles } from "@/features/roles/queries/roleQueries";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import { roleCodesForUser } from "../domain/userViewModel";
import { useReplaceUserRoles, useUser, useUserRoles } from "../queries/userQueries";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import {
  AdminButton,
  AdminCard,
  AdminListRow,
  adminStyles,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { UserListSkeleton } from "../components/UserSkeletons";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";

import { useUserId } from "./userAdministrationShared";
import { userAdminStyles } from "../components/UserAdministrationPrimitives";

export function UserRolesScreen() {
  const router = useRouter();
  const userId = useUserId();
  const canReadUser = useCan(Permission.USER_READ);
  const canReadRoles = useCan(Permission.ROLE_READ);
  const canReadUserRoles = useCan(Permission.USER_ROLE_READ);
  const canSaveUserRoles = useCanAny([
    Permission.USER_ROLE_CREATE,
    Permission.USER_ROLE_UPDATE,
  ]);
  const isReadOnly = useIsReadOnly();
  const user = useUser(userId, { enabled: canReadUser });
  const roles = useRoles({ enabled: canReadRoles });
  const assignments = useUserRoles({ enabled: canReadUserRoles });
  const toast = useToast();
  const [selected, setSelected] = useState<string[]>([]);
  const { refreshing, onRefresh } = useScreenRefresh([user, roles, assignments]);

  useEffect(() => {
    // The selection draft is initialized from the separately loaded assignment resource.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelected(roleCodesForUser(userId ?? "", assignments.data?.content ?? []));
  }, [assignments.data, userId]);

  const save = useReplaceUserRoles({
    onSuccess: async () => {
      toast.show({ message: "Đã cập nhật vai trò", variant: "success" });
      router.replace(`/admin/users/${userId}` as Href);
    },
    onError: () =>
      toast.show({ message: "Không thể cập nhật vai trò", variant: "error" }),
  });
  const toggle = (code: string) =>
    setSelected((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code],
    );

  return (
    <StackScreenLayout
      title="Gán vai trò"
      refreshing={refreshing}
      onRefresh={onRefresh}
    >
      <View style={styles.content}>
        <AdminCard>
          <ThemedText type="title">{user.data?.phoneNumber ?? "Người dùng"}</ThemedText>
          <ThemedText type="bodySmall" style={adminStyles.muted}>
            {selected.length} vai trò được chọn
          </ThemedText>
        </AdminCard>
        {roles.isPending || assignments.isPending ? (
          <UserListSkeleton count={4} />
        ) : (
          <View style={userAdminStyles.list}>
            {(roles.data?.content ?? []).map((role) => (
              <AdminListRow
                key={role.code}
                title={role.name}
                subtitle={role.code}
                selected={selected.includes(role.code)}
                onPress={() => toggle(role.code)}
              />
            ))}
          </View>
        )}
        <View style={adminStyles.actions}>
          <AdminButton
            label="Đặt lại"
            variant="secondary"
            onPress={() =>
              setSelected(roleCodesForUser(userId ?? "", assignments.data?.content ?? []))
            }
            style={adminStyles.grow}
          />
          {canSaveUserRoles ? (
            <AdminButton requiresNetwork
              label="Lưu vai trò"
              disabled={isReadOnly}
              loading={save.isPending}
              onPress={() =>
                save.mutate({ userId: userId as string, roleCodes: selected })
              }
              style={adminStyles.grow}
            />
          ) : null}
        </View>
      </View>
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 14,
  },
});
