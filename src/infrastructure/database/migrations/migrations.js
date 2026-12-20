// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import journal from './meta/_journal.json';
import m0000 from './0000_zippy_thunderbolt.sql';
import m0001 from './0001_activity_feature_snapshot.sql';
import m0002 from './0002_query_cache.sql';

  export default {
    journal,
    migrations: {
      m0000,
      m0001,
      m0002
    }
  }
  