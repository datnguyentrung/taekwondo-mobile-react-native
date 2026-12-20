import { Permission } from "@/features/authorization";
import { UserProfilesScreen } from "@/features/user";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function UserProfilesRoute() {
  return (
    <RequireAnyPermission
      permissions={[
        Permission.USER_PERSON_READ,
        Permission.USER_PERSON_CREATE,
        Permission.USER_PERSON_UPDATE,
      ]}
    >
      <UserProfilesScreen />
    </RequireAnyPermission>
  );
}
