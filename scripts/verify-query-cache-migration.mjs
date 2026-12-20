// Runs the real SQL migrations (0000-0002) on a real SQLite engine (node:sqlite) and exercises
// the exact statements used by queryCacheStore. Usage: node scripts/verify-query-cache-migration.mjs
// Note: this verifies SQL/schema semantics, not expo-sqlite on a device.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const dir = new URL("../src/infrastructure/database/migrations/", import.meta.url);
const apply = (db, file) => {
  for (const stmt of readFileSync(new URL(file, dir), "utf8").split("--> statement-breakpoint")) {
    if (stmt.trim()) db.exec(stmt);
  }
};
const cols = (db, t) => db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
const idx = (db) => db.prepare("PRAGMA index_list(query_cache)").all().map((i) => i.name);
const results = [];
const ok = (name) => { results.push(name); console.log("PASS", name); };

// 1. Fresh install: 0000 -> 0001 -> 0002
{
  const db = new DatabaseSync(":memory:");
  ["0000_zippy_thunderbolt.sql", "0001_activity_feature_snapshot.sql", "0002_query_cache.sql"].forEach((f) => apply(db, f));
  assert.deepEqual(cols(db, "query_cache"), ["cache_key", "scope_key", "perm_sig", "payload", "size_bytes", "cached_at", "expires_at", "policy", "last_access"]);
  assert.ok(idx(db).includes("idx_query_cache_scope") && idx(db).includes("idx_query_cache_expires"));
  assert.ok(cols(db, "app_metadata").length && cols(db, "activity_feature_snapshot").length);
  ok("fresh install creates query_cache + indexes, keeps older tables");
}

// 2. Upgrade of an existing DB that already holds data from 0000/0001
const up = new DatabaseSync(":memory:");
apply(up, "0000_zippy_thunderbolt.sql");
apply(up, "0001_activity_feature_snapshot.sql");
up.prepare("INSERT INTO app_metadata(key,value,updated_at) VALUES (?,?,?)").run("qcache:v1:t=1:u=2:courses", "{}", 1);
up.prepare("INSERT INTO app_metadata(key,value,updated_at) VALUES (?,?,?)").run("qcache:v1:other", "{}", 1);
up.prepare("INSERT INTO app_metadata(key,value,updated_at) VALUES (?,?,?)").run("theme", "dark", 1);
const snapCols = cols(up, "activity_feature_snapshot");
up.exec(`INSERT INTO activity_feature_snapshot(${snapCols.join(",")}) VALUES (${snapCols.map((c) => (c === "scope" ? "'GLOBAL'" : c === "version" ? "3" : "'{}'")).join(",")})`);
apply(up, "0002_query_cache.sql");
{
  const keys = up.prepare("SELECT key FROM app_metadata ORDER BY key").all().map((r) => r.key);
  assert.deepEqual(keys, ["theme"], "legacy qcache rows removed, other metadata kept");
  assert.equal(up.prepare("SELECT COUNT(*) c FROM activity_feature_snapshot").get().c, 1, "snapshot row kept");
  ok("upgrade removes legacy qcache:v1:* rows, keeps other app_metadata and the feature snapshot");
}

// 3. Statements used by queryCacheStore, on the upgraded DB
const db = up;
const upsert = db.prepare(`INSERT INTO query_cache(cache_key, scope_key, perm_sig, payload, size_bytes, cached_at, expires_at, policy, last_access)
  VALUES (?,?,?,?,?,?,?,?,?)
  ON CONFLICT(cache_key) DO UPDATE SET
    scope_key=excluded.scope_key, perm_sig=excluded.perm_sig, payload=excluded.payload,
    size_bytes=excluded.size_bytes, cached_at=excluded.cached_at, expires_at=excluded.expires_at,
    policy=excluded.policy, last_access=excluded.last_access
  WHERE excluded.cached_at >= query_cache.cached_at`);
const put = (key, scope, at, payload = "{}") => upsert.run(key, scope, "sig", payload, payload.length, at, at + 1000, "STANDARD", at);
put('qc1|t=1:u=2:p=3|["courses"]', "t=1:u=2:p=3", 100, '{"v":1,"data":1}');
put('qc1|t=1:u=2:p=3|["courses"]', "t=1:u=2:p=3", 50, '{"v":1,"data":"older"}');
assert.equal(db.prepare("SELECT payload FROM query_cache WHERE cache_key=?").get('qc1|t=1:u=2:p=3|["courses"]').payload, '{"v":1,"data":1}');
ok("upsert never moves cached_at backwards (older write ignored)");
put('qc1|t=1:u=2:p=3|["courses"]', "t=1:u=2:p=3", 200, '{"v":1,"data":2}');
assert.equal(db.prepare("SELECT cached_at c FROM query_cache").get().c, 200);
ok("upsert accepts a newer write");

put('qc1|t=1:u=22|["branches"]', "t=1:u=22", 1);
put('qc1|t=1:u=2|["branches"]', "t=1:u=2", 1);
db.prepare("DELETE FROM query_cache WHERE scope_key = ?1 OR substr(scope_key, 1, length(?1) + 1) = ?1 || ':'").run("t=1:u=2");
assert.deepEqual(db.prepare("SELECT scope_key s FROM query_cache").all().map((r) => r.s), ["t=1:u=22"]);
ok("deleteByScope removes the scope and nested person scopes, not the look-alike user u=22");

put('qc1|t=1:u=9|["class-sessions","list",1]', "t=1:u=9", 1);
put('qc1|t=1:u=9|["class-sessions-other"]', "t=1:u=9", 1);
const needle = `|${JSON.stringify(["class-sessions"]).slice(0, -1)}`;
db.prepare("DELETE FROM query_cache WHERE instr(cache_key, ?) > 0").run(needle);
assert.deepEqual(db.prepare("SELECT cache_key k FROM query_cache WHERE scope_key='t=1:u=9'").all().map((r) => r.k), ['qc1|t=1:u=9|["class-sessions-other"]']);
ok("deleteByQueryKey matches the key prefix only");

db.prepare("DELETE FROM query_cache WHERE expires_at < ?").run(10_000);
assert.equal(db.prepare("SELECT COUNT(*) c FROM query_cache").get().c, 0);
ok("purge removes expired rows");

for (let i = 0; i < 10; i++) put(`k${i}`, "t=1:u=5", 5_000 + i);
db.prepare("UPDATE query_cache SET last_access = ? WHERE cache_key = 'k0'").run(9_999_999);
db.prepare("DELETE FROM query_cache WHERE cache_key IN (SELECT cache_key FROM query_cache ORDER BY last_access ASC LIMIT ?)").run(3);
const left = db.prepare("SELECT cache_key k FROM query_cache").all().map((r) => r.k);
assert.equal(left.length, 7);
assert.ok(left.includes("k0"), "most recently accessed row survives the LRU trim");
ok("LRU trim drops least-recently-used rows first");

db.exec("DELETE FROM query_cache");
assert.equal(db.prepare("SELECT COUNT(*) c FROM query_cache").get().c, 0);
ok("clear empties the table");
console.log(`\n${results.length} checks passed on SQLite ${db.prepare("select sqlite_version() v").get().v}`);
