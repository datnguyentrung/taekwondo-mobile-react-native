import { Permission } from "@/features/authorization";
import { PublishedContentsScreen } from "@/features/marketing";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function PublishedMarketingContentsRoute() {
  return (
    <RequirePermission permission={Permission.MARKETING_CONTENT_READ}>
      <PublishedContentsScreen />
    </RequirePermission>
  );
}
