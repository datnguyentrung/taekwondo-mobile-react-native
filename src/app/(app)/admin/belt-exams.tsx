import { Permission } from '@/features/authorization';
import BeltExamPublishScreen from '@/features/belt-exam/screens/BeltExamPublishScreen';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function BeltExamsRoute() {
  return (
    <RequirePermission permission={Permission.BELT_EXAM_READ}>
      <BeltExamPublishScreen />
    </RequirePermission>
  );
}
