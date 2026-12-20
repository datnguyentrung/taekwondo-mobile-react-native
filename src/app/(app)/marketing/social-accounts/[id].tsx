import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { SocialAccountDetailScreen } from "@/features/marketing/screens/SocialAccountDetailScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function SocialAccountDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <RequirePermission permission={Permission.MARKETING_SOCIAL_ACCOUNT_READ}>
      <SocialAccountDetailScreen socialAccountId={id ?? ""} />
    </RequirePermission>
  );
}
