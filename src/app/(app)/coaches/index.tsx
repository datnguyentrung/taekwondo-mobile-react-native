import { Permission } from '@/features/authorization';
import { CoachListScreen } from '@/features/coach';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function CoachesRoute() {
  return (
    <RequirePermission permission={Permission.PERSON_READ}>
      <CoachListScreen />
    </RequirePermission>
  );
}
