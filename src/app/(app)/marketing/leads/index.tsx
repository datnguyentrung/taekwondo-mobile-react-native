import { useLocalSearchParams } from "expo-router";

import type { LeadAcquisitionSource, LeadStatus } from "@/contract/java-enums";
import { Permission } from "@/features/authorization";
import { LeadsScreen } from "@/features/crm/screens/LeadsScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function MarketingLeadsRoute() {
  const { status, acquisitionSource, staffId } = useLocalSearchParams<{
    status?: LeadStatus;
    acquisitionSource?: LeadAcquisitionSource;
    staffId?: string;
  }>();

  return (
    <RequirePermission permission={Permission.LEAD_READ}>
      <LeadsScreen
        initialStatus={status}
        initialSource={acquisitionSource}
        initialStaffId={staffId}
      />
    </RequirePermission>
  );
}
