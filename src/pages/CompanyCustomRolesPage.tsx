import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { CustomRoleAssignmentHint } from "../components/rbac/CustomRoleAssignmentHint";
import { CustomRoleCreateModal } from "../components/rbac/CustomRoleCreateModal";
import { CustomRolePermissionsEditor } from "../components/rbac/CustomRolePermissionsEditor";
import { CustomRolesPolicyBanner } from "../components/rbac/CustomRolesPolicyBanner";
import { Button } from "../components/ui/Button";
import { getApiErrorMessage } from "../lib/api";
import {
  createCompanyRole,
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

function codesEqual(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((code, index) => code === sortedB[index]);
}

export function CompanyCustomRolesPage() {
  const { companyId, isReady } = useCompany();
  const queryClient = useQueryClient();
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [draftCodes, setDraftCodes] = useState<string[]>([]);
  const [savedCodes, setSavedCodes] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);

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

  const customRoles = useMemo(
    () => (rolesQuery.data ?? []).filter((role) => !role.isSystem),
    [rolesQuery.data],
  );

  const selectedRole: CompanyCustomRole | null =
    customRoles.find((role) => role.id === selectedRoleId) ?? null;

  const assignableList = assignableQuery.data ?? selectable;

  useEffect(() => {
    if (catalog.length === 0) return;
    if (customRoles.length === 0) {
      setSelectedRoleId(null);
      setDraftCodes([]);
      setSavedCodes([]);
      return;
    }
    if (
      selectedRoleId &&
      customRoles.some((role) => role.id === selectedRoleId)
    ) {
      return;
    }
    const role = customRoles[0]!;
    setSelectedRoleId(role.id);
    const safe = sanitizeRolePermissionCodes(
      role.permissions.map((item) => item.code),
      catalog,
    );
    setDraftCodes(safe);
    setSavedCodes(safe);
  }, [customRoles, selectedRoleId, catalog]);

  const legacyOnSelected = useMemo(() => {
    if (!selectedRole || catalog.length === 0) {
      return [];
    }
    return legacyForbiddenCodesOnRole(
      selectedRole.permissions.map((item) => item.code),
      catalog,
    );
  }, [selectedRole, catalog]);

  const isDirty = !codesEqual(draftCodes, savedCodes);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!selectedRoleId) {
        throw new Error("نقش انتخاب نشده است");
      }
      const safeCodes = sanitizeRolePermissionCodes(draftCodes, catalog);
      return replaceRolePermissions(companyId, selectedRoleId, safeCodes);
    },
    onSuccess: async (role) => {
      toast.success("مجوزهای نقش ذخیره شد");
      const safe = sanitizeRolePermissionCodes(
        role.permissions.map((item) => item.code),
        catalog,
      );
      setDraftCodes(safe);
      setSavedCodes(safe);
      await queryClient.invalidateQueries({ queryKey: ["rbac", companyId] });
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "ذخیره مجوزها ناموفق بود"));
    },
  });

  const createMutation = useMutation({
    mutationFn: (input: {
      name: string;
      code: string;
      description: string | null;
    }) =>
      createCompanyRole(companyId, {
        ...input,
        permissionCodes: [],
      }),
    onSuccess: async (role) => {
      toast.success("نقش سفارشی ایجاد شد");
      setCreateOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["rbac", companyId] });
      selectRole(role);
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "ایجاد نقش ناموفق بود"));
    },
  });

  function selectRole(role: CompanyCustomRole) {
    setSelectedRoleId(role.id);
    const current = role.permissions.map((item) => item.code);
    const safe = sanitizeRolePermissionCodes(current, catalog);
    setDraftCodes(safe);
    setSavedCodes(safe);
  }

  const togglePermission = (code: string) => {
    setDraftCodes((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code],
    );
  };

  const resetDraft = () => {
    setDraftCodes(savedCodes);
  };

  return (
    <CompanyAdminPage
      title="نقش‌ها و مجوزهای سفارشی"
      subtitle="تعریف نقش HR محدود برای tenant؛ بدون دسترسی مدیریت ارزیابی."
      headerActions={
        <Button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
        >
          <Plus className="size-4" aria-hidden="true" />
          نقش جدید
        </Button>
      }
    >
      <div className="space-y-5">
        <CustomRolesPolicyBanner systemManaged={systemManaged} />
        <CustomRoleAssignmentHint />

        <div className="grid gap-5 lg:grid-cols-[minmax(0,18rem)_1fr]">
          <section className="rounded-2xl border border-border bg-surface p-4">
            <h2 className="text-sm font-bold text-text-primary">نقش‌های سفارشی</h2>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              نقش‌های سیستمی (مدیر شرکت، کارمند) در این فهرست نیستند.
            </p>
            {rolesQuery.isLoading ? (
              <p className="mt-4 text-sm text-text-secondary" role="status">
                در حال بارگذاری…
              </p>
            ) : customRoles.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-border p-4 text-sm text-text-secondary">
                هنوز نقش سفارشی تعریف نشده. «نقش جدید» را بزنید.
              </p>
            ) : (
              <ul className="mt-4 space-y-2">
                {customRoles.map((role) => {
                  const count = role.permissions.length;
                  const active = selectedRoleId === role.id;
                  return (
                    <li key={role.id}>
                      <button
                        type="button"
                        className={`w-full rounded-xl border px-3 py-2 text-right text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                          active
                            ? "border-primary bg-primary/5"
                            : "border-border hover:border-primary/40"
                        }`}
                        onClick={() => selectRole(role)}
                        aria-current={active ? "true" : undefined}
                      >
                        <span className="font-semibold text-text-primary">
                          {role.name}
                        </span>
                        <span className="mt-1 block text-xs text-text-secondary">
                          {role.code} · {count} مجوز
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            {!selectedRole ? (
              <p className="text-sm text-text-secondary">
                یک نقش سفارشی را انتخاب کنید یا نقش جدید بسازید.
              </p>
            ) : assignableQuery.isLoading || catalogQuery.isLoading ? (
              <p className="text-sm text-text-secondary" role="status">
                در حال بارگذاری مجوزها…
              </p>
            ) : (
              <CustomRolePermissionsEditor
                roleName={selectedRole.name}
                permissions={assignableList}
                draftCodes={draftCodes}
                legacyCodes={legacyOnSelected}
                isSaving={saveMutation.isPending}
                isDirty={isDirty}
                onToggle={togglePermission}
                onSave={() => saveMutation.mutate()}
                onReset={resetDraft}
              />
            )}
          </section>
        </div>
      </div>

      <CustomRoleCreateModal
        isOpen={createOpen}
        isPending={createMutation.isPending}
        onClose={() => setCreateOpen(false)}
        onSubmit={(input) => createMutation.mutate(input)}
      />
    </CompanyAdminPage>
  );
}