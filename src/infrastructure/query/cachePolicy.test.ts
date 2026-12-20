import { CACHE_POLICIES } from './cachePolicy';

describe('cachePolicy', () => {
  it('never persists NONE and keeps grace >= ttl for the rest', () => {
    expect(CACHE_POLICIES.NONE.persistTtlMs).toBe(0);
    for (const [name, p] of Object.entries(CACHE_POLICIES)) {
      if (name === 'NONE') continue;
      expect(p.offlineGraceMs).toBeGreaterThanOrEqual(p.persistTtlMs);
    }
  });
});
