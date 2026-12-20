import { Permission } from "@/features/authorization";
import { UserEditScreen } from "@/features/user";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function UserEditRoute() {
  return (
    <RequirePermission permission={Permission.USER_UPDATE}>
      <UserEditScreen />
    </RequirePermission>
  );
}
