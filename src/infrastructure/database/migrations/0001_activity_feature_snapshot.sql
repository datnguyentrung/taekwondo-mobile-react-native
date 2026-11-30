CREATE TABLE activity_feature_snapshot (
 scope TEXT PRIMARY KEY NOT NULL CHECK (scope = 'GLOBAL'),
 version TEXT NOT NULL,
 payload TEXT NOT NULL
);
