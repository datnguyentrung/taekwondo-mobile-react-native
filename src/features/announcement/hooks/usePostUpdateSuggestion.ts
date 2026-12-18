import { useCallback, useState } from "react";

import type { PostUpdateSuggestion } from "../domain/postUpdateSuggestion";

/**
 * Holds the single pending suggestion of a host screen. Call `suggest` only
 * from a SUCCESS path (never from `catch`/`onError`); `suggest(null)` is a
 * no-op for "nothing changed".
 */
export function usePostUpdateSuggestion() {
  const [suggestion, setSuggestion] = useState<PostUpdateSuggestion | null>(
    null,
  );
  const suggest = useCallback((next: PostUpdateSuggestion | null) => {
    if (next) setSuggestion(next);
  }, []);
  const dismiss = useCallback(() => setSuggestion(null), []);
  return { suggestion, suggest, dismiss };
}
