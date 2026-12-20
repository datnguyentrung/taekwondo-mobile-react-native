import { Permission } from "@/features/authorization";
import { KnowledgeCatalogScreen } from "@/features/knowledge";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function AdminKnowledgeRoute() {
  return (
    <RequirePermission permission={Permission.KNOWLEDGE_READ}>
      <KnowledgeCatalogScreen />
    </RequirePermission>
  );
}
