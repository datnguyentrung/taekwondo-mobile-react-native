import { Permission } from '@/features/authorization';
import { DeviceManagementScreen } from '@/features/device-management';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function DevicesRoute() {
  return (
    <RequirePermission permission={Permission.DEVICE_READ}>
      <DeviceManagementScreen />
    </RequirePermission>
  );
}
