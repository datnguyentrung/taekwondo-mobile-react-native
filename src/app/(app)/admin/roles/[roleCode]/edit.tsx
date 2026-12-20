import { Permission } from "@/features/authorization";
import { RoleEditScreen } from "@/features/roles";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function RoleEditRoute() {
  return (
    <RequirePermission permission={Permission.ROLE_UPDATE}>
      <RoleEditScreen />
    </RequirePermission>
  );
}
