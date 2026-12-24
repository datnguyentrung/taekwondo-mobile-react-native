import { selectCurrentPersonId, useAuthStore } from '@/features/authentication';
import { StudentCoursesScreen } from '@/features/student-enrollment';

export default function AccountCoursesRoute() {
  const personId = useAuthStore(selectCurrentPersonId);
  return <StudentCoursesScreen context="account" studentCode={personId ?? undefined} />;
}
