import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import { StaffDetailScreen } from "@/features/marketing";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function MarketingStaffDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <RequireAnyPermission
      permissions={[
        Permission.MARKETING_TEAM_MEMBER_READ,
        Permission.MARKETING_PERFORMANCE_READ,
      ]}
    >
      <StaffDetailScreen staffId={id ?? ""} />
    </RequireAnyPermission>
  );
}
