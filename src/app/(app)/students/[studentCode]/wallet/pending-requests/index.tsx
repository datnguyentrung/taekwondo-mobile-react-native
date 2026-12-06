import { useLocalSearchParams } from 'expo-router';
import { PendingTopUpRequestsScreen } from '@/features/wallet';

export default function StudentPendingTopUpRequestsRoute() {
  const { studentCode } = useLocalSearchParams<{ studentCode?: string }>();
  return <PendingTopUpRequestsScreen studentCode={studentCode} />;
}
