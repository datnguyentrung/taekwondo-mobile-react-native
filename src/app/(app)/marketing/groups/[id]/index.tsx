import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { MarketingGroupDetailScreen } from "@/features/marketing/screens/MarketingGroupDetailScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function MarketingGroupDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <RequirePermission permission={Permission.MARKETING_TEAM_READ}>
      <MarketingGroupDetailScreen groupId={id ?? ""} />
    </RequirePermission>
  );
}
