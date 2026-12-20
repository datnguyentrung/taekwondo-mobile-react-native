import { Permission } from '@/features/authorization';
import TenantNotificationPolicyScreen from '@/features/notification/screens/TenantNotificationPolicyScreen';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function NotificationPoliciesRoute() {
  return (
    <RequirePermission permission={Permission.NOTIFICATION_READ}>
      <TenantNotificationPolicyScreen />
    </RequirePermission>
  );
}
