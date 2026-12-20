import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { CreateMarketingStaffScreen } from "@/features/marketing/screens/CreateMarketingStaffScreen";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function CreateMarketingStaffRoute() {
  const { defaultGroupId, lockGroup } = useLocalSearchParams<{
    defaultGroupId?: string;
    lockGroup?: string;
  }>();
  return (
    <RequirePermission permission={Permission.MARKETING_TEAM_MEMBER_CREATE}>
      <CreateMarketingStaffScreen
        defaultGroupId={defaultGroupId}
        lockGroup={lockGroup === "true" || lockGroup === "1"}
      />
    </RequirePermission>
  );
}
