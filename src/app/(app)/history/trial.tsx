import { AttendanceHistoryScreen } from "@/features/attendance-history";
import { Permission } from "@/features/authorization";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function TrialHistoryRoute() {
  return (
    <RequirePermission permission={Permission.TRIAL_REGISTRATION_READ}>
      <AttendanceHistoryScreen mode="trial" />
    </RequirePermission>
  );
}
