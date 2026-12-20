type Row = Record<string, unknown>;

function loadStore() {
  jest.resetModules();
  const rows = new Map<string, Row>();
  const db = {
    getFirstAsync: jest.fn(async (sql: string, ...args: unknown[]) => {
      if (sql.includes('FROM query_cache WHERE cache_key')) return rows.get(args[0] as string) ?? null;
      return { rows: rows.size, bytes: 0 };
    }),
    runAsync: jest.fn(async (sql: string, ...args: unknown[]) => {
      if (sql.startsWith('INSERT INTO query_cache')) {
        const [cache_key, scope_key, perm_sig, payload, size_bytes, cached_at] = args;
        const old = rows.get(cache_key as string);
        if (!old || (cached_at as number) >= (old.cached_at as number)) {
          rows.set(cache_key as string, { cache_key, scope_key, perm_sig, payload, size_bytes, cached_at });
        }
      } else if (sql.startsWith('DELETE FROM query_cache WHERE cache_key =')) {
        rows.delete(args[0] as string);
      } else if (sql === 'DELETE FROM query_cache') {
        rows.clear();
      } else if (sql.startsWith('DELETE FROM query_cache WHERE scope_key')) {
        const scope = args[0] as string;
        for (const [k, r] of rows) {
          const s = r.scope_key as string;
          if (s === scope || s.startsWith(`${scope}:`)) rows.delete(k);
        }
      } else if (sql.includes('instr(cache_key')) {
        const needles = args.map((a) => String(a));
        for (const k of rows.keys()) {
          if (needles.some((needle) => k.includes(needle))) rows.delete(k);
        }
      } else if (sql === 'DELETE FROM query_cache WHERE perm_sig != ?') {
        const permSig = args[0] as string;
        for (const [k, r] of rows) {
          if (r.perm_sig !== permSig) rows.delete(k);
        }
      }
      return { changes: 1, lastInsertRowId: 0 };
    }),
  };
  jest.doMock('@/infrastructure/database/database', () => ({
    initializeDatabase: async () => undefined,
    getRawDatabase: () => db,
  }));
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const store = require('./queryCacheStore') as typeof import('./queryCacheStore');
  return { store, rows, db };
}

const target = (over: Partial<import('./queryCacheStore').QueryCacheTarget> = {}) => ({
  cacheKey: 'qc1|t=1:u=2:p=3|["courses"]',
  scopeKey: 't=1:u=2:p=3',
  permSig: 'sig',
  policy: 'STANDARD' as const,
  ...over,
});

