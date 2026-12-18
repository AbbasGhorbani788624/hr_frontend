import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { PermissionCatalogItem } from "../../rbac/permissionCatalog";
import { labelForPermissionModule } from "../../rbac/rbacModuleLabels";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { groupPermissionsByModule } from "./groupPermissionsByModule";

type CustomRolePermissionsEditorProps = {
  roleName: string;
  permissions: PermissionCatalogItem[];
  draftCodes: string[];
  legacyCodes: string[];
  isSaving: boolean;
  isDirty: boolean;
  onToggle: (code: string) => void;
  onSave: () => void;
  onReset: () => void;
};

export function CustomRolePermissionsEditor({
  roleName,
  permissions,
  draftCodes,
  legacyCodes,
  isSaving,
  isDirty,
  onToggle,
  onSave,
  onReset,
}: CustomRolePermissionsEditorProps) {
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!normalizedSearch) return permissions;
    return permissions.filter(
      (item) =>
        item.code.toLowerCase().includes(normalizedSearch) ||
        item.description.toLowerCase().includes(normalizedSearch) ||
        labelForPermissionModule(item.module)
          .toLowerCase()
          .includes(normalizedSearch),
    );
  }, [permissions, normalizedSearch]);

  const groups = useMemo(
    () => groupPermissionsByModule(filtered),
    [filtered],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-bold text-text-primary">
            مجوزهای «{roleName}»
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            {draftCodes.length} مجوز انتخاب‌شده از {permissions.length} مجوز
            قابل انتساب
          </p>
        </div>
        <label className="relative block w-full max-w-xs text-xs font-semibold text-text-secondary">
          جستجو
          <Search
            className="pointer-events-none absolute left-3 top-9 size-4 text-text-secondary"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            className="mt-1 h-10 w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm"
            placeholder="نام مجوز یا ماژول…"
          />
        </label>
      </div>

      {legacyCodes.length > 0 ? (
        <p
          className="rounded-xl border border-warning/30 bg-warning/5 p-3 text-xs leading-5 text-warning"
          role="status"
        >
          این نقش قبلاً مجوزهای غیرمجاز داشت ({legacyCodes.join("، ")}). پس از
          ذخیره، فقط مجوزهای مجاز باقی می‌مانند.
        </p>
      ) : null}

      {groups.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-text-secondary">
          مجوزی با این جستجو یافت نشد.
        </p>
      ) : (
        <div className="max-h-[28rem] space-y-4 overflow-y-auto pr-1">
          {groups.map((group) => (
            <section
              key={group.module}
              className="rounded-xl border border-border bg-background/50 p-3"
              aria-labelledby={`perm-module-${group.module}`}
            >
              <h3
                id={`perm-module-${group.module}`}
                className="text-xs font-bold text-primary"
              >
                {labelForPermissionModule(group.module)}
              </h3>
              <ul className="mt-3 space-y-2">
                {group.items.map((item) => (
                  <li key={item.code}>
                    <label className="flex cursor-pointer items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="mt-1 size-4 accent-primary"
                        checked={draftCodes.includes(item.code)}
                        onChange={() => onToggle(item.code)}
                      />
                      <span>
                        <span className="font-medium text-text-primary">
                          {item.description}
                        </span>
                        <span
                          className="mt-0.5 block text-xs text-text-secondary"
                          dir="ltr"
                        >
                          {item.code}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        <Button
          type="button"
          onClick={onSave}
          disabled={isSaving || !isDirty}
          className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {isSaving ? "در حال ذخیره…" : "ذخیره مجوزها"}
        </Button>
        <Button
          type="button"
          onClick={onReset}
          disabled={isSaving || !isDirty}
          className="h-10 rounded-xl border border-border px-4 text-sm text-text-secondary disabled:opacity-50"
        >
          بازنشانی
        </Button>
      </div>
    </div>
  );
}