import { Permission } from "@/features/authorization";
import { MarketingSettingsScreen } from "@/features/marketing";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function MarketingSettingsRoute() {
  return (
    <RequirePermission permission={Permission.MARKETING_TARGET_READ}>
      <MarketingSettingsScreen />
    </RequirePermission>
  );
}