describe('queryCacheStore', () => {
  it('round-trips a snapshot', async () => {
    const { store } = loadStore();
    await store.writeQueryCache(target(), { a: 1 });
    const snap = await store.readQueryCache<{ a: number }>(target(), true);
    expect(snap?.data).toEqual({ a: 1 });
  });

  it('misses when never written', async () => {
    const { store } = loadStore();
    expect(await store.readQueryCache(target(), true)).toBeNull();
  });

  it('does not persist NONE policy', async () => {
    const { store, rows } = loadStore();
    await store.writeQueryCache(target({ policy: 'NONE' }), 1);
    expect(rows.size).toBe(0);
  });

  it('rejects data older than persist TTL online but accepts within offline grace', async () => {
    const { store, rows } = loadStore();
    await store.writeQueryCache(target(), { a: 1 });
    const row = rows.get(target().cacheKey)!;
    row.cached_at = Date.now() - 2 * 24 * 3600 * 1000; // STANDARD: ttl 24h, grace 72h
    expect(await store.readQueryCache(target(), true)).toBeNull();
    expect(rows.has(target().cacheKey)).toBe(true);
    expect((await store.readQueryCache(target(), false))?.data).toEqual({ a: 1 });
  });

  it('deletes rows beyond offline grace', async () => {
    const { store, rows } = loadStore();
    await store.writeQueryCache(target(), 1);
    rows.get(target().cacheKey)!.cached_at = Date.now() - 4 * 24 * 3600 * 1000;
    expect(await store.readQueryCache(target(), false)).toBeNull();
    expect(rows.size).toBe(0);
  });

  it('deletes corrupt payloads', async () => {
    const { store, rows } = loadStore();
    await store.writeQueryCache(target(), 1);
    rows.get(target().cacheKey)!.payload = '{bad';
    expect(await store.readQueryCache(target(), true)).toBeNull();
    expect(rows.size).toBe(0);
  });

  it('discards rows written under another permission signature', async () => {
    const { store, rows } = loadStore();
    await store.writeQueryCache(target({ permSig: 'old' }), 1);
    expect(await store.readQueryCache(target({ permSig: 'new' }), true)).toBeNull();
    expect(rows.size).toBe(0);
  });

  it('skips oversized payloads', async () => {
    const { store, rows } = loadStore();
    await store.writeQueryCache(target(), 'x'.repeat(store.MAX_PAYLOAD_BYTES + 1));
    expect(rows.size).toBe(0);
  });

  it('deletes by scope including nested scopes only', async () => {
    const { store, rows } = loadStore();
    await store.writeQueryCache(target({ cacheKey: 'a', scopeKey: 't=1:u=2' }), 1);
    await store.writeQueryCache(target({ cacheKey: 'b', scopeKey: 't=1:u=2:p=3' }), 1);
    await store.writeQueryCache(target({ cacheKey: 'c', scopeKey: 't=1:u=22' }), 1);
    await store.deleteQueryCacheByScope('t=1:u=2');
    expect([...rows.keys()]).toEqual(['c']);
  });

  it('clears everything', async () => {
    const { store, rows } = loadStore();
    await store.writeQueryCache(target(), 1);
    await store.clearQueryCache();
    expect(rows.size).toBe(0);
  });

  describe("session-change race", () => {
    it("drops a write from a request that started before logout (clear)", async () => {
      const { store, rows } = loadStore();
      const epoch = store.getCacheEpoch();
      await store.clearQueryCache(); // logout while the request is in flight
      await store.writeQueryCache(target(), { stale: true }, epoch); // response arrives afterwards
      expect(rows.size).toBe(0);
    });

    it("drops a queued write when the cache is cleared before it runs", async () => {
      const { store, rows } = loadStore();
      const pending = store.writeQueryCache(target(), { a: 1 });
      const cleared = store.clearQueryCache();
      await Promise.all([pending, cleared]);
      expect(rows.size).toBe(0);
    });

    it("drops writes started before a tenant/person scope cleanup", async () => {
      const { store, rows } = loadStore();
      const epoch = store.getCacheEpoch();
      await store.deleteQueryCacheByScope("t=1:u=2");
      await store.writeQueryCache(target(), 1, epoch);
      expect(rows.size).toBe(0);
    });

    it("accepts writes from requests started after the cleanup (new session)", async () => {
      const { store, rows } = loadStore();
      await store.clearQueryCache();
      await store.writeQueryCache(target(), 1, store.getCacheEpoch());
      expect(rows.size).toBe(1);
    });

    it("deletes by queryKey respecting JSON element boundaries", async () => {
      const { store, rows } = loadStore();
      await store.writeQueryCache(target({ cacheKey: 'qc1|t=1:u=2:p=3|["courses"]' }), 1);
      await store.writeQueryCache(target({ cacheKey: 'qc1|t=1:u=2:p=3|["courses",{"page":1}]' }), 2);
      await store.writeQueryCache(target({ cacheKey: 'qc1|t=1:u=2:p=3|["courses-archive"]' }), 3);

      await store.deleteQueryCacheByQueryKey(['courses']);
      expect([...rows.keys()]).toEqual(['qc1|t=1:u=2:p=3|["courses-archive"]']);
    });

    it("serializes deleteQueryCacheByQueryKey behind in-flight writes", async () => {
      const { store, rows } = loadStore();
      const write = store.writeQueryCache(target({ cacheKey: 'qc1|t=1:u=2:p=3|["courses"]' }), { old: true });
      const del = store.deleteQueryCacheByQueryKey(['courses']);
      await Promise.all([write, del]);
      expect(rows.size).toBe(0);
    });

    it("deletes rows with mismatched permission signatures and bumps cacheEpoch", async () => {
      const { store, rows } = loadStore();
      await store.writeQueryCache(target({ cacheKey: 'a', permSig: 'sig-old' }), 1);
      await store.writeQueryCache(target({ cacheKey: 'b', permSig: 'sig-new' }), 2);
      const beforeEpoch = store.getCacheEpoch();

      await store.deleteQueryCacheByPermSigMismatch('sig-new');
      expect(store.getCacheEpoch()).toBe(beforeEpoch + 1);
      expect([...rows.keys()]).toEqual(['b']);
    });
  });
});
