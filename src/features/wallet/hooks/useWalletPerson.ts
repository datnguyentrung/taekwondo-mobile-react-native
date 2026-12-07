import { useAuthSession } from '@/features/authentication';
import { usePerson } from '@/features/person';
import { useQuery } from '@tanstack/react-query';
import { walletApi } from '../api/walletApi';
import { walletKeys } from '../queries/walletQueries';

/** Resolve the route's person, or the account's active context, without fixture fallbacks. */
export function useWalletPerson(studentCode?: string, context: 'admin-student' | 'account' = 'admin-student', enabled = true) {
  const { activeContext } = useAuthSession();
  const isAccount = context === 'account';
  const personIdentifier = enabled ? (isAccount ? activeContext?.personId : studentCode) : undefined;
  // Account wallet permissions do not imply permission to read administrative person details.
  const personQuery = usePerson(isAccount ? undefined : personIdentifier);
  const walletPersonQuery = useQuery({
    queryKey: walletKeys.byPerson(personIdentifier),
    queryFn: () => walletApi.getByPerson(personIdentifier!),
    enabled: isAccount && Boolean(personIdentifier),
    staleTime: 30_000,
    // Keep the full wallet in cache so the balance and person share one request.
    select: (wallet) => wallet.person,
  });
  const query = isAccount ? walletPersonQuery : personQuery;
  return { ...query, personIdentifier };
}
