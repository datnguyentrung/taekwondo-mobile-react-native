import { Permission } from "@/features/authorization";
import { MarketingGroupsScreen } from "@/features/marketing";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function MarketingGroupsRoute() {
  return (
    <RequirePermission permission={Permission.MARKETING_TEAM_READ}>
      <MarketingGroupsScreen />
    </RequirePermission>
  );
}
