import { Permission } from '@/features/authorization';
import { AdminLeaveRequestsScreen } from '@/features/leave-request/screens/AdminLeaveRequestsScreen';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function AdminLeaveRequestsRoute() {
  return (
    <RequirePermission permission={Permission.LEAVE_REQUEST_REVIEW}>
      <AdminLeaveRequestsScreen />
    </RequirePermission>
  );
}
