import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { SessionTrialStudentsScreen } from "@/features/session-attendance";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function ClassSessionTrialStudentsRoute() {
  const params = useLocalSearchParams<{
    classSessionId?: string;
  }>();
  const classSessionId = Array.isArray(params.classSessionId)
    ? params.classSessionId[0]
    : params.classSessionId;

  return (
    <RequirePermission permission={Permission.TRIAL_REGISTRATION_READ}>
      <SessionTrialStudentsScreen classSessionId={classSessionId} />
    </RequirePermission>
  );
}
