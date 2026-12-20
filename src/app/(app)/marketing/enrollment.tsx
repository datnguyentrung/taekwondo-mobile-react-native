import { Permission } from "@/features/authorization";
import { MarketingEnrollmentScreen } from "@/features/marketing/screens/MarketingEnrollmentScreen";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function MarketingEnrollmentRoute() {
  return (
    <RequireAnyPermission
      permissions={[
        Permission.MARKETING_PERFORMANCE_READ,
        Permission.MARKETING_REFERRAL_READ,
        Permission.LEAD_READ,
      ]}
    >
      <MarketingEnrollmentScreen />
    </RequireAnyPermission>
  );
}
