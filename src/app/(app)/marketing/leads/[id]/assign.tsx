import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { AssignLeadConsultantScreen } from "@/features/crm/screens/AssignLeadConsultantScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function AssignLeadConsultantRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <RequirePermission permission={Permission.LEAD_UPDATE}>
      <AssignLeadConsultantScreen leadId={id ?? ""} />
    </RequirePermission>
  );
}
