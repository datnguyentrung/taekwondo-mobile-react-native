export const env = {
  javaApiUrl: process.env.EXPO_PUBLIC_API_URL_JAVA ?? 'http://localhost:8080/api/v1',
  fogApiUrl: process.env.EXPO_PUBLIC_API_URL_PYTHON ?? 'http://localhost:8000',
  agentApiUrl: process.env.EXPO_PUBLIC_API_URL_PYTHON ?? 'http://localhost:8000',
  apiTimeoutMs: 30_000,
} as const;
