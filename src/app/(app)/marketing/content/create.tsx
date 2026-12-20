import { Permission } from "@/features/authorization";
import { DeclareContentScreen } from "@/features/marketing/screens/DeclareContentScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function DeclareContentRoute() {
  return (
    <RequirePermission permission={Permission.MARKETING_CONTENT_CREATE}>
      <DeclareContentScreen />
    </RequirePermission>
  );
}
