import { Permission } from '@/features/authorization';
import { SensorStreamScreen } from '@/features/sensor';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function MqttSensorRoute() {
  return (
    <RequirePermission permission={Permission.DEVICE_READ}>
      <SensorStreamScreen />
    </RequirePermission>
  );
}
