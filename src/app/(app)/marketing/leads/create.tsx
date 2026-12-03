import { Permission } from "@/features/authorization";
import { CreateLeadScreen } from "@/features/crm/screens/CreateLeadScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function MarketingLeadCreateRoute() {
  return (
    <RequirePermission permission={Permission.LEAD_CREATE}>
      <CreateLeadScreen />
    </RequirePermission>
  );
}
