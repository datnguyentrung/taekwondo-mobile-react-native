import { useLocalSearchParams } from 'expo-router';

import { Permission } from '@/features/authorization';
import { TopUpRequestReviewDetailScreen } from '@/features/wallet';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function TopUpRequestReviewDetailRoute() {
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  return (
    <RequirePermission permission={Permission.WALLET_TOP_UP_REVIEW}>
      <TopUpRequestReviewDetailScreen requestId={requestId} />
    </RequirePermission>
  );
}

