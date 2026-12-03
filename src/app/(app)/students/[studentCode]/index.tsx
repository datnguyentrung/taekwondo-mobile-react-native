import { useLocalSearchParams } from 'expo-router';

import { PersonDetailScreen } from '@/features/person';

export default function StudentDetailRoute() {
  const { studentCode, personType } = useLocalSearchParams<{ studentCode?: string; personType?: "student" | "coach" }>();
  return <PersonDetailScreen studentCode={studentCode} personType={personType} />;
}
