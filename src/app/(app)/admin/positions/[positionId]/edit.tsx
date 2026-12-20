import { Permission } from "@/features/authorization";
import { PositionEditScreen } from "@/features/position";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function PositionEditRoute() {
  return (
    <RequirePermission permission={Permission.POSITION_UPDATE}>
      <PositionEditScreen />
    </RequirePermission>
  );
}
