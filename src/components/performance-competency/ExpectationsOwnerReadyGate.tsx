import type { OrgScope } from "./types";
import { scopeLabel } from "./labels";
import {
  competencyExpectationSources,
  performanceGoalSourceDefinition,
} from "./competencyExpectationSources";

type ExpectationsOwnerReadyGateProps = {
  scope: OrgScope;
  panelMode: "goals" | "competency";
  /** فقط برای شایستگی کارمند وقتی مالک فعال انتخاب نشده */
  employeeStepPending?: boolean;
};

/** وقتی مالک غیر از شرکت انتخاب نشده، راهنمای گام بعد را نشان می‌دهد. */
export function ExpectationsOwnerReadyGate({
  scope,
  panelMode,
  employeeStepPending = false,
}: ExpectationsOwnerReadyGateProps) {
  if (scope === "COMPANY") return null;

  if (panelMode === "competency" && scope === "EMPLOYEE" && employeeStepPending) {
    return (
      <div
        className="rounded-xl border border-dashed border-border bg-background/40 px-4 py-8 text-center"
        role="status"
      >
        <p className="text-sm font-semibold text-text-primary">
          گام ۲ · انتخاب کارمند فعال
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-text-secondary">
          از فهرست پایین یک یا چند کارمند انتخاب کنید و روی نام کارمندی که
          می‌خواهید شایستگی‌هایش را ببینید کلیک کنید.
        </p>
      </div>
    );
  }

  const def =
    panelMode === "goals"
      ? performanceGoalSourceDefinition(scope)
      : competencyExpectationSources.find((s) => s.value === scope);

  if (!def) return null;

  const noun = panelMode === "goals" ? "اهداف" : "شایستگی‌ها";

  return (
    <div
      className="rounded-xl border border-dashed border-border bg-background/40 px-4 py-8 text-center"
      role="status"
    >
      <p className="text-sm font-semibold text-text-primary">
        گام بعد: انتخاب {def.ownerFieldLabel || scopeLabel[scope]}
      </p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-text-secondary">
        {def.ownerRequiredHint ||
          `از فهرست بالا یک ${def.ownerFieldLabel || "مالک"} را انتخاب کنید تا بتوانید ${noun} را ببینید یا تعریف کنید.`}
      </p>
    </div>
  );
}