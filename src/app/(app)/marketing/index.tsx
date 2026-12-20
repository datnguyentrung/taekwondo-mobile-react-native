import { Permission } from "@/features/authorization";
import { MarketingOverviewScreen } from "@/features/marketing/screens/MarketingOverviewScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function MarketingIndexRoute() {
  return (
    <RequirePermission permission={Permission.MARKETING_DASHBOARD_READ}>
      <MarketingOverviewScreen />
    </RequirePermission>
  );
}
