import { create } from "zustand";
import type { ResolvedPost, SocialPlatform } from "../api/socialAccounts.api";

export interface DeclareContentDraft {
  teamId: string;
  teamName: string;
  accountId: string;
  accountName: string;
  accountPlatform: SocialPlatform | null;
  url: string;
  postId: string;
  resolved: ResolvedPost | null;
}

interface DeclareContentDraftStoreState {
  draft: DeclareContentDraft;
  setDraft: (partial: Partial<DeclareContentDraft>) => void;
  resetDraft: () => void;
}

const INITIAL_DRAFT: DeclareContentDraft = {
  teamId: "",
  teamName: "",
  accountId: "",
  accountName: "",
  accountPlatform: null,
  url: "",
  postId: "",
  resolved: null,
};

export const useDeclareContentDraftStore = create<DeclareContentDraftStoreState>(
  (set) => ({
    draft: INITIAL_DRAFT,
    setDraft: (partial) =>
      set((state) => ({
        draft: { ...state.draft, ...partial },
      })),
    resetDraft: () => set({ draft: INITIAL_DRAFT }),
  }),
);
