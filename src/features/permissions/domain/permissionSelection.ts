import { normalizeVietnameseSearch } from "@/shared/utils/string";

import type { PermissionCatalogItem } from "../api/permission.dto";

export type PermissionTogglePlan = {
  next: string[];
  autoAdded: PermissionCatalogItem[];
  dependentToRemove: PermissionCatalogItem[];
  blockedReason?: string;
};

export type PermissionModelGroup = {
  model: string;
  modelLabel: string;
  modelDescription: string | null;
  modelOrder: number;
  items: PermissionCatalogItem[];
  selectedCount: number;
  totalCount: number;
};

export type PermissionCategoryGroup = {
  category: string;
  categoryLabel: string;
  categoryOrder: number;
  models: PermissionModelGroup[];
};

function compareCatalogItems(
  a: PermissionCatalogItem,
  b: PermissionCatalogItem,
): number {
  return (
    a.categoryOrder - b.categoryOrder ||
    a.modelOrder - b.modelOrder ||
    a.displayOrder - b.displayOrder ||
    a.code.localeCompare(b.code)
  );
}

function buildCatalogMap(
  catalog: readonly PermissionCatalogItem[],
): Map<string, PermissionCatalogItem> {
  const map = new Map<string, PermissionCatalogItem>();
  for (const item of catalog) {
    map.set(item.code, item);
  }
  return map;
}

function buildReverseDependencyMap(
  catalog: readonly PermissionCatalogItem[],
): Map<string, PermissionCatalogItem[]> {
  const dependents = new Map<string, PermissionCatalogItem[]>();
  for (const item of catalog) {
    for (const reqCode of item.requires ?? []) {
      const list = dependents.get(reqCode);
      if (list) {
        list.push(item);
      } else {
        dependents.set(reqCode, [item]);
      }
    }
  }
  return dependents;
}

function collectTransitiveDependents(
  targetCode: string,
  selectedSet: ReadonlySet<string>,
  dependentsMap: ReadonlyMap<string, PermissionCatalogItem[]>,
): PermissionCatalogItem[] {
  const visited = new Set<string>([targetCode]);
  const queue: string[] = [targetCode];
  const result: PermissionCatalogItem[] = [];

  while (queue.length > 0) {
    const code = queue.shift()!;
    const children = dependentsMap.get(code) ?? [];
    for (const child of children) {
      if (visited.has(child.code)) continue;
      visited.add(child.code);
      if (selectedSet.has(child.code)) {
        result.push(child);
        queue.push(child.code);
      }
    }
  }

  return result.sort(compareCatalogItems);
}

export function planPermissionToggle(
  currentCodes: readonly string[],
  targetCode: string,
  catalog: readonly PermissionCatalogItem[],
): PermissionTogglePlan {
  const byCode = buildCatalogMap(catalog);
  const target = byCode.get(targetCode);
  const currentSet = new Set(currentCodes);

  if (!target) {
    return {
      next: [...currentCodes],
      autoAdded: [],
      dependentToRemove: [],
      blockedReason: "Quyền này không tồn tại trong danh mục.",
    };
  }

  if (!target.assignable) {
    return {
      next: [...currentCodes],
      autoAdded: [],
      dependentToRemove: [],
      blockedReason: `Quyền “${target.label}” không thể thay đổi trực tiếp.`,
    };
  }

  if (!currentSet.has(targetCode)) {
    const visited = new Set<string>([targetCode]);
    const queue: string[] = [...(target.requires ?? [])];
    const autoAdded: PermissionCatalogItem[] = [];

    while (queue.length > 0) {
      const reqCode = queue.shift()!;
      if (visited.has(reqCode)) continue;
      visited.add(reqCode);

      const reqItem = byCode.get(reqCode);
      if (!reqItem) {
        return {
          next: [...currentCodes],
          autoAdded: [],
          dependentToRemove: [],
          blockedReason: `Thiếu quyền phụ thuộc “${reqCode}” trong danh mục.`,
        };
      }

      if (!currentSet.has(reqCode)) {
        if (!reqItem.assignable) {
          return {
            next: [...currentCodes],
            autoAdded: [],
            dependentToRemove: [],
            blockedReason: `Không thể bật “${target.label}” vì quyền phụ thuộc “${reqItem.label}” không thể gán.`,
          };
        }
        autoAdded.push(reqItem);
      }

      for (const nestedReq of reqItem.requires ?? []) {
        if (!visited.has(nestedReq)) {
          queue.push(nestedReq);
        }
      }
    }

    autoAdded.sort(compareCatalogItems);
    const next = [...currentCodes];
    for (const item of autoAdded) {
      if (!currentSet.has(item.code)) {
        next.push(item.code);
        currentSet.add(item.code);
      }
    }
    if (!currentSet.has(targetCode)) {
      next.push(targetCode);
    }

    return {
      next,
      autoAdded,
      dependentToRemove: [],
    };
  }

  const dependentsMap = buildReverseDependencyMap(catalog);
  const dependentToRemove = collectTransitiveDependents(
    targetCode,
    currentSet,
    dependentsMap,
  );

  if (dependentToRemove.length > 0) {
    return {
      next: [...currentCodes],
      autoAdded: [],
      dependentToRemove,
    };
  }

  return {
    next: currentCodes.filter((code) => code !== targetCode),
    autoAdded: [],
    dependentToRemove: [],
  };
}

