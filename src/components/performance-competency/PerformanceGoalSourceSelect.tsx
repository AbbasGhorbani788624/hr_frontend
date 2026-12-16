import { Link } from "react-router";
import { Button } from "../ui/Button";
import { LoaderCircle, Sparkles } from "lucide-react";
import type { OrgScope } from "./types";
import { goalCreationMode } from "./expectationsPageCopy";
import { structureLinkHint } from "./expectationsPageCopy";
import {
  performanceGoalExpectationSources,
  performanceGoalSourceDefinition,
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

export function PerformanceGoalSourceSelect({
  companyId,
  companyName,
  scope,
  entityId,
  onScopeChange,
  onEntityChange,
}: Props) {
  const sourceDef = performanceGoalSourceDefinition(scope);

  const { options, isLoading, isEmpty } = useOrgEntityOptions(
    companyId,
    scope,
    companyName,
  );

  return (
    <div className="space-y-4">
      <p className="text-sm font-bold text-text-primary">
        سطحی که این اهداف به آن تعلق دارد
      </p>
      <p className="text-xs leading-5 text-text-secondary">
        شرکت و واحد را می‌توانید دستی تعریف کنید؛ برای پست و شغل از مسیر هوش
        مصنوعی استفاده کنید.
      </p>

      <div
        className="grid gap-2 sm:grid-cols-2"
        role="radiogroup"
        aria-label="محل تعریف هدف عملکردی"
      >
        {performanceGoalExpectationSources.map((source) => {
          const selected = scope === source.value;
          const isAi = goalCreationMode(source.value) === "ai";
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
              <span className="flex flex-wrap items-center gap-2 text-sm font-bold text-text-primary">
                {source.title}
                {isAi ? (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    <Sparkles className="size-3" aria-hidden />
                    AI
                  </span>
                ) : null}
              </span>
              <span className="mt-1 block text-[11px] leading-4 text-text-secondary">
                {source.description}
              </span>
            </Button>
          );
        })}
      </div>

      {sourceDef && scope !== "COMPANY" ? (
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
              </div>
            ) : (
              <SearchableOwnerSelect
                options={options}
                value={entityId}
                onChange={onEntityChange}
                placeholder={sourceDef.ownerPlaceholder}
              />
            )}
          </label>
          {!entityId && sourceDef.ownerRequiredHint ? (
            <p className="mt-2 text-xs text-text-secondary">
              {sourceDef.ownerRequiredHint}
            </p>
          ) : null}
          {entityId && goalCreationMode(scope) === "ai" ? (
            <p className="mt-2 text-xs leading-5 text-text-secondary">
              {structureLinkHint}{" "}
              <Link
                to="/structure"
                className="font-medium text-primary underline-offset-2 hover:underline"
              >
                ساختار سازمانی
              </Link>
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}