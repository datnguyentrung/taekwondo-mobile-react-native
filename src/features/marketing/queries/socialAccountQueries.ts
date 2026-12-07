import { useCallback, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useInfinitePageQuery } from "@/infrastructure/query/useInfinitePageQuery";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { socialAccountsApi, type SocialAccount, type SocialAccountInput, type ContentCreateInput, type MarketingTeamOption } from "../api/socialAccounts.api";
const accountId=(item: SocialAccount)=>item.marketingSocialAccountId;
const teamId=(item: MarketingTeamOption)=>item.marketingTeamId;
export function useSocialAccounts(team?: string, enabled=true, activeOnly=false) {
 const tenant=useAuthStore(s=>s.activeTenant?.tenantId);
 const actor=useAuthStore(s=>s.user?.userId);
 const queryKey=useMemo(()=>["marketing-social-accounts",tenant,actor,team,activeOnly], [tenant,actor,team,activeOnly]);
 const fetchPage=useCallback(({page,size,signal}: {page:number;size:number;signal:AbortSignal})=>socialAccountsApi.list({page,size,teamId:team,active:activeOnly?true:undefined},signal),[team,activeOnly]);
 return useInfinitePageQuery({queryKey,fetchPage,getItemId:accountId,enabled:enabled&&!!tenant});
}
export function useMarketingTeamOptions(enabled=true) {
 const tenant=useAuthStore(s=>s.activeTenant?.tenantId);
 const actor=useAuthStore(s=>s.user?.userId);
 const queryKey=useMemo(()=>["marketing-social-teams",tenant,actor],[tenant,actor]);
 const fetchPage=useCallback(({page,size,signal}: {page:number;size:number;signal:AbortSignal})=>socialAccountsApi.teams({page,size},signal),[]);
 return useInfinitePageQuery({queryKey,fetchPage,getItemId:teamId,enabled:enabled&&!!tenant});
}
export function useSocialAccountActions() {
 const cache=useQueryClient();
 const refresh=async()=>{await cache.invalidateQueries({queryKey:["marketing-social-accounts"]});};
 // Credential writes use local pending state; token values never enter the React Query mutation cache.
 const [busy,setBusy]=useState(false);
 async function run<T>(operation:()=>Promise<T>):Promise<T>{
  setBusy(true);try{const result=await operation();await refresh();return result;}finally{setBusy(false);}
 }
 return {
  busy,
  save:(id:string|null,input:SocialAccountInput)=>run(()=>socialAccountsApi.save(id,input)),
  token:(id:string,token:string|null)=>run(()=>socialAccountsApi.token(id,token)),
  status:(id:string,active:boolean)=>run(()=>socialAccountsApi.status(id,active)),
  verify:(id:string)=>run(()=>socialAccountsApi.verify(id)),
 };
}
export function useResolveMarketingPost(){return useMutation({mutationFn:(input:{id:string;url:string;postId?:string})=>socialAccountsApi.resolve(input.id,input.url,input.postId)});}
export function useCreateMarketingContent(){return useMutation({mutationFn:(input:ContentCreateInput)=>socialAccountsApi.createContent(input)});}

export function useSyncMarketingContent(){return useMutation({mutationFn:async(id:string)=>{
 const {marketingApi}=await import("../api/marketing.api");
 return marketingApi.syncContent(id);
}});}
