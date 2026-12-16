import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useCompany } from "../company/CompanyContext";
import { getApiErrorMessage } from "../lib/api";
import {
  fetchAssignablePermissions,
  fetchCompanyRoles,
  fetchPermissionCatalog,
  replaceRolePermissions,
  type CompanyCustomRole,
} from "../rbac/companyRbacApi";
import {
  legacyForbiddenCodesOnRole,
  sanitizeRolePermissionCodes,
  selectablePermissionsForCustomRole,
  systemManagedPermissions,
} from "../rbac/permissionCatalog";
import { Button } from "../components/ui/Button";

export function CompanyCustomRolesPage() {
  const { companyId, companyName, isReady } = useCompany();
  const queryClient = useQueryClient();
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [draftCodes, setDraftCodes] = useState<string[]>([]);

  const catalogQuery = useQuery({
    queryKey: ["rbac", companyId, "permissions-catalog"],
    queryFn: () => fetchPermissionCatalog(companyId),
    enabled: isReady && Boolean(companyId),
  });

  const assignableQuery = useQuery({
    queryKey: ["rbac", companyId, "permissions-assignable"],
    queryFn: () => fetchAssignablePermissions(companyId),
    enabled: isReady && Boolean(companyId),
  });

  const rolesQuery = useQuery({
    queryKey: ["rbac", companyId, "roles"],
    queryFn: () => fetchCompanyRoles(companyId),
    enabled: isReady && Boolean(companyId),
  });

  const catalog = catalogQuery.data ?? [];
  const selectable = useMemo(
    () => selectablePermissionsForCustomRole(catalog),
    [catalog],
  );
  const systemManaged = useMemo(() => systemManagedPermissions(catalog), [catalog]);

  const selectedRole: CompanyCustomRole | null =
    rolesQuery.data?.find((role) => role.id === selectedRoleId) ?? null;

  const legacyOnSelected = useMemo(() => {
    if (!selectedRole || catalog.length === 0) {
      return [];
    }
    return legacyForbiddenCodesOnRole(
      selectedRole.permissions.map((item) => item.code),
      catalog,
    );
  }, [selectedRole, catalog]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!selectedRoleId) {
        throw new Error("نقش انتخاب نشده است");
      }
      const safeCodes = sanitizeRolePermissionCodes(draftCodes, catalog);
      return replaceRolePermissions(companyId, selectedRoleId, safeCodes);
    },
    onSuccess: async () => {
      toast.success("مجوزهای نقش ذخیره شد");
      await queryClient.invalidateQueries({ queryKey: ["rbac", companyId] });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "ذخیره مجوزها ناموفق بود"));
    },
  });

  const selectRole = (role: CompanyCustomRole) => {
    setSelectedRoleId(role.id);
    const current = role.permissions.map((item) => item.code);
    setDraftCodes(sanitizeRolePermissionCodes(current, catalog));
  };

  const togglePermission = (code: string) => {
    setDraftCodes((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code],
    );
  };

  if (!isReady) {
    return (
      <p className="p-6 text-sm text-text-secondary" role="status">
        در حال بارگذاری شرکت…
      </p>
    );
  }

  return (
    <div className="space-y-6 p-6" dir="rtl">
      <header className="space-y-1" id="main-custom-roles">
        <div className="flex items-center gap-2 text-primary">
          <ShieldCheck className="size-5" aria-hidden />
          <h1 className="text-lg font-semibold">نقش‌های سفارشی و مجوزها</h1>
        </div>
        <p className="text-sm text-text-secondary">
          شرکت: {companyName}. مدیریت ارزیابی ۳۶۰° فقط از طریق نقش مدیر شرکت انجام
          می‌شود و در نقش سفارشی قابل انتساب نیست.
        </p>
      </header>

      {systemManaged.length > 0 ? (
        <section
          className="rounded-2xl border border-border/60 bg-surface-muted/40 p-4"
          aria-labelledby="system-managed-heading"
        >
          <h2 id="system-managed-heading" className="text-sm font-semibold">
            مجوزهای مدیریتی سیستمی (غیرقابل انتخاب)
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-text-secondary">
            {systemManaged
              .filter((item) => item.module === "evaluation")
              .map((item) => (
                <li key={item.code}>{item.description}</li>
              ))}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold">نقش‌های شرکت</h2>
          {rolesQuery.isLoading ? (
            <p className="mt-4 text-sm text-text-secondary">در حال بارگذاری…</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {(rolesQuery.data ?? []).map((role) => (
                <li key={role.id}>
                  <button
                    type="button"
                    className={`w-full rounded-xl border px-3 py-2 text-right text-sm transition ${
                      selectedRoleId === role.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/40"
                    }`}
                    onClick={() => selectRole(role)}
                  >
                    <span className="font-medium">{role.name}</span>
                    <span className="mt-1 block text-xs text-text-secondary">
                      {role.code}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold">مجوزهای قابل انتساب</h2>
          {!selectedRole ? (
            <p className="mt-4 text-sm text-text-secondary">
              یک نقش سفارشی را انتخاب کنید.
            </p>
          ) : (
            <>
              {legacyOnSelected.length > 0 ? (
                <p className="mt-3 rounded-xl border border-warning/30 bg-warning/5 p-3 text-xs text-warning">
                  این نقش قبلاً مجوزهای ارزیابی غیرمجاز داشت (
                  {legacyOnSelected.join("، ")}). پس از ذخیره، فقط مجوزهای مجاز
                  باقی می‌مانند.
                </p>
              ) : null}
              <ul className="mt-4 max-h-96 space-y-2 overflow-y-auto">
                {(assignableQuery.data ?? selectable).map((item) => (
                  <li key={item.code}>
                    <label className="flex cursor-pointer items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={draftCodes.includes(item.code)}
                        onChange={() => togglePermission(item.code)}
                      />
                      <span>
                        <span className="font-medium">{item.description}</span>
                        <span className="mt-0.5 block text-xs text-text-secondary">
                          {item.code}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
              <Button
                type="button"
                className="mt-4"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate()}
              >
                ذخیره مجوزهای نقش
              </Button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}