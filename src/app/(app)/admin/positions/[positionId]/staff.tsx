import { Permission } from "@/features/authorization";
import { PositionStaffScreen } from "@/features/position";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function PositionStaffRoute() {
  return (
    <RequireAnyPermission
      permissions={[Permission.POSITION_UPDATE, Permission.USER_PERSON_READ]}
    >
      <PositionStaffScreen />
    </RequireAnyPermission>
  );
}
