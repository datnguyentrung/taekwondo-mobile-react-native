import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { MarketingGroupKpiScreen } from "@/features/marketing/screens/MarketingGroupKpiScreen";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function MarketingGroupKpiRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <RequireAnyPermission
      permissions={[
        Permission.MARKETING_TARGET_READ,
        Permission.MARKETING_TEAM_READ,
      ]}
    >
      <MarketingGroupKpiScreen groupId={id ?? ""} />
    </RequireAnyPermission>
  );
}
