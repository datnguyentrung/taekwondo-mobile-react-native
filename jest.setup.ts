// jest.mock('@react-native-firebase/app', () => ({}));
// jest.mock('@react-native-firebase/messaging', () => ({
//   AuthorizationStatus: { AUTHORIZED: 1, PROVISIONAL: 2 },
//   getMessaging: jest.fn(() => ({})),
//   getToken: jest.fn(async () => null),
//   hasPermission: jest.fn(async () => 0),
//   requestPermission: jest.fn(async () => 0),
//   onMessage: jest.fn(() => jest.fn()),
//   onTokenRefresh: jest.fn(() => jest.fn()),
//   deleteToken: jest.fn(async () => undefined),
//   setBackgroundMessageHandler: jest.fn(),
// }));

jest.mock("lucide-react-native", () => {
  const React = require("react");
  const { View } = require("react-native");
  return new Proxy(
    {},
    {
      get: () => (props: object) => React.createElement(View, props),
    },
  );
});

jest.mock(
  "reicon-react-native",
  () => {
    const React = require("react");
    const { View } = require("react-native");
    return new Proxy(
      {},
      {
        get: () => (props: object) => React.createElement(View, props),
      },
    );
  },
  { virtual: true },
);

// Native SQLite is unavailable under Jest. The cache layer treats every SQLite
// failure as a cache miss, so a no-op database keeps modules importable.
jest.mock("expo-sqlite", () => {
  const noop = () => undefined;
  const database = {
    execSync: noop,
    runSync: () => ({ changes: 0, lastInsertRowId: 0 }),
    getAllSync: () => [],
    getFirstSync: () => null,
    execAsync: async () => undefined,
    runAsync: async () => ({ changes: 0, lastInsertRowId: 0 }),
    getAllAsync: async () => [],
    getFirstAsync: async () => null,
    withTransactionSync: (task: () => void) => task(),
    closeSync: noop,
    prepareSync: () => ({
      executeSync: () => ({ getAllSync: () => [] }),
      finalizeSync: noop,
    }),
  };
  return { openDatabaseSync: () => database };
});

jest.mock("drizzle-orm/expo-sqlite/migrator", () => ({
  migrate: async () => undefined,
}));

// Host screens import the announcement feature barrel, which reaches AsyncStorage.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Native modules that have no implementation under Jest. A suite can still
// override any of these with its own jest.mock.
jest.mock("react-native-worklets", () =>
  require("react-native-worklets/src/mock"),
);
jest.mock("react-native-keyboard-controller", () =>
  require("react-native-keyboard-controller/jest"),
);
jest.mock("react-native-reanimated", () => require("./jest/reanimatedMock"));
// The real handler registration needs a native event subscription.
jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  AndroidImportance: { HIGH: 6 },
}));
require("react-native-gesture-handler/jestSetup");
