const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export type CachePolicyName = 'NONE' | 'SHORT' | 'STANDARD' | 'LONG' | 'STATIC';

export type CachePolicy = {
  /** How long data counts as fresh (no refetch). */
  staleTime: number;
  /** How long an unused query stays in memory. */
  gcTime: number;
  /** Oldest SQLite snapshot accepted while online. 0 = never persisted. */
  persistTtlMs: number;
  /** Oldest SQLite snapshot accepted while offline; also the row retention. */
  offlineGraceMs: number;
  /** Age after which the UI should label data as outdated. */
  staleLabelAfterMs: number;
};

export const CACHE_POLICIES: Record<CachePolicyName, CachePolicy> = {
  NONE: { staleTime: 0, gcTime: MINUTE, persistTtlMs: 0, offlineGraceMs: 0, staleLabelAfterMs: 0 },
  SHORT: { staleTime: 30_000, gcTime: 10 * MINUTE, persistTtlMs: 6 * HOUR, offlineGraceMs: DAY, staleLabelAfterMs: 30 * MINUTE },
  STANDARD: { staleTime: 5 * MINUTE, gcTime: 10 * MINUTE, persistTtlMs: DAY, offlineGraceMs: 3 * DAY, staleLabelAfterMs: HOUR },
  LONG: { staleTime: 30 * MINUTE, gcTime: 30 * MINUTE, persistTtlMs: 7 * DAY, offlineGraceMs: 14 * DAY, staleLabelAfterMs: DAY },
  STATIC: { staleTime: Infinity, gcTime: HOUR, persistTtlMs: 30 * DAY, offlineGraceMs: 30 * DAY, staleLabelAfterMs: 7 * DAY },
};

export function getCachePolicy(name: CachePolicyName): CachePolicy {
  return CACHE_POLICIES[name];
}
