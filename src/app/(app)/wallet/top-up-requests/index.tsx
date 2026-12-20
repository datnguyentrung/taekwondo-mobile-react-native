import { Permission } from '@/features/authorization';
import { TopUpRequestReviewListScreen } from '@/features/wallet';
import { RequirePermission } from '@/routes/navigation/RequirePermission';

export default function TopUpRequestReviewListRoute() {
  return (
    <RequirePermission permission={Permission.WALLET_TOP_UP_REVIEW}>
      <TopUpRequestReviewListScreen />
    </RequirePermission>
  );
}

