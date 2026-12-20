import { Permission } from "@/features/authorization";
import { MarketingContentScreen } from "@/features/marketing/screens/MarketingContentScreen";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function MarketingContentRoute() {
  return (
    <RequireAnyPermission
      permissions={[
        Permission.MARKETING_CONTENT_READ,
        Permission.MARKETING_SOCIAL_ACCOUNT_READ,
      ]}
    >
      <MarketingContentScreen />
    </RequireAnyPermission>
  );
}
