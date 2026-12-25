import { useMemo } from "react";
import { Link } from "react-router";
import { Input } from "../components/ui/Input";
import type { EvaluationDepartment, EvaluationRelationship } from "./api";
import { getEvaluationErrorMessage } from "./evaluationErrorCopy";
import { EvaluationOrgUnitScopeTree } from "./EvaluationOrgUnitScopeTree";
import { getDepartmentSubtreeIds } from "./orgDepartmentTree";
import { shouldShowBottomUpAllEvaluateUnitManagerOption } from "./topDownScopeEmployees";
import type { TopDownDepartmentScope } from "./topDownDepartmentScope";

const fieldClassName =
  "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

export type EvaluationParticipantScopePanelProps = {
  companyId: string;
  relationship: EvaluationRelationship;
  departments: EvaluationDepartment[];
  departmentsLoading: boolean;
  departmentsError: unknown;
  departmentIds: string[];
  onDepartmentIdsChange: (ids: string[]) => void;
  employeeIds: string[];
  onEmployeeIdsChange: (ids: string[]) => void;
  seedEvaluatorEmployeeId: string;
  onSeedEvaluatorEmployeeIdChange: (id: string) => void;
  externalContact: { displayName: string; email: string };
  onExternalContactChange: (value: { displayName: string; email: string }) => void;
  bottomUpAllEvaluateUnitManager?: boolean;
  onBottomUpAllEvaluateUnitManagerChange?: (value: boolean) => void;
  excludeEvaluateeEmployeeIds?: readonly string[];
  topDownDepartmentScopes?: TopDownDepartmentScope[];
  onTopDownDepartmentIncludeDescendantsChange?: (
    departmentId: string,
    includeDescendants: boolean,
  ) => void;
};

export function EvaluationParticipantScopePanel({
  companyId,
  relationship,
  departments,
  departmentsLoading,
  departmentsError,
  departmentIds,
  onDepartmentIdsChange,
  employeeIds,
  onEmployeeIdsChange,
  seedEvaluatorEmployeeId,
  onSeedEvaluatorEmployeeIdChange,
  externalContact,
  onExternalContactChange,
  bottomUpAllEvaluateUnitManager = false,
  onBottomUpAllEvaluateUnitManagerChange,
  excludeEvaluateeEmployeeIds = [],
  topDownDepartmentScopes = [],
  onTopDownDepartmentIncludeDescendantsChange,
}: EvaluationParticipantScopePanelProps) {
  const salesDepartmentId = departments.find((d) => d.isSalesUnit)?.id;

  const showBottomUpAllEvaluateUnitManagerOption = useMemo(
    () =>
      relationship === "BOTTOM_UP" &&
      shouldShowBottomUpAllEvaluateUnitManagerOption(
        departmentIds,
        employeeIds,
        departments,
      ),
    [relationship, departmentIds, employeeIds, departments],
  );

  if (departmentsLoading) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        در حال دریافت واحدها…
      </p>
    );
  }
  if (departmentsError) {
    return (
      <p className="text-sm text-danger" role="alert">
        {getEvaluationErrorMessage(
          departmentsError,
          "دریافت واحدهای سازمانی انجام نشد.",
        )}
      </p>
    );
  }

  if (relationship === "EXTERNAL_CUSTOMER") {
    return (
      <div className="space-y-3">
        {!salesDepartmentId ? (
          <p className="rounded-xl border border-warning/30 bg-warning/5 p-3 text-xs text-warning">
                واحد فروش در شرکت تعریف نشده است؛ بدون آن نمی‌توان ارزیاب (کارمند
                  فروش) تعیین کرد. در{" "}
            <Link to="/structure" className="font-semibold underline">
              ساختار سازمان
            </Link>
            ، هنگام ایجاد یا ویرایش واحد، گزینهٔ «نماینده مشتری» را فعال کنید.
          </p>
        ) : null}
        <EvaluationOrgUnitScopeTree
          companyId={companyId}
          departments={departments}
          departmentIds={departmentIds}
          onDepartmentIdsChange={onDepartmentIdsChange}
          employeeIds={employeeIds}
          onEmployeeIdsChange={onEmployeeIdsChange}
          relationship={relationship}
          personRoleLabel="ارزیابی‌شونده"
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {relationship === "BOTTOM_UP" &&
      showBottomUpAllEvaluateUnitManagerOption &&
      onBottomUpAllEvaluateUnitManagerChange ? (
        <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-border bg-background/50 p-3 text-xs text-text-primary">
          <input
            type="checkbox"
            className="mt-0.5 size-4 rounded border-border"
            checked={bottomUpAllEvaluateUnitManager}
            onChange={(e) =>
              onBottomUpAllEvaluateUnitManagerChange(e.currentTarget.checked)
            }
          />
          <span>
            <span className="font-semibold">
              همه ارزیابِ مدیر واحد باشند
            </span>
            <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
              برای مدیر واحد انتخاب‌شده: هر عضو همان واحد (نه فقط زیردست
              مستقیم) او را ارزیابی می‌کند. در انتخاب واحد، رفتار قبلی حفظ
              می‌شود.
            </span>
          </span>
        </label>
      ) : null}
      <EvaluationOrgUnitScopeTree
        companyId={companyId}
        departments={departments}
        departmentIds={departmentIds}
        onDepartmentIdsChange={onDepartmentIdsChange}
        employeeIds={employeeIds}
        onEmployeeIdsChange={onEmployeeIdsChange}
        relationship={relationship}
        personRoleLabel="ارزیابی‌شونده"
        excludeEmployeeIds={
          relationship === "TOP_DOWN" ? excludeEvaluateeEmployeeIds : []
        }
        topDownDepartmentScopes={
          relationship === "TOP_DOWN" ? topDownDepartmentScopes : []
        }
        onTopDownDepartmentIncludeDescendantsChange={
          relationship === "TOP_DOWN"
            ? onTopDownDepartmentIncludeDescendantsChange
            : undefined
        }
      />
    </div>
  );
}

export function isScopeReady(
  relationship: EvaluationRelationship,
  departmentIds: string[],
  employeeIds: string[],
  salesDepartmentId?: string,
  seedEvaluatorEmployeeId?: string,
  topDownAssignmentMode?: "HIERARCHY" | "UNIT_DELEGATED",
  topDownDelegatedEvaluatorEmployeeId?: string,
) {
  if (
    relationship === "TOP_DOWN" &&
    topDownAssignmentMode === "UNIT_DELEGATED"
  ) {
    return (
      Boolean(topDownDelegatedEvaluatorEmployeeId?.trim()) &&
      departmentIds.length > 0
    );
  }
  const hasTargets =
    departmentIds.length > 0 || employeeIds.length > 0;
  if (relationship === "EXTERNAL_CUSTOMER") {
    return Boolean(salesDepartmentId) && hasTargets;
  }
  return hasTargets;
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export { getDepartmentSubtreeIds };