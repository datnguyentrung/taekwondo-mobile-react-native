import type {
  PermissionCatalogItem,
  PermissionSimpleResponse,
} from "../api/permission.dto";
import {
  filterAndGroupCatalog,
  type PermissionCategoryGroup,
} from "./permissionSelection";

export {
  applyCascadeRemove,
  filterAndGroupCatalog,
  isSelectionDirty,
  planPermissionToggle,
  type PermissionCategoryGroup,
  type PermissionModelGroup,
  type PermissionTogglePlan,
} from "./permissionSelection";

export function groupPermissions<
  T extends Pick<PermissionSimpleResponse, "model">,
>(permissions: readonly T[]) {
  return permissions.reduce<Record<string, T[]>>((groups, permission) => {
    (groups[permission.model] ??= []).push(permission);
    return groups;
  }, {});
}

export function groupAssignedPermissionsByCatalog(
  assignedCodes: readonly string[],
  catalog: readonly PermissionCatalogItem[],
): PermissionCategoryGroup[] {
  const assignedSet = new Set(assignedCodes);
  const assignedItems = catalog.filter((item) => assignedSet.has(item.code));
  return filterAndGroupCatalog(assignedItems, assignedSet, "");
}
