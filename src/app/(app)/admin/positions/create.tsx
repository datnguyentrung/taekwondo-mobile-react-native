import { Permission } from "@/features/authorization";
import { PositionCreateScreen } from "@/features/position";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function PositionCreateRoute() {
  return (
    <RequirePermission permission={Permission.POSITION_CREATE}>
      <PositionCreateScreen />
    </RequirePermission>
  );
}