export function applyCascadeRemove(
  currentCodes: readonly string[],
  targetCode: string,
  catalog: readonly PermissionCatalogItem[],
): string[] {
  const currentSet = new Set(currentCodes);
  const dependentsMap = buildReverseDependencyMap(catalog);
  const dependents = collectTransitiveDependents(
    targetCode,
    currentSet,
    dependentsMap,
  );
  const removeSet = new Set<string>([
    targetCode,
    ...dependents.map((item) => item.code),
  ]);
  return currentCodes.filter((code) => !removeSet.has(code));
}

export function isSelectionDirty(
  initialCodes: readonly string[],
  currentCodes: readonly string[],
): boolean {
  const initialSet = new Set(initialCodes);
  const currentSet = new Set(currentCodes);
  if (initialSet.size !== currentSet.size) return true;
  for (const code of initialSet) {
    if (!currentSet.has(code)) return true;
  }
  return false;
}

export function filterAndGroupCatalog(
  catalog: readonly PermissionCatalogItem[],
  selectedCodes: ReadonlySet<string> | readonly string[],
  searchQuery: string,
): PermissionCategoryGroup[] {
  const selectedSet =
    selectedCodes instanceof Set ? selectedCodes : new Set(selectedCodes);
  const needle = normalizeVietnameseSearch(searchQuery);

  const filtered = needle
    ? catalog.filter((item) => {
        const haystack = [
          item.label,
          item.modelLabel,
          item.categoryLabel,
          item.code,
        ]
          .map(normalizeVietnameseSearch)
          .join(" ");
        return haystack.includes(needle);
      })
    : catalog;

  const sorted = [...filtered].sort(compareCatalogItems);

  const categoryMap = new Map<
    string,
    {
      category: string;
      categoryLabel: string;
      categoryOrder: number;
      models: Map<string, PermissionModelGroup>;
    }
  >();

  for (const item of sorted) {
    let categoryEntry = categoryMap.get(item.category);
    if (!categoryEntry) {
      categoryEntry = {
        category: item.category,
        categoryLabel: item.categoryLabel,
        categoryOrder: item.categoryOrder,
        models: new Map(),
      };
      categoryMap.set(item.category, categoryEntry);
    }

    let modelEntry = categoryEntry.models.get(item.model);
    if (!modelEntry) {
      modelEntry = {
        model: item.model,
        modelLabel: item.modelLabel,
        modelDescription: item.modelDescription ?? null,
        modelOrder: item.modelOrder,
        items: [],
        selectedCount: 0,
        totalCount: 0,
      };
      categoryEntry.models.set(item.model, modelEntry);
    }

    modelEntry.items.push(item);
    modelEntry.totalCount += 1;
    if (selectedSet.has(item.code)) {
      modelEntry.selectedCount += 1;
    }
  }

  return Array.from(categoryMap.values())
    .sort(
      (a, b) =>
        a.categoryOrder - b.categoryOrder ||
        a.categoryLabel.localeCompare(b.categoryLabel),
    )
    .map((cat) => ({
      category: cat.category,
      categoryLabel: cat.categoryLabel,
      categoryOrder: cat.categoryOrder,
      models: Array.from(cat.models.values()).sort(
        (a, b) =>
          a.modelOrder - b.modelOrder ||
          a.modelLabel.localeCompare(b.modelLabel),
      ),
    }));
}
