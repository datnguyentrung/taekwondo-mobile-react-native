import { Permission } from "@/features/authorization";
import { RoleCreateScreen } from "@/features/roles";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function RoleCreateRoute() {
  return (
    <RequirePermission permission={Permission.ROLE_CREATE}>
      <RoleCreateScreen />
    </RequirePermission>
  );
}
