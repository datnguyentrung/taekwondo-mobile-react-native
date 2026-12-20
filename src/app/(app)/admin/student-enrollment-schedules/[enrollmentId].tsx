import { useLocalSearchParams } from 'expo-router';

import { Permission } from '@/features/authorization';
import { StudentEnrollmentScheduleScreen } from '@/features/student-enrollment-schedule/screens/StudentEnrollmentScheduleScreen';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function Page() {
  const { enrollmentId } = useLocalSearchParams<{ enrollmentId: string }>();
  return (
    <RequirePermission permission={Permission.STUDENT_ENROLLMENT_READ}>
      <StudentEnrollmentScheduleScreen
        enrollmentId={Array.isArray(enrollmentId) ? enrollmentId[0] : enrollmentId}
      />
    </RequirePermission>
  );
}
