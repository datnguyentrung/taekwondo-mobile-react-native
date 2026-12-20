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
let maintenanceChain: Promise<void> = Promise.resolve();

/**
 * Bumped whenever rows are deleted for a session/scope change. A request that started
 * before the bump (logout, tenant/person switch) must not write its result afterwards,
 * otherwise the previous user's data would reappear in SQLite after cleanup.
 */
let cacheEpoch = 0;
export function getCacheEpoch(): number {
  return cacheEpoch;
}

function bumpCacheEpoch(reason: string): void {
  cacheEpoch += 1;
  if (__DEV__) {
    console.info('[AUTHZ] cache_epoch_bumped', { cacheEpoch, reason });
  }
}

/**
 * Serializes delete/clear operations against each other and waits for any in-flight
 * writes to finish before running the DELETE SQL, preventing stale writes from
 * resurrecting deleted rows.
 */
function runSerializedMaintenance(operation: () => Promise<void>): Promise<void> {
  const next = maintenanceChain
    .catch(() => undefined)
    .then(async () => {
      const pendingWrites = [...writeChains.values()];
      if (pendingWrites.length > 0) {
        await Promise.allSettled(pendingWrites);
      }
      await operation();
    });
  maintenanceChain = next;
  return next;
}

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
export function writeQueryCache<T>(
  target: QueryCacheTarget,
  data: T,
  epoch: number = cacheEpoch,
): Promise<void> {
  const policy = getCachePolicy(target.policy);
  if (policy.persistTtlMs <= 0 || epoch !== cacheEpoch) return Promise.resolve();

  const previous = writeChains.get(target.cacheKey) ?? Promise.resolve();
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      if (epoch !== cacheEpoch) return;
      const payload = JSON.stringify({ v: ENVELOPE_VERSION, data });
      const size = payload.length;
      if (size > MAX_PAYLOAD_BYTES) return;
      const now = Date.now();
      const db = await database();
      if (epoch !== cacheEpoch) return;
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
export function deleteQueryCacheByScope(scopeKey: string): Promise<void> {
  bumpCacheEpoch('scope_change');
  return runSerializedMaintenance(async () => {
    try {
      const db = await database();
      await db.runAsync(
        "DELETE FROM query_cache WHERE scope_key = ?1 OR substr(scope_key, 1, length(?1) + 1) = ?1 || ':'",
        scopeKey,
      );
    } catch (error) {
      warn('deleteByScope', error);
    }
  });
}

/** Removes rows whose cache key starts with `keyPrefix` (entity-level invalidation). */
export function deleteQueryCacheByKeyPrefix(keyPrefix: string): Promise<void> {
  return runSerializedMaintenance(async () => {
    try {
      const db = await database();
      await db.runAsync(
        'DELETE FROM query_cache WHERE substr(cache_key, 1, length(?1)) = ?1',
        keyPrefix,
      );
    } catch (error) {
      warn('deleteByKeyPrefix', error);
    }
  });
}

/**
 * Removes every row whose query key starts with `queryKey` (any scope). Cache keys are
 * `qc1|<scope>|<json(queryKey)>`, so matching the JSON prefix followed by `,` or `]`
 * enforces element boundaries (e.g. `["courses"]` never deletes `["courses-archive"]`).
 */
export function deleteQueryCacheByQueryKey(queryKey: readonly unknown[]): Promise<void> {
  const json = JSON.stringify(queryKey);
  const exactNeedle = `|${json}`;
  const prefixNeedle = queryKey.length > 0 ? `|${json.slice(0, -1)},` : null;
  return runSerializedMaintenance(async () => {
    try {
      const db = await database();
      if (prefixNeedle) {
        await db.runAsync(
          'DELETE FROM query_cache WHERE instr(cache_key, ?1) > 0 OR instr(cache_key, ?2) > 0',
          exactNeedle,
          prefixNeedle,
        );
      } else {
        await db.runAsync('DELETE FROM query_cache WHERE instr(cache_key, ?) > 0', exactNeedle);
      }
    } catch (error) {
      warn('deleteByQueryKey', error);
    }
  });
}

/** Deletes rows written under a different permission signature after a permission change. */
export function deleteQueryCacheByPermSigMismatch(permSig: string): Promise<void> {
  bumpCacheEpoch('perm_sig_changed');
  return runSerializedMaintenance(async () => {
    try {
      const db = await database();
      await db.runAsync('DELETE FROM query_cache WHERE perm_sig != ?', permSig);
    } catch (error) {
      warn('deleteByPermSigMismatch', error);
    }
  });
}

export function clearQueryCache(): Promise<void> {
  bumpCacheEpoch('clear');
  return runSerializedMaintenance(async () => {
    try {
      const db = await database();
      await db.runAsync('DELETE FROM query_cache');
    } catch (error) {
      warn('clear', error);
    }
  });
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
