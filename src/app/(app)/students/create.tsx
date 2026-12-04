import { useLocalSearchParams } from "expo-router";

import { PersonCreateScreen } from "@/features/person/screens/PersonCreateScreen";

export default function StudentCreateRoute() {
  const params = useLocalSearchParams<{ kind?: string }>();
  const kind = params.kind === "coach" ? "coach" : "student";

  return <PersonCreateScreen kind={kind} />;
}
