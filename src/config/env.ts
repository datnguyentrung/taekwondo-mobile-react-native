export const env = {
  javaApiUrl: process.env.EXPO_PUBLIC_API_URL_JAVA ?? 'http://localhost:8080/api/v1',
  agentApiUrl: process.env.EXPO_PUBLIC_API_URL_PYTHON ?? 'http://localhost:8000',
  privacyPolicyUrl:
    process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL ?? 'https://taeklink.vercel.app/privacy',
  supportPhone: process.env.EXPO_PUBLIC_SUPPORT_PHONE ?? '0369222068',
  supportEmail: process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? 'datnguyentrung.ptit@gmail.com',
  /**
   * AI assistant (TBot). Off unless explicitly enabled at build time. Before turning it on, resolve
   * the deferred findings H2 and H3 in docs/app-store-compliance-audit.md.
   */
  aiAssistantEnabled: process.env.EXPO_PUBLIC_AI_ASSISTANT_ENABLED === 'true',
  apiTimeoutMs: 30_000,
} as const;
