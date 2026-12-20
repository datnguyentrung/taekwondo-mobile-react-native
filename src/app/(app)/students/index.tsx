import { Permission } from '@/features/authorization';
import { StudentListScreen } from '@/features/student';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function StudentsRoute() {
  return (
    <RequirePermission permission={Permission.PERSON_READ}>
      <StudentListScreen />
    </RequirePermission>
  );
}
