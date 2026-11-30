export type FeatureFlags = Record<string, boolean>;
export type FeatureSnapshot = {
  scope: 'GLOBAL'; version: string; updatedAt: string;
  features: FeatureFlags; verifiedAt: number;
};
export function isFeatureSnapshot(value: unknown): value is FeatureSnapshot {
  if (!value || typeof value !== 'object') return false;
  const s = value as FeatureSnapshot;
  return s.scope === 'GLOBAL' && typeof s.version === 'string' && /^(0|[1-9][0-9]*)$/.test(s.version)
    && typeof s.updatedAt === 'string' && Number.isFinite(s.verifiedAt) && s.verifiedAt > 0
    && !!s.features && typeof s.features === 'object' && !Array.isArray(s.features)
    && Object.values(s.features).every(value => typeof value === 'boolean');
}
export function compareFeatureVersions(a: string, b: string): number {
  return a.length !== b.length ? a.length - b.length : a.localeCompare(b);
}
export function mergeFeatureSnapshot(current: FeatureSnapshot | undefined, next: FeatureSnapshot): FeatureSnapshot {
  if (!current) return next;
  const order = compareFeatureVersions(next.version, current.version);
  if (order < 0 || (order === 0 && next.verifiedAt <= current.verifiedAt)) return current;
  return next;
}
export function featureSnapshotIsFresh(snapshot: FeatureSnapshot | undefined, now = Date.now()): boolean {
  return !!snapshot && snapshot.verifiedAt <= now + 5000 && now - snapshot.verifiedAt < 60000;
}
