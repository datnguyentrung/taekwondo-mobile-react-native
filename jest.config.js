module.exports = {
  preset: 'jest-expo',
  modulePathIgnorePatterns: ['<rootDir>/codex-agent-tools/', '<rootDir>/codex-uv-cache/'],
  testMatch: ['**/?(*.)+(test).[jt]s?(x)'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '\\.css$': '<rootDir>/jest/styleMock.js',
    '^@/assets/(.*)$': '<rootDir>/assets/$1',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
