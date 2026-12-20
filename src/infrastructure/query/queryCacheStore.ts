import { getRawDatabase, initializeDatabase } from '@/infrastructure/database/database';

import { getCachePolicy, type CachePolicyName } from './cachePolicy';

export const MAX_PAYLOAD_BYTES = 512 * 1024;
export const MAX_CACHE_ROWS = 500;
export const MAX_CACHE_BYTES = 20 * 1024 * 1024;
const ENVELOPE_VERSION = 1;

export type QueryCacheTarget = {
  cacheKey: string;
  scopeKey: string;
  permSig: string;
  policy: CachePolicyName;
};

export type QueryCacheSnapshot<T> = { data: T; cachedAt: number };

type Row = {
  payload: string;
  perm_sig: string;
  cached_at: number;
};

const writeChains = new Map<string, Promise<unknown>>();

function warn(operation: string, error: unknown): void {
  // Never log payloads or keys: they carry tenant/user identifiers.
  console.warn(`[QueryCache] ${operation} failed`, error instanceof Error ? error.message : 'unknown');
}

async function database() {
  await initializeDatabase();
  return getRawDatabase();
}

/** Returns a snapshot accepted by the policy, or null. Corrupt/foreign rows are deleted. */
export async function readQueryCache<T>(
  target: QueryCacheTarget,
  isOnline: boolean,
): Promise<QueryCacheSnapshot<T> | null> {
  const policy = getCachePolicy(target.policy);
  const maxAge = isOnline ? policy.persistTtlMs : policy.offlineGraceMs;
  if (maxAge <= 0) return null;

  try {
    const db = await database();
    const row = await db.getFirstAsync<Row>(
      'SELECT payload, perm_sig, cached_at FROM query_cache WHERE cache_key = ?',
      target.cacheKey,
    );
    if (!row) return null;

    const now = Date.now();
    let envelope: { v?: number; data?: unknown } | null = null;
    try {
      envelope = JSON.parse(row.payload) as { v?: number; data?: unknown };
    } catch {
      envelope = null;
    }

    const invalid =
      envelope?.v !== ENVELOPE_VERSION ||
      !('data' in (envelope ?? {})) ||
      row.perm_sig !== target.permSig ||
      now - row.cached_at > policy.offlineGraceMs;
    if (invalid) {
      await db.runAsync('DELETE FROM query_cache WHERE cache_key = ?', target.cacheKey);
      return null;
    }
    if (now - row.cached_at > maxAge) return null;

    void db
      .runAsync('UPDATE query_cache SET last_access = ? WHERE cache_key = ?', now, target.cacheKey)
      .catch(() => undefined);
    return { data: envelope!.data as T, cachedAt: row.cached_at };
  } catch (error) {
    warn('read', error);
    return null;
  }
}

/** Writes are serialized per key and never move cached_at backwards. */
export function writeQueryCache<T>(target: QueryCacheTarget, data: T): Promise<void> {
  const policy = getCachePolicy(target.policy);
  if (policy.persistTtlMs <= 0) return Promise.resolve();

  const previous = writeChains.get(target.cacheKey) ?? Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      const payload = JSON.stringify({ v: ENVELOPE_VERSION, data });
      const size = payload.length;
      if (size > MAX_PAYLOAD_BYTES) return;
      const now = Date.now();
      const db = await database();
      await db.runAsync(
        `INSERT INTO query_cache(cache_key, scope_key, perm_sig, payload, size_bytes, cached_at, expires_at, policy, last_access)
         VALUES (?,?,?,?,?,?,?,?,?)
         ON CONFLICT(cache_key) DO UPDATE SET
           scope_key=excluded.scope_key, perm_sig=excluded.perm_sig, payload=excluded.payload,
           size_bytes=excluded.size_bytes, cached_at=excluded.cached_at, expires_at=excluded.expires_at,
           policy=excluded.policy, last_access=excluded.last_access
         WHERE excluded.cached_at >= query_cache.cached_at`,
        target.cacheKey, target.scopeKey, target.permSig, payload, size,
        now, now + policy.offlineGraceMs, target.policy, now,
      );
    })
    .catch((error: unknown) => warn('write', error))
    .finally(() => {
      if (writeChains.get(target.cacheKey) === next) writeChains.delete(target.cacheKey);
    });
  writeChains.set(target.cacheKey, next);
  return next;
}

/** Deletes every row whose scope equals `scopeKey` or is nested below it (`scopeKey:...`). */
export async function deleteQueryCacheByScope(scopeKey: string): Promise<void> {
  try {
    const db = await database();
    await db.runAsync(
      "DELETE FROM query_cache WHERE scope_key = ?1 OR substr(scope_key, 1, length(?1) + 1) = ?1 || ':'",
      scopeKey,
    );
  } catch (error) {
    warn('deleteByScope', error);
  }
}

/** Removes rows whose cache key starts with `keyPrefix` (entity-level invalidation). */
export async function deleteQueryCacheByKeyPrefix(keyPrefix: string): Promise<void> {
  try {
    const db = await database();
    await db.runAsync(
      'DELETE FROM query_cache WHERE substr(cache_key, 1, length(?1)) = ?1',
      keyPrefix,
    );
  } catch (error) {
    warn('deleteByKeyPrefix', error);
  }
}

/**
 * Removes every row whose query key starts with `queryKey` (any scope). Cache keys are
 * `qc1|<scope>|<json(queryKey)>`, so the JSON prefix (without its closing bracket)
 * preceded by `|` identifies the entity without LIKE-escaping problems.
 */
export async function deleteQueryCacheByQueryKey(queryKey: readonly unknown[]): Promise<void> {
  const json = JSON.stringify(queryKey);
  const needle = `|${json.slice(0, -1)}`;
  try {
    const db = await database();
    await db.runAsync('DELETE FROM query_cache WHERE instr(cache_key, ?) > 0', needle);
  } catch (error) {
    warn('deleteByQueryKey', error);
  }
}

export async function clearQueryCache(): Promise<void> {
  try {
    const db = await database();
    await db.runAsync('DELETE FROM query_cache');
  } catch (error) {
    warn('clear', error);
  }
}

/** Removes expired rows, then trims least-recently-used rows past the row/size budget. */
export async function purgeQueryCache(now = Date.now()): Promise<void> {
  try {
    const db = await database();
    await db.runAsync('DELETE FROM query_cache WHERE expires_at < ?', now);

    for (let i = 0; i < 20; i += 1) {
      const stats = await db.getFirstAsync<{ rows: number; bytes: number | null }>(
        'SELECT COUNT(*) AS rows, SUM(size_bytes) AS bytes FROM query_cache',
      );
      const rows = stats?.rows ?? 0;
      const bytes = stats?.bytes ?? 0;
      if (rows <= MAX_CACHE_ROWS && bytes <= MAX_CACHE_BYTES) return;
      const drop = Math.max(1, Math.ceil(rows * 0.2));
      await db.runAsync(
        'DELETE FROM query_cache WHERE cache_key IN (SELECT cache_key FROM query_cache ORDER BY last_access ASC LIMIT ?)',
        drop,
      );
    }
  } catch (error) {
    warn('purge', error);
  }
}
