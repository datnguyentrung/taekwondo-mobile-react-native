import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Persistent TanStack Query snapshots. One row per scoped query key. */
export const queryCache = sqliteTable(
  'query_cache',
  {
    cacheKey: text('cache_key').primaryKey(),
    scopeKey: text('scope_key').notNull(),
    permSig: text('perm_sig').notNull(),
    payload: text('payload').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    cachedAt: integer('cached_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
    policy: text('policy').notNull(),
    lastAccess: integer('last_access').notNull(),
  },
  (table) => [
    index('idx_query_cache_scope').on(table.scopeKey),
    index('idx_query_cache_expires').on(table.expiresAt),
  ],
);

export type QueryCacheRow = typeof queryCache.$inferSelect;
