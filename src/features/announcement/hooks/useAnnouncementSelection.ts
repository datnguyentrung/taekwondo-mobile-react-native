import { useCallback, useState, useMemo } from "react";

import { useQueryCacheScope } from "@/features/authentication/hooks/useQueryCacheScope";

import {
  pruneSelection,
  toggleSelection,
  type ToggleSelectionResult,
} from "../domain/announcementSelection";

/**
 * Multi-select state for host screens. Selection belongs to one tenant/user/
 * person scope: when the scope changes (tenant or context switch, logout) the
 * previous selection is dropped without a render of stale ids.
 */
export function useAnnouncementSelection() {
  const { scopeKey } = useQueryCacheScope();
  const [state, setState] = useState<{ scope: string | null; ids: string[] }>({
    scope: scopeKey,
    ids: [],
  });
  const [active, setActive] = useState<{ scope: string | null; on: boolean }>({
    scope: scopeKey,
    on: false,
  });
  const ids = useMemo(
    () => (state.scope === scopeKey ? state.ids : []),
    [state.scope, state.ids, scopeKey],
  );
  const selecting = active.scope === scopeKey && active.on;

  const toggle = useCallback(
    (id: string, max: number): ToggleSelectionResult => {
      const result = toggleSelection(ids, id, max);
      setState({ scope: scopeKey, ids: result.ids });
      return result;
    },
    [ids, scopeKey],
  );
  const clear = useCallback(
    () => setState({ scope: scopeKey, ids: [] }),
    [scopeKey],
  );
  const prune = useCallback(
    (selectable: ReadonlySet<string>) => {
      const next = pruneSelection(ids, selectable);
      if (next.length !== ids.length) setState({ scope: scopeKey, ids: next });
    },
    [ids, scopeKey],
  );
  const setSelecting = useCallback(
    (on: boolean) => {
      setActive({ scope: scopeKey, on });
      if (!on) setState({ scope: scopeKey, ids: [] });
    },
    [scopeKey],
  );

  return { ids, selecting, setSelecting, toggle, clear, prune };
}
