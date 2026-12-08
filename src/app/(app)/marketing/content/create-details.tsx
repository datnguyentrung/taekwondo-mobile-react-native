import { Permission } from "@/features/authorization";
import { DeclareContentDetailsScreen } from "@/features/marketing/screens/DeclareContentDetailsScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function MarketingContentCreateDetailsRoute() {
  return (
    <RequirePermission permission={Permission.MARKETING_CONTENT_CREATE}>
      <DeclareContentDetailsScreen />
    </RequirePermission>
  );
}
