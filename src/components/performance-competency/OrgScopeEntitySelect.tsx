import { Select } from "../ui/Select";
import { LoaderCircle } from "lucide-react";
import type { OrgScope } from "./types";
import { scopeLabel } from "./labels";
import { useOrgEntityOptions } from "./useOrgEntityOptions";

const performanceScopes: OrgScope[] = [
  "COMPANY",
  "DEPARTMENT",
  "POSITION",
  "JOB",
  "EMPLOYEE",
];
const competencyScopes: OrgScope[] = [
  "COMPANY",
  "DEPARTMENT",
  "POSITION",
  "JOB",
  "EMPLOYEE",
];

type OrgScopeEntitySelectProps = {
  companyId: string;
  companyName: string;
  mode: "performance" | "competency";
  scope: OrgScope;
  entityId: string;
  onScopeChange: (scope: OrgScope) => void;
  onEntityChange: (entityId: string) => void;
};

export function OrgScopeEntitySelect({
  companyId,
  companyName,
  mode,
  scope,
  entityId,
  onScopeChange,
  onEntityChange,
}: OrgScopeEntitySelectProps) {
  const scopes = mode === "performance" ? performanceScopes : competencyScopes;
  const { options, isLoading, isEmpty } = useOrgEntityOptions(
    companyId,
    scope,
    companyName,
    false,
  );

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block space-y-1.5 text-sm">
        <span className="font-medium text-text-primary">سطح سازمانی</span>
        <Select
          value={scope}
          onChange={(event) => {
            onScopeChange(event.target.value as OrgScope);
          }}
          className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
        >
          {scopes.map((item) => (
            <option key={item} value={item}>
              {scopeLabel[item]}
            </option>
          ))}
        </Select>
      </label>

      <div className="block space-y-1.5 text-sm">
        <span className="font-medium text-text-primary">موجودیت</span>
        {scope === "EMPLOYEE" ? (
          <p className="flex min-h-10 items-center rounded-xl border border-border bg-background/60 px-3 text-xs leading-5 text-text-secondary">
            کارمند را از فهرست چندانتخابی بالای صفحه پیدا و انتخاب کنید.
          </p>
        ) : scope === "COMPANY" ? (
          <div className="flex h-10 items-center rounded-xl border border-border bg-background/60 px-3 text-sm text-text-secondary">
            {companyName || "شرکت جاری"}
          </div>
        ) : isLoading ? (
          <BadgeLoading />
        ) : isEmpty ? (
          <p className="text-xs leading-5 text-warning">
            موجودیتی برای این سطح ثبت نشده است.
          </p>
        ) : (
          <Select
            value={entityId}
            onChange={(event) => onEntityChange(event.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
          >
            <option value="">انتخاب کنید…</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </Select>
        )}
      </div>
    </div>
  );
}

function BadgeLoading() {
  return (
    <span className="inline-flex h-10 items-center gap-2 text-sm text-text-secondary">
      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      در حال بارگذاری…
    </span>
  );
}