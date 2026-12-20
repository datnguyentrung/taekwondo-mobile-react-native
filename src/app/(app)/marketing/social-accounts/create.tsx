import { Permission } from "@/features/authorization";
import { CreateSocialAccountInfoScreen } from "@/features/marketing/screens/CreateSocialAccountInfoScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function CreateSocialAccountRoute() {
  return (
    <RequirePermission permission={Permission.MARKETING_SOCIAL_ACCOUNT_CREATE}>
      <CreateSocialAccountInfoScreen />
    </RequirePermission>
  );
}
