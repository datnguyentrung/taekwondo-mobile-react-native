import { Redirect, useLocalSearchParams, type Href } from 'expo-router';

import { BranchDetailScreen } from '@/features/branch';

export default function BranchDetailRoute() {
  const params = useLocalSearchParams<{ branchId?: string }>();
  const rawId = Array.isArray(params.branchId) ? params.branchId[0] : params.branchId;
  const branchId = rawId ? Number(rawId) : NaN;

  if (!Number.isInteger(branchId) || branchId <= 0) {
    return <Redirect href={'/branches' as Href} />;
  }

  return <BranchDetailScreen branchId={branchId} />;
}
