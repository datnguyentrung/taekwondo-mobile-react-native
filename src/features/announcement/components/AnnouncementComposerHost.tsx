import { useEffect, useRef } from "react";

import { useQueryCacheScope } from "@/features/authentication/hooks/useQueryCacheScope";

import { useAnnouncementComposerStore } from "../store/announcementComposer.store";
import { AnnouncementComposerSheet } from "./AnnouncementComposerSheet";

/**
 * Mount once in the authenticated app layout. Renders the contextual composer
 * sheet whenever a CONTEXTUAL session is active (started through
 * `openAnnouncementComposer`). Costs one store selector while idle.
 *
 * It also ends any composer session (sheet or full screen) when the
 * tenant/user/person/permission scope changes or the user logs out, so a
 * draft, preview or locked target of one tenant can never be sent in another.
 */
export function AnnouncementComposerHost() {
  const { scopeKey } = useQueryCacheScope();
  const previousScope = useRef(scopeKey);
  useEffect(() => {
    if (previousScope.current !== scopeKey) {
      previousScope.current = scopeKey;
      useAnnouncementComposerStore.getState().end();
    }
  }, [scopeKey]);

  const contextual = useAnnouncementComposerStore(
    (state) =>
      state.session !== null &&
      state.session.context.mode === "CONTEXTUAL" &&
      state.session.sheetVisible,
  );
  return contextual ? <AnnouncementComposerSheet /> : null;
}
