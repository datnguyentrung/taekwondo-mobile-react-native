import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { LeadDetailScreen } from "@/features/crm/screens/LeadDetailScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function MarketingLeadDetailRoute() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  return (
    <RequirePermission permission={Permission.LEAD_READ}>
      <LeadDetailScreen leadId={id ?? ""} />
    </RequirePermission>
  );
}
