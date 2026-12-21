import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet } from "react-native";

import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import {
  SegmentedControl,
  type SegmentedControlOption,
} from "@/shared/ui/SegmentedControl";
import {
  AdminAddIconButton,
  AdminSectionHeader,
} from "@/shared/ui/admin/AdministrationPrimitives";
import { UserAccountList } from "../components/UserAccountList";
import { UserStatusLabel, type UserStatus } from "../constants/user.constants";
import { useUsers } from "../queries/userQueries";

import { navigate } from "./userAdministrationShared";

type UserListTabStatus = "PENDING" | "ACTIVE" | "DISABLED";

const USER_STATUS_TABS: readonly { value: UserListTabStatus; label: string }[] = [
  { value: "PENDING", label: UserStatusLabel.PENDING },
  { value: "ACTIVE", label: UserStatusLabel.ACTIVE },
  { value: "DISABLED", label: UserStatusLabel.DISABLED },
];

export function UserListScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<UserListTabStatus>("ACTIVE");

  const pendingUsers = useUsers({ status: "PENDING" as UserStatus });

  const tabOptions = useMemo<SegmentedControlOption<UserListTabStatus>[]>(
    () =>
      USER_STATUS_TABS.map((tab) => ({
        value: tab.value,
        label: tab.label,
        badge:
          tab.value === "PENDING" && !pendingUsers.isInitialLoading
            ? pendingUsers.totalElements
            : undefined,
      })),
    [pendingUsers.isInitialLoading, pendingUsers.totalElements],
  );

  return (
    <StackScreenLayout
      title="Người dùng"
      scrollEnabled={false}
      refreshEnabled={false}
    >
      <UserAccountList
        status={status}
        showAvatar={false}
        showStatus={false}
        onSelectUser={(user) => navigate(router, `/admin/users/${user.userId}`)}
        contentContainerStyle={styles.listContent}
        headerTop={
          <SegmentedControl
            options={tabOptions}
            value={status}
            onChange={setStatus}
          />
        }
        searchRightAction={
          <AdminAddIconButton
            accessibilityLabel="Tạo người dùng"
            onPress={() => navigate(router, "/admin/users/create")}
          />
        }
        headerBottom={(totalElements) => (
          <AdminSectionHeader title={`${totalElements} người dùng`} />
        )}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
});
