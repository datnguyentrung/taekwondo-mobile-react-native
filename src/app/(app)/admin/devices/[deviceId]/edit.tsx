import { Permission } from '@/features/authorization';
import { DeviceEditScreen } from '@/features/device-management/screens/DeviceEditScreen';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function DeviceEditRoute() {
  return (
    <RequirePermission permission={Permission.DEVICE_UPDATE}>
      <DeviceEditScreen />
    </RequirePermission>
  );
}
