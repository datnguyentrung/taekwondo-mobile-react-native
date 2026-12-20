import { Permission } from "@/features/authorization";
import { UserCreateScreen } from "@/features/user";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function UserCreateRoute() {
  return (
    <RequirePermission permission={Permission.USER_CREATE}>
      <UserCreateScreen />
    </RequirePermission>
  );
}
