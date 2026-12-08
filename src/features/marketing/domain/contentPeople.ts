export interface ContentPersonSelection { userId: string; personId: string; }
export function contentPeople(primaryUserId: string, primaryPersonId: string, contributors: readonly ContentPersonSelection[]) {
  if (!primaryUserId || !primaryPersonId || contributors.some(p => !p.userId || !p.personId || p.personId === primaryPersonId)
    || new Set(contributors.map(p => p.personId)).size !== contributors.length) return null;
  return { primaryUserId, primaryPersonId, contributors: contributors.map(({userId, personId}) => ({userId, personId})) };
}
