import { useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import ClassSessionCreateScreen from "@/features/class-session/screens/ClassSessionCreateScreen";
import { RequireAnyPermission } from "@/routes/navigation/RequireAnyPermission";

export default function ClassSessionCreateRoute() {
  const { courseId } = useLocalSearchParams<{ courseId?: string }>();
  return (
    <RequireAnyPermission permissions={[Permission.CLASS_SESSION_CREATE]}>
      <ClassSessionCreateScreen initialCourseId={courseId} />
    </RequireAnyPermission>
  );
}
