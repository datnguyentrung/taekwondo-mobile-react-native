import { Permission } from "@/features/authorization";
import { RolePermissionsScreen } from "@/features/roles";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function RolePermissionsRoute() {
  return (
    <RequireAnyPermission
      permissions={[Permission.ROLE_PERMISSION_READ, Permission.ROLE_PERMISSION_UPDATE]}
    >
      <RolePermissionsScreen />
    </RequireAnyPermission>
  );
}
