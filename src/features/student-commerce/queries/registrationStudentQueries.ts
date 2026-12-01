import { useQuery } from '@tanstack/react-query';
import { personApi } from '@/features/person/api/personApi';
import type { PersonSimpleResponse } from '@/features/person/api/person.dto';
import { BeltLabel, PersonStatusLabel } from '@/features/person/constants/person.constants';
import type { TrainingPlanRegistrationStudentView } from '../types';

const REGISTRATION_PAGE_SIZE = 20;
const registrationStudentKeys = {
  students: (search: string) => ['training-plan-registration', 'students', search.trim()] as const,
};

export function mapPersonToRegistrationStudent(
  person: PersonSimpleResponse,
): TrainingPlanRegistrationStudentView {
  return {
    personId: person.personId,
    personCode: person.personCode ?? person.personId,
    fullName: person.fullName,
    beltLabel: BeltLabel[person.currentBelt],
    statusLabel: PersonStatusLabel[person.status],
    birthDate: person.birthDate,
    gender: person.gender,
    faceImagePath: person.faceImagePath,
    currentBelt: person.currentBelt,
    status: person.status,
    position: person.position,
  };
}

export function useRegistrationStudentSearch(search: string, enabled = true) {
  const normalizedSearch = search.trim();

  return useQuery({
    queryKey: registrationStudentKeys.students(normalizedSearch),
    queryFn: async () => {
      const response = await personApi.list({
        search: normalizedSearch || undefined,
        status: 'ACTIVE',
        isStudent: true,
        page: 0,
        size: REGISTRATION_PAGE_SIZE,
      });

      return response.content.map(mapPersonToRegistrationStudent);
    },
    enabled,
    staleTime: 30_000,
  });
}
