import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

import { BranchClassScheduleListScreen } from '@/features/class-schedule';

export default function BranchClassSchedulesRoute() {
  const params = useLocalSearchParams<{ branchId?: string; branchName?: string }>();
  const rawId = Array.isArray(params.branchId) ? params.branchId[0] : params.branchId;
  const branchName = Array.isArray(params.branchName) ? params.branchName[0] : params.branchName;
  const branchId = rawId ? Number(rawId) : NaN;

  if (!Number.isInteger(branchId) || branchId <= 0) {
    return <Redirect href={'/branches' as Href} />;
  }

  return <BranchClassScheduleListScreen branchId={branchId} branchName={branchName} />;
}
