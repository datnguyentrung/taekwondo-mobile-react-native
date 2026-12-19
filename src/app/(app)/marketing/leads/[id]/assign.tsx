import { useLocalSearchParams } from "expo-router";

import { AssignLeadConsultantScreen } from "@/features/crm/screens/AssignLeadConsultantScreen";

export default function AssignLeadConsultantRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AssignLeadConsultantScreen leadId={id ?? ""} />;
}
