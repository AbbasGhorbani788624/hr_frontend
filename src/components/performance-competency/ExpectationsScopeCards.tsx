import {
  Briefcase,
  Building2,
  Check,
  GitBranch,
  LoaderCircle,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router";
import { Button } from "../ui/Button";
import type { OrgScope } from "./types";
import {
  competencyExpectationSources,
  performanceGoalExpectationSources,
  competencySourceDefinition,
  performanceGoalSourceDefinition,
} from "./competencyExpectationSources";
import { SearchableOwnerSelect } from "./SearchableOwnerSelect";
import { useOrgEntityOptions } from "./useOrgEntityOptions";

const scopeIcons: Record<Exclude<OrgScope, "EMPLOYEE">, LucideIcon> = {
  COMPANY: Building2,
  DEPARTMENT: GitBranch,
  POSITION: Briefcase,
  JOB: UserRound,
};

type ExpectationsScopeCardsProps = {
  panelMode: "goals" | "competency";
  companyId: string;
  companyName: string;
  scope: OrgScope;
  entityId: string;
  onScopeChange: (scope: OrgScope) => void;
  onEntityChange: (entityId: string) => void;
};

export function ExpectationsScopeCards({
  panelMode,
  companyId,
  companyName,
  scope,
  entityId,
  onScopeChange,
  onEntityChange,
}: ExpectationsScopeCardsProps) {
  const sources =
    panelMode === "goals"
      ? performanceGoalExpectationSources
      : competencyExpectationSources;

  const sourceDef =
    panelMode === "goals"
      ? performanceGoalSourceDefinition(scope)
      : competencySourceDefinition(scope);

  const { options, isLoading, isEmpty } = useOrgEntityOptions(
    companyId,
    scope,
    companyName,
    panelMode === "competency",
  );

  const showOwnerPicker =
    scope !== "COMPANY" && scope !== "EMPLOYEE" && Boolean(sourceDef);

  return (
    <div className="space-y-3">
      <div
        className={
          panelMode === "competency"
            ? "grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
            : "grid grid-cols-2 gap-2 lg:grid-cols-4"
        }
        role="radiogroup"
        aria-label="سطح سازمانی"
      >
        {sources.map((source) => {
          const selected = scope === source.value;
          const Icon =
            source.value === "EMPLOYEE"
              ? Users
              : scopeIcons[source.value as Exclude<OrgScope, "EMPLOYEE">];
          return (
            <Button
              key={source.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onScopeChange(source.value)}
              className={`relative flex flex-col items-start gap-1 rounded-xl border px-3 py-2.5 text-right transition-all ${
                selected
                  ? "border-primary bg-primary/10 shadow-[inset_0_0_0_1px] shadow-primary/30"
                  : "border-border bg-background/40 hover:border-primary/35 hover:bg-background/70"
              }`}
            >
              {selected ? (
                <span
                  className="absolute end-2 top-2 flex size-4 items-center justify-center rounded-full bg-primary text-white"
                  aria-hidden
                >
                  <Check className="size-2.5 stroke-[3]" />
                </span>
              ) : null}
              <Icon
                className={`size-4 ${selected ? "text-primary" : "text-text-secondary"}`}
                aria-hidden
              />
              <span className="text-sm font-bold text-text-primary">
                {source.title}
              </span>
              <span className="line-clamp-2 text-[10px] leading-4 text-text-secondary">
                {source.description}
              </span>
            </Button>
          );
        })}
      </div>

      {showOwnerPicker ? (
        <div className="rounded-xl border border-border/80 bg-background/30 px-3 py-2.5">
          <label className="flex flex-col gap-1.5 text-sm sm:flex-row sm:items-center">
            <span className="shrink-0 font-medium text-text-primary sm:min-w-[7rem]">
              {sourceDef!.ownerFieldLabel}
            </span>
            {isLoading ? (
              <span className="inline-flex h-9 items-center gap-2 text-xs text-text-secondary">
                <LoaderCircle className="size-4 animate-spin" />
                در حال بارگذاری…
              </span>
            ) : isEmpty ? (
              <span className="text-xs text-warning">
                موردی ثبت نشده است.{" "}
                <Link
                  to="/structure"
                  className="font-medium text-primary underline-offset-2 hover:underline"
                >
                  ساختار سازمانی
                </Link>
              </span>
            ) : (
              <SearchableOwnerSelect
                options={options}
                value={entityId}
                onChange={onEntityChange}
                placeholder={sourceDef!.ownerPlaceholder}
              />
            )}
          </label>
          {!entityId && sourceDef!.ownerRequiredHint ? (
            <p className="mt-1.5 text-[11px] text-text-secondary">
              {sourceDef!.ownerRequiredHint}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}