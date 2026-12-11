import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import type { PageResponse } from "@/infrastructure/http/pagination.types";
import { useInfinitePageQuery } from "@/infrastructure/query/useInfinitePageQuery";
import { useAuthStore } from "@/features/authentication/store/auth.store";
import { useMarketingStore } from "../store/marketing.store";
import { socialAccountsApi, type SocialAccount, type SocialAccountInput, type ContentCreateInput, type MarketingTeamOption } from "../api/socialAccounts.api";
const accountId=(item: SocialAccount)=>item.marketingSocialAccountId;
const teamId=(item: MarketingTeamOption)=>item.marketingTeamId;
export function useSocialAccounts(team?: string, enabled=true, activeOnly=false) {
 const tenant=useAuthStore(s=>s.activeTenant?.tenantId);
 const actor=useAuthStore(s=>s.user?.userId);
 const queryKey=useMemo(()=>["marketing-social-accounts",tenant,actor,team,activeOnly], [tenant,actor,team,activeOnly]);
 const fetchPage=useCallback(({page,size,signal}: {page:number;size:number;signal:AbortSignal})=>socialAccountsApi.list({page,size,teamId:team,active:activeOnly?true:undefined},signal),[team,activeOnly]);
 return useInfinitePageQuery({queryKey,fetchPage,getItemId:accountId,enabled:enabled&&!!tenant,staleTime:60_000});
}
export function useSocialAccountDetail(id: string, enabled=true) {
 const cache=useQueryClient();
 const tenant=useAuthStore(s=>s.activeTenant?.tenantId);
 const actor=useAuthStore(s=>s.user?.userId);
 return useQuery({
  queryKey:["marketing-social-account",tenant,actor,id],
  queryFn:({signal})=>socialAccountsApi.get(id,signal),
  enabled:enabled&&!!tenant&&!!id,
  staleTime:60_000,
  initialData:()=>{
   if(!tenant||!id) return undefined;
   const queries=cache.getQueryCache().findAll({queryKey:["marketing-social-accounts",tenant,actor]});
   for(const query of queries){
    const data=query.state.data as InfiniteData<PageResponse<SocialAccount>,number>|undefined;
    const found=data?.pages.flatMap(page=>page.content).find(item=>accountId(item)===id);
    if(found) return found;
   }
   return undefined;
  },
 });
}
export function useSocialAccountViewsTrend(id: string, enabled=true) {
 const tenant=useAuthStore(s=>s.activeTenant?.tenantId);
 const actor=useAuthStore(s=>s.user?.userId);
 return useQuery({
  queryKey:["marketing-social-account-trend",tenant,actor,id],
  queryFn:({signal})=>socialAccountsApi.viewsTrend(id,undefined,signal),
  enabled:enabled&&!!tenant&&!!id,
  staleTime:60_000,
 });
}
export function useMarketingTeamOptions(enabled=true) {
 const tenant=useAuthStore(s=>s.activeTenant?.tenantId);
 const actor=useAuthStore(s=>s.user?.userId);
 const queryKey=useMemo(()=>["marketing-social-teams",tenant,actor],[tenant,actor]);
 const fetchPage=useCallback(({page,size,signal}: {page:number;size:number;signal:AbortSignal})=>socialAccountsApi.teams({page,size},signal),[]);
 return useInfinitePageQuery({queryKey,fetchPage,getItemId:teamId,enabled:enabled&&!!tenant,staleTime:Infinity});
}
export function useSocialAccountActions() {
 const cache=useQueryClient();
 // Credential writes use local pending state; token values never enter the React Query mutation cache.
 const [busy,setBusy]=useState(false);
 async function writeAccount(operation:()=>Promise<SocialAccount>,creating=false) {
  const state=useAuthStore.getState();
  const queryKey=["marketing-social-accounts",state.activeTenant?.tenantId,state.user?.userId];
  setBusy(true);
  try {
   const account=await operation();
   // Stop older list responses from overwriting the mutation response.
   await cache.cancelQueries({queryKey});
   const queries=cache.getQueryCache().findAll({queryKey});
   const previous=queries.flatMap(query=>
    (query.state.data as InfiniteData<PageResponse<SocialAccount>,number> | undefined)?.pages.flatMap(page=>page.content)??[]
   ).find(item=>accountId(item)===accountId(account));
   for(const query of queries) {
    const team=query.queryKey[3] as string | undefined;
    const activeOnly=query.queryKey[4] as boolean;
    const matches=(item:SocialAccount)=>(!team||item.marketingTeamIds.includes(team))&&(!activeOnly||item.active);
    cache.setQueryData<InfiniteData<PageResponse<SocialAccount>,number>>(query.queryKey,old=>{
     if(!old?.pages.length) return old;
     const exists=old.pages.some(page=>page.content.some(item=>accountId(item)===accountId(account)));
     const included=matches(account);
     const wasIncluded=exists||(!creating&&!!previous&&matches(previous));
     // Without a previous record, an update cannot establish a membership change.
     const insert=included&&!exists&&(creating||!!previous);
     const delta=Number(included&&(wasIncluded||insert))-Number(wasIncluded);
     return {...old,pages:old.pages.map((page,index)=>{
      const totalElements=Math.max(0,page.totalElements+delta);
      const totalPages=Math.ceil(totalElements/page.pageSize);
      const content=page.content.flatMap(item=>accountId(item)===accountId(account)?(included?[account]:[]):[item]);
      if(insert&&index===0) content.unshift(account);
      return {...page,content,totalElements,totalPages,last:page.pageNumber>=totalPages-1,empty:content.length===0};
     })};
    });
   }
   cache.setQueryData(
    ["marketing-social-account",state.activeTenant?.tenantId,state.user?.userId,accountId(account)],
    account,
   );
   return account;
  } finally {setBusy(false);}
 }
 async function run<T>(operation:()=>Promise<T>):Promise<T>{
  // Verification returns only a check result; it does not modify account data.
  setBusy(true);try{return await operation();}finally{setBusy(false);}
 }
 return {
  busy,
  save:(id:string|null,input:SocialAccountInput)=>writeAccount(()=>socialAccountsApi.save(id,input),!id),
  token:(id:string,token:string|null)=>writeAccount(()=>socialAccountsApi.token(id,token)),
  status:(id:string,active:boolean)=>writeAccount(()=>socialAccountsApi.status(id,active)),
  verify:(id:string)=>run(()=>socialAccountsApi.verify(id)),
 };
}
export function useResolveMarketingPost(){return useMutation({mutationFn:(input:{id:string;url:string;postId?:string})=>socialAccountsApi.resolve(input.id,input.url,input.postId)});}
export function useCreateMarketingContent(){return useMutation({
 mutationFn:(input:ContentCreateInput)=>socialAccountsApi.createContent(input),
 onSuccess:response=>useMarketingStore.getState().cacheContent(response),
});}

export { useSyncMarketingContent } from './contentDetailQueries';
