import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { KnowledgeFormScreen } from "@/features/knowledge";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function AdminKnowledgeFormRoute() {
  const { formType } = useLocalSearchParams<{ formType: string }>();
  return (
    <RequirePermission permission={Permission.KNOWLEDGE_READ}>
      <KnowledgeFormScreen formType={String(formType ?? "")} />
    </RequirePermission>
  );
}
