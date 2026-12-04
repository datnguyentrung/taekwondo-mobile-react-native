import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { CreateLeadScreen } from "@/features/crm/screens/CreateLeadScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function MarketingLeadEditRoute() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;

  return (
    <RequirePermission permission={Permission.LEAD_UPDATE}>
      <CreateLeadScreen leadId={id ?? ""} />
    </RequirePermission>
  );
}
