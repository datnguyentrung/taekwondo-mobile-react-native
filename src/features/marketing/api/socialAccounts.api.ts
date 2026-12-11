import { javaApi } from "@/infrastructure/http/httpClient";
import type { MarketingContentType } from "@/contract/java-enums";
import type { PageResponse } from "@/infrastructure/http/pagination.types";
export type SocialPlatform = "FACEBOOK" | "TIKTOK" | "INSTAGRAM" | "YOUTUBE";
export interface SocialAccount {
 marketingSocialAccountId: string; platform: SocialPlatform; externalAccountId: string;
 displayName: string; marketingTeamIds: string[]; hasToken: boolean; active: boolean;
 updatedAt?: string | null; version: number;
}
export interface SocialAccountInput {
 platform: SocialPlatform; externalAccountId: string; displayName: string; marketingTeamIds: string[]; accessToken?: string;
}
export interface InspectTokenInput {
 platform: SocialPlatform; accessToken: string; externalAccountId?: string;
}
export interface InspectTokenResult {
 valid: boolean;
 status: string;
 detail: string | null;
 externalAccountId: string | null;
 displayName: string | null;
 avatarUrl: string | null;
 permissions: string[];
}
export interface MarketingTeamOption { marketingTeamId: string; name: string; }
export interface ChannelTrendPoint { date: string; views: number; }
export interface ResolvedPost { externalPostId: string; canonicalUrl: string; title: string | null; publishedAt: string; thumbnailUrl: string | null; }
export interface ContentCreateInput {
 canonicalUrl: string; externalPostId?: string; contentType: MarketingContentType; title?: string; publishedAt?: string;
 marketingTeamId: string | null; marketingSocialAccountId: string; primaryUserId: string; primaryPersonId: string;
 contributors: { userId: string; personId: string }[]; note?: string;
}
export const socialAccountsApi = {
 async list(params: { page: number; size: number; teamId?: string; active?: boolean; keyword?: string; platform?: SocialPlatform }, signal?: AbortSignal) {
  return (await javaApi.get<PageResponse<SocialAccount>>("/marketing/social-accounts", { params, signal })).data;
 },
 async get(id: string, signal?: AbortSignal) {
  return (await javaApi.get<SocialAccount>(`/marketing/social-accounts/${id}`, { signal })).data;
 },
 async teams(params: {page: number; size: number}, signal?: AbortSignal) {
  return (await javaApi.get<PageResponse<MarketingTeamOption>>("/marketing/teams", {params, signal})).data;
 },
 async save(id: string | null, input: SocialAccountInput) {
  return id ? (await javaApi.put<SocialAccount>(`/marketing/social-accounts/${id}`, input)).data
   : (await javaApi.post<SocialAccount>("/marketing/social-accounts",input)).data;
 },
 async token(id: string, accessToken: string | null) {
  if(accessToken === null) return (await javaApi.delete<SocialAccount>(`/marketing/social-accounts/${id}/token`)).data;
  return (await javaApi.put<SocialAccount>(`/marketing/social-accounts/${id}/token`,{accessToken})).data;
 },
 async status(id: string, active: boolean) { return (await javaApi.patch<SocialAccount>(`/marketing/social-accounts/${id}/status`,{active})).data; },
 async verify(id: string) {return (await javaApi.post<{status: string; detail: string | null}>(`/marketing/social-accounts/${id}/verify`)).data;},
 async verifyToken(input: InspectTokenInput) {
  return (await javaApi.post<InspectTokenResult>("/marketing/social-accounts/verify-token", input)).data;
 },
 async resolve(id: string, canonicalUrl: string, externalPostId?: string) {
  return (await javaApi.post<ResolvedPost>(`/marketing/social-accounts/${id}/posts/resolve`,{canonicalUrl,externalPostId})).data;
 },
 async createContent(input: ContentCreateInput) {return (await javaApi.post("/marketing/contents",input)).data;},
 async viewsTrend(id: string, params?: { fromDate?: string; toDate?: string }, signal?: AbortSignal) {
  return (await javaApi.get<ChannelTrendPoint[]>(`/marketing/social-accounts/${id}/metrics/trend`, { params, signal })).data;
 },
};
