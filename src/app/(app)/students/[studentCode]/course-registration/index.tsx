import { useLocalSearchParams } from 'expo-router';
import { TrainingPlanRegistrationScreen } from '@/features/student-commerce';

export default function StudentCourseRegistrationRoute() {
  const { studentCode } = useLocalSearchParams<{ studentCode?: string }>();
  return <TrainingPlanRegistrationScreen studentCode={studentCode} />;
}
