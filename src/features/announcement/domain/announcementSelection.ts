export type ToggleSelectionResult = {
  ids: string[];
  rejected?: "LIMIT_EXCEEDED";
};

/** Toggles `id`; refuses (keeps the list) when adding would exceed `max`. */
export function toggleSelection(
  current: readonly string[],
  id: string,
  max: number,
): ToggleSelectionResult {
  if (current.includes(id)) {
    return { ids: current.filter((item) => item !== id) };
  }
  if (current.length >= max) {
    return { ids: [...current], rejected: "LIMIT_EXCEEDED" };
  }
  return { ids: [...current, id] };
}

/** Keeps selection ids that are still selectable (visible and allowed). */
export function pruneSelection(
  current: readonly string[],
  selectable: ReadonlySet<string>,
): string[] {
  return current.filter((id) => selectable.has(id));
}

/** First `max` unique ids; used to bound a batched validate call. */
export function capIds(ids: readonly string[], max: number): string[] {
  return Array.from(new Set(ids)).slice(0, Math.max(0, max));
}
