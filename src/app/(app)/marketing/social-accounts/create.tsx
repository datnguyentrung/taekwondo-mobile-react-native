import { Redirect, type Href } from "expo-router";

import { Permission } from "@/features/authorization";
import { SOCIAL_TOKEN_ENTRY_ENABLED } from "@/features/marketing/constants/socialTokenEntry";
import { CreateSocialAccountInfoScreen } from "@/features/marketing/screens/CreateSocialAccountInfoScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function CreateSocialAccountRoute() {
  if (!SOCIAL_TOKEN_ENTRY_ENABLED) {
    return <Redirect href={"/marketing/social-accounts" as Href} />;
  }

  return (
    <RequirePermission permission={Permission.MARKETING_SOCIAL_ACCOUNT_CREATE}>
      <CreateSocialAccountInfoScreen />
    </RequirePermission>
  );
}
