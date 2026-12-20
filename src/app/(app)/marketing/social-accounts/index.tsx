import { Permission } from "@/features/authorization";
import { MarketingSocialAccountsScreen } from "@/features/marketing/screens/MarketingSocialAccountsScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function SocialAccountsRoute() {
  return (
    <RequirePermission permission={Permission.MARKETING_SOCIAL_ACCOUNT_READ}>
      <MarketingSocialAccountsScreen />
    </RequirePermission>
  );
}
