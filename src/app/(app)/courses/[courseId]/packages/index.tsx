import { Permission } from "@/features/authorization";
import { CourseTrainingPlansScreen } from "@/features/training-plan/screens/CourseTrainingPlansScreen";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function CourseTrainingPlansRoute() {
  return (
    <RequireAnyPermission
      permissions={[Permission.TRAINING_PLAN_READ, Permission.COURSE_READ]}
    >
      <CourseTrainingPlansScreen />
    </RequireAnyPermission>
  );
}
