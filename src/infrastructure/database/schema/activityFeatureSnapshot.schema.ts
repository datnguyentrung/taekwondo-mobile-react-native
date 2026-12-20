import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

/** Declared for schema parity with migration 0001; accessed through raw SQL. */
export const activityFeatureSnapshot = sqliteTable('activity_feature_snapshot', {
  scope: text('scope').primaryKey(),
  version: text('version').notNull(),
  payload: text('payload').notNull(),
});
