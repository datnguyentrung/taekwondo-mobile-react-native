import { getRawDatabase, initializeDatabase } from '@/infrastructure/database/database';
import { isFeatureSnapshot, type FeatureSnapshot } from '../domain/featureSnapshot';
let writes: Promise<unknown> = Promise.resolve();
export async function readFeatureSnapshot(): Promise<FeatureSnapshot | undefined> {
  await initializeDatabase();
  const row = await getRawDatabase().getFirstAsync<{ payload: string }>(
    "SELECT payload FROM activity_feature_snapshot WHERE scope = 'GLOBAL'");
  try { const value: unknown = row ? JSON.parse(row.payload) : undefined; return isFeatureSnapshot(value) ? value : undefined; }
  catch { return undefined; }
}
export function persistFeatureSnapshot(snapshot: FeatureSnapshot): Promise<void> {
  const next = writes.catch(() => undefined).then(async () => {
    await initializeDatabase();
    await getRawDatabase().runAsync(
      "INSERT INTO activity_feature_snapshot(scope,version,payload) VALUES ('GLOBAL',?,?) ON CONFLICT(scope) DO UPDATE SET version=excluded.version,payload=excluded.payload WHERE length(excluded.version)>length(activity_feature_snapshot.version) OR (length(excluded.version)=length(activity_feature_snapshot.version) AND excluded.version>=activity_feature_snapshot.version)",
      snapshot.version, JSON.stringify(snapshot));
  });
  writes = next;
  return next;
}
