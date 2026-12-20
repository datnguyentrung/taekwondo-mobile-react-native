import { Permission } from '@/features/authorization';
import { TrainingPlanRegistrationScreen } from '@/features/student-commerce';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function CourseRegisterRoute() {
  return (
    <RequirePermission permission={Permission.COURSE_PURCHASE_CREATE}>
      <TrainingPlanRegistrationScreen />
    </RequirePermission>
  );
}
