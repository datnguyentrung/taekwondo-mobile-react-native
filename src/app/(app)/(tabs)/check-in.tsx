import { Permission } from "@/features/authorization";
import CheckInScreen from "@/features/check-in/screens/CheckInScreen";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function CheckInRoute() {
  return (
    <RequireAnyPermission
      permissions={[
        Permission.SESSION_ATTENDANCE_CREATE,
        Permission.COACH_TIMESHEET_CREATE,
      ]}
    >
      <CheckInScreen />
    </RequireAnyPermission>
  );
}

