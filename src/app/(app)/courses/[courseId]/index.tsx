import { useLocalSearchParams } from 'expo-router';

import { Permission } from '@/features/authorization';
import { AdminCourseDetailScreen } from '@/features/course';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function AdminCourseDetailRoute() {
  const { courseId } = useLocalSearchParams<{ courseId?: string }>();
  return (
    <RequirePermission permission={Permission.COURSE_READ}>
      <AdminCourseDetailScreen courseId={courseId ?? 'basic'} />
    </RequirePermission>
  );
}
