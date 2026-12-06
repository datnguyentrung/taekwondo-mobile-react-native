import { useAuthSession } from '@/features/authentication';
import { usePerson } from '@/features/person';

/** Resolve the route's person, or the account's active context, without fixture fallbacks. */
export function useWalletPerson(studentCode?: string, context: 'admin-student' | 'account' = 'admin-student') {
  const { activeContext } = useAuthSession();
  const personIdentifier = context === 'account' ? activeContext?.personId : studentCode;
  const query = usePerson(personIdentifier);
  return { ...query, personIdentifier };
}
