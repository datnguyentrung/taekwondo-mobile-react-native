import { Permission } from "@/features/authorization";
import { ConnectSocialAccountTokenScreen } from "@/features/marketing/screens/ConnectSocialAccountTokenScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function ConnectSocialAccountRoute() {
  return (
    <RequirePermission permission={Permission.MARKETING_SOCIAL_ACCOUNT_CREATE}>
      <ConnectSocialAccountTokenScreen />
    </RequirePermission>
  );
}
