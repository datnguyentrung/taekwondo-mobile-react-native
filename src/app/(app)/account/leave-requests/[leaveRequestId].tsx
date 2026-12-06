import { useLocalSearchParams } from 'expo-router';

import { LeaveRequestDetailScreen } from '@/features/leave-request';

export default function LeaveRequestDetailRoute() {
  const { leaveRequestId } = useLocalSearchParams<{ leaveRequestId: string }>();
  return leaveRequestId ? <LeaveRequestDetailScreen leaveRequestId={leaveRequestId} /> : null;
}
