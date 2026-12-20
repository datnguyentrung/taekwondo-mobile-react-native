CREATE TABLE `query_cache` (
	`cache_key` text PRIMARY KEY NOT NULL,
	`scope_key` text NOT NULL,
	`perm_sig` text NOT NULL,
	`payload` text NOT NULL,
	`size_bytes` integer NOT NULL,
	`cached_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	`policy` text NOT NULL,
	`last_access` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_query_cache_scope` ON `query_cache` (`scope_key`);
--> statement-breakpoint
CREATE INDEX `idx_query_cache_expires` ON `query_cache` (`expires_at`);
--> statement-breakpoint
DELETE FROM `app_metadata` WHERE `key` LIKE 'qcache:v1:%';
