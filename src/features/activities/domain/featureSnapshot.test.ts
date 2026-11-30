import { compareFeatureVersions, featureSnapshotIsFresh, isFeatureSnapshot, mergeFeatureSnapshot, type FeatureSnapshot } from './featureSnapshot';
const snapshot = (version: string, verifiedAt = 1000): FeatureSnapshot => ({ scope: 'GLOBAL', version, verifiedAt, updatedAt: 'now', features: { sparring: false } });
it('compares versions beyond JavaScript integer precision', () => {
 expect(compareFeatureVersions('9007199254740993', '9007199254740992')).toBeGreaterThan(0);
 expect(compareFeatureVersions('100', '99')).toBeGreaterThan(0);
});
it('ignores stale and duplicate events, accepts gaps and fresh confirmations', () => {
 const current = snapshot('100');
 expect(mergeFeatureSnapshot(current, snapshot('99', 2000))).toBe(current);
 expect(mergeFeatureSnapshot(current, snapshot('100'))).toBe(current);
 expect(mergeFeatureSnapshot(current, snapshot('103')).version).toBe('103');
 expect(mergeFeatureSnapshot(current, snapshot('100', 2000)).verifiedAt).toBe(2000);
});
it('rejects malformed snapshots and expires at 60 seconds', () => {
 expect(isFeatureSnapshot(snapshot('1'))).toBe(true);
 expect(isFeatureSnapshot({ ...snapshot('1'), scope: 'TENANT' })).toBe(false);
 expect(isFeatureSnapshot({ ...snapshot('1'), features: { sparring: 'false' } })).toBe(false);
 expect(isFeatureSnapshot(snapshot('01'))).toBe(false);
 expect(featureSnapshotIsFresh(snapshot('1'), 60999)).toBe(true);
 expect(featureSnapshotIsFresh(snapshot('1'), 61000)).toBe(false);
});
