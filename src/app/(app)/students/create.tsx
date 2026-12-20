import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { PersonCreateScreen } from "@/features/person/screens/PersonCreateScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function StudentCreateRoute() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind = params.kind === "coach" ? "coach" : "student";

  return (
    <RequirePermission permission={Permission.PERSON_CREATE}>
      <PersonCreateScreen kind={kind} />
    </RequirePermission>
  );
}
