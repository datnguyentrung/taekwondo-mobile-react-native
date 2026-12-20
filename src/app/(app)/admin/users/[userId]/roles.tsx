import { Permission } from "@/features/authorization";
import { UserRolesScreen } from "@/features/user";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function UserRolesRoute() {
  return (
    <RequireAnyPermission
      permissions={[
        Permission.USER_ROLE_READ,
        Permission.USER_ROLE_CREATE,
        Permission.USER_ROLE_UPDATE,
      ]}
    >
      <UserRolesScreen />
    </RequireAnyPermission>
  );
}
