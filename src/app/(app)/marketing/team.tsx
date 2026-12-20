import { Permission } from "@/features/authorization";
import { MarketingTeamScreen } from "@/features/marketing/screens/MarketingTeamScreen";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function MarketingTeamRoute() {
  return (
    <RequireAnyPermission
      permissions={[
        Permission.MARKETING_TEAM_READ,
        Permission.MARKETING_TEAM_MEMBER_READ,
      ]}
    >
      <MarketingTeamScreen />
    </RequireAnyPermission>
  );
}
