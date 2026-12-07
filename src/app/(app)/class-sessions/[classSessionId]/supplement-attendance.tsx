import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { SupplementSessionAttendanceScreen } from "@/features/session-attendance";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function SupplementSessionAttendanceRoute() {
  const params = useLocalSearchParams<{
    classSessionId?: string;
    leadId?: string;
    leadName?: string;
    participantKind?: string;
  }>();

  const classSessionId = Array.isArray(params.classSessionId)
    ? params.classSessionId[0]
    : params.classSessionId;
  const leadId = Array.isArray(params.leadId) ? params.leadId[0] : params.leadId;
  const leadName = Array.isArray(params.leadName)
    ? params.leadName[0]
    : params.leadName;
  const participantKind =
    (Array.isArray(params.participantKind)
      ? params.participantKind[0]
      : params.participantKind) === "lead" || leadId
      ? "lead"
      : "student";

  return (
    <RequirePermission
      permission={
        participantKind === "lead"
          ? Permission.TRIAL_REGISTRATION_CREATE
          : Permission.SESSION_ATTENDANCE_CREATE
      }
    >
      <SupplementSessionAttendanceScreen
        classSessionId={classSessionId}
        initialLeadId={leadId}
        initialLeadName={leadName}
        initialParticipantKind={participantKind}
      />
    </RequirePermission>
  );
}
