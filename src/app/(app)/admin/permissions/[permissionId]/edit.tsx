import { Permission } from "@/features/authorization";
import { PermissionEditScreen } from "@/features/permissions";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function PermissionEditRoute() {
  return (
    <RequirePermission permission={Permission.PERMISSION_UPDATE}>
      <PermissionEditScreen />
    </RequirePermission>
  );
}
