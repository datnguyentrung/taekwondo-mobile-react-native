import { Permission } from '@/features/authorization';
import { StudentListScreen } from '@/features/student';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function CoachesRoute() {
  return (
    <RequirePermission permission={Permission.PERSON_READ}>
      <StudentListScreen initialTab="coach" />
    </RequirePermission>
  );
}
