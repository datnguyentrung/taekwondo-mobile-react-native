import { create } from "zustand";
import type { SocialPlatform } from "../api/socialAccounts.api";

export interface SocialAccountDraft {
  platform: SocialPlatform;
  displayName: string;
  externalAccountId: string;
  marketingTeamIds: string[];
}

interface SocialAccountDraftStoreState {
  draft: SocialAccountDraft;
  setDraft: (partial: Partial<SocialAccountDraft>) => void;
  resetDraft: () => void;
}

const INITIAL_DRAFT: SocialAccountDraft = {
  platform: "FACEBOOK",
  displayName: "",
  externalAccountId: "",
  marketingTeamIds: [],
};

// In-memory only: never persist channel setup drafts or credentials.
export const useSocialAccountDraftStore = create<SocialAccountDraftStoreState>((set) => ({
  draft: INITIAL_DRAFT,
  setDraft: (partial) =>
    set((state) => ({
      draft: { ...state.draft, ...partial },
    })),
  resetDraft: () => set({ draft: INITIAL_DRAFT }),
}));
