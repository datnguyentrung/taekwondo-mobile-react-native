import { useLocalSearchParams } from 'expo-router';

import { StudentLeaveRequestScreen } from '@/features/leave-request';

export default function NewLeaveRequestRoute() {
  const params = useLocalSearchParams<{
    personId?: string;
    classSessionId?: string;
    courseName?: string;
    sessionDate?: string;
    startTime?: string;
    endTime?: string;
    locationName?: string;
  }>();

  return (
    <StudentLeaveRequestScreen
      personId={params.personId}
      classSessionId={params.classSessionId}
      courseName={params.courseName}
      sessionDate={params.sessionDate}
      startTime={params.startTime}
      endTime={params.endTime}
      locationName={params.locationName}
    />
  );
}
