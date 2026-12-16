import { Link } from "react-router";
import { Button } from "../ui/Button";
import { LoaderCircle } from "lucide-react";
import type { OrgScope } from "./types";
import {
  competencyExpectationSources,
  competencySourceDefinition,
} from "./competencyExpectationSources";
import { SearchableOwnerSelect } from "./SearchableOwnerSelect";
import { useOrgEntityOptions } from "./useOrgEntityOptions";

type Props = {
  companyId: string;
  companyName: string;
  scope: OrgScope;
  entityId: string;
  onScopeChange: (scope: OrgScope) => void;
  onEntityChange: (entityId: string) => void;
};

export function CompetencyExpectationSourceSelect({
  companyId,
  companyName,
  scope,
  entityId,
  onScopeChange,
  onEntityChange,
}: Props) {
  const activeScope = scope;

  const sourceDef = competencySourceDefinition(activeScope);

  const { options, isLoading, isEmpty } = useOrgEntityOptions(
    companyId,
    activeScope,
    companyName,
  );

  return (
    <div className="space-y-4">
      <p className="text-sm font-bold text-text-primary">
        سطحی که این شایستگی‌ها به آن تعلق دارد
      </p>
      <p className="text-xs leading-5 text-text-secondary">
        تعریف شایستگی فقط از سمت مدیر است. خروجی AI در همین صفحه زیر فهرست مدیر
        به‌صورت فقط‌خواندنی نشان داده می‌شود.
      </p>

      <div
        className="grid gap-2 sm:grid-cols-2"
        role="radiogroup"
        aria-label="محل تعریف  شایستگی"
      >
        {competencyExpectationSources.map((source) => {
          const selected = activeScope === source.value;
          return (
            <Button
              key={source.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onScopeChange(source.value)}
              className={`rounded-xl border p-3 text-right transition-colors ${
                selected
                  ? "border-primary bg-primary-light/30 shadow-sm ring-1 ring-primary/20"
                  : "border-border bg-background hover:border-primary/40"
              }`}
            >
              <span className="block text-sm font-bold text-text-primary">
                {source.title}
              </span>
              <span className="mt-1 block text-[11px] leading-4 text-text-secondary">
                {source.description}
              </span>
            </Button>
          );
        })}
      </div>

      {sourceDef && activeScope !== "COMPANY" ? (
        <div className="rounded-xl border border-border/80 bg-background/40 p-3">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium text-text-primary">
              {sourceDef.ownerFieldLabel}
            </span>
            {isLoading ? (
              <span className="inline-flex h-10 items-center gap-2 text-sm text-text-secondary">
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
                در حال بارگذاری فهرست…
              </span>
            ) : isEmpty ? (
              <div className="space-y-2 text-xs leading-5 text-warning">
                <p>
                  هنوز {sourceDef.ownerFieldLabel}ی در این شرکت ثبت نشده است.
                </p>
                <Link
                  to="/structure"
                  className="inline-block font-medium text-primary underline-offset-2 hover:underline"
                >
                  رفتن به ساختار سازمانی
                </Link>
                {activeScope === "EMPLOYEE" ? (
                  <Link
                    to="/workforce"
                    className="ms-3 inline-block font-medium text-primary underline-offset-2 hover:underline"
                  >
                    فهرست کارکنان
                  </Link>
                ) : null}
              </div>
            ) : (
              <SearchableOwnerSelect
                options={options}
                value={entityId}
                onChange={onEntityChange}
                placeholder={`انتخاب ${sourceDef.ownerFieldLabel}…`}
              />
            )}
          </label>
          {!entityId && sourceDef.ownerRequiredHint ? (
            <p className="mt-2 text-xs text-text-secondary">
              {sourceDef.ownerRequiredHint}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
