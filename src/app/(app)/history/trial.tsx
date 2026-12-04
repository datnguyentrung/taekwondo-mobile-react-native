import { useLocalSearchParams } from "expo-router";

import { AttendanceHistoryScreen } from "@/features/attendance-history";
import { Permission } from "@/features/authorization";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function TrialHistoryRoute() {
  const params = useLocalSearchParams<{
    leadId?: string;
    leadName?: string;
    trialRegistrationId?: string;
  }>();
  const leadId = Array.isArray(params.leadId) ? params.leadId[0] : params.leadId;
  const leadName = Array.isArray(params.leadName)
    ? params.leadName[0]
    : params.leadName;
  const trialRegistrationId = Array.isArray(params.trialRegistrationId)
    ? params.trialRegistrationId[0]
    : params.trialRegistrationId;

  return (
    <RequirePermission permission={Permission.TRIAL_REGISTRATION_READ}>
      <AttendanceHistoryScreen
        mode="trial"
        initialLeadId={leadId}
        initialLeadName={leadName}
        initialTrialRegistrationId={trialRegistrationId}
      />
    </RequirePermission>
  );
}
