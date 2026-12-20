import { Permission } from '@/features/authorization';
import { BranchListScreen } from '@/features/branch';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function BranchesRoute() {
  return (
    <RequirePermission permission={Permission.BRANCH_READ}>
      <BranchListScreen />
    </RequirePermission>
  );
}
