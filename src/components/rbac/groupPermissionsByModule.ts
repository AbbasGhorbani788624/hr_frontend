import type { PermissionCatalogItem } from "../../rbac/permissionCatalog";

export type PermissionModuleGroup = {
  module: string;
  items: PermissionCatalogItem[];
};

export function groupPermissionsByModule(
  items: PermissionCatalogItem[],
): PermissionModuleGroup[] {
  const map = new Map<string, PermissionCatalogItem[]>();
  for (const item of items) {
    const bucket = map.get(item.module) ?? [];
    bucket.push(item);
    map.set(item.module, bucket);
  }

  return [...map.entries()]
    .map(([module, groupItems]) => ({
      module,
      items: groupItems.sort((a, b) =>
        a.description.localeCompare(b.description, "fa"),
      ),
    }))
    .sort((a, b) => a.module.localeCompare(b.module));
}