import { Redirect, type Href } from "expo-router";

import { Permission } from "@/features/authorization";
import { SOCIAL_TOKEN_ENTRY_ENABLED } from "@/features/marketing/constants/socialTokenEntry";
import { ConnectSocialAccountTokenScreen } from "@/features/marketing/screens/ConnectSocialAccountTokenScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function ConnectSocialAccountRoute() {
  if (!SOCIAL_TOKEN_ENTRY_ENABLED) {
    return <Redirect href={"/marketing/social-accounts" as Href} />;
  }

  return (
    <RequirePermission permission={Permission.MARKETING_SOCIAL_ACCOUNT_CREATE}>
      <ConnectSocialAccountTokenScreen />
    </RequirePermission>
  );
}
