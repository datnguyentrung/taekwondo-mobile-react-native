import { Permission } from '@/features/authorization';
import { CourseCatalogScreen } from '@/features/course';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function AdminCoursesRoute() {
  return (
    <RequirePermission permission={Permission.COURSE_READ}>
      <CourseCatalogScreen />
    </RequirePermission>
  );
}
