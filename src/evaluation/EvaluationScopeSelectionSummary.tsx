import { X } from "lucide-react";
import type { EvaluationDepartment } from "./api";
import type { TopDownDepartmentScope } from "./topDownDepartmentScope";
import { toFarsiNumber } from "../utils/TofarsiNumber";

type Props = {
  departments: EvaluationDepartment[];
  departmentIds: string[];
  explicitEmployees: { id: string; label: string }[];
  effectivePeopleCount: number | null;
  effectivePeopleLoading: boolean;
  validAssignmentCount: number | null;
  assignmentPreviewLoading: boolean;
  relationshipIsTopDown: boolean;
  topDownDepartmentScopes: TopDownDepartmentScope[];
  onRemoveDepartment: (departmentId: string) => void;
  onRemoveExplicitEmployee: (employeeId: string) => void;
  onOpenUnitMembers?: (departmentId: string) => void;
  onToggleIncludeDescendants?: (
    departmentId: string,
    includeDescendants: boolean,
  ) => void;
};

export function EvaluationScopeSelectionSummary({
  departments,
  departmentIds,
  explicitEmployees,
  effectivePeopleCount,
  effectivePeopleLoading,
  validAssignmentCount,
  assignmentPreviewLoading,
  relationshipIsTopDown,
  topDownDepartmentScopes,
  onRemoveDepartment,
  onRemoveExplicitEmployee,
  onOpenUnitMembers,
  onToggleIncludeDescendants,
}: Props) {
  const deptById = new Map(departments.map((department) => [department.id, department]));

  return (
    <aside
      className="space-y-3 rounded-xl border border-border bg-background/50 p-3 lg:sticky lg:top-4"
      aria-label="خلاصه محدوده انتخاب‌شده"
    >
      <h3 className="text-xs font-bold text-text-primary">خلاصه انتخاب‌ها</h3>

      <dl className="grid grid-cols-2 gap-2 text-center">
        <div className="rounded-lg border border-border/80 bg-surface px-2 py-2">
          <dt className="text-[10px] text-text-secondary">واحد</dt>
          <dd className="text-lg font-bold text-primary">
            {toFarsiNumber(String(departmentIds.length))}
          </dd>
        </div>
        <div className="rounded-lg border border-border/80 bg-surface px-2 py-2">
          <dt className="text-[10px] text-text-secondary">افراد مستقیم</dt>
          <dd className="text-lg font-bold text-primary">
            {toFarsiNumber(String(explicitEmployees.length))}
          </dd>
        </div>
        <div className="col-span-2 rounded-lg border border-border/80 bg-surface px-2 py-2">
          <dt className="text-[10px] text-text-secondary">
            افراد مؤثر در محدوده (یکتا)
          </dt>
          <dd className="text-base font-bold text-text-primary">
            {effectivePeopleLoading
              ? "…"
              : effectivePeopleCount == null
                ? "—"
                : toFarsiNumber(String(effectivePeopleCount))}
          </dd>
        </div>
      </dl>

      {departmentIds.length > 0 ? (
        <div>
          <p className="mb-1.5 text-[10px] font-semibold text-text-secondary">
            واحدهای انتخاب‌شده
          </p>
          <ul className="space-y-1">
            {departmentIds.map((id) => {
              const department = deptById.get(id);
              const scope = topDownDepartmentScopes.find(
                (item) => item.departmentId === id,
              );
              return (
                <li
                  key={id}
                  className="flex flex-wrap items-center gap-1 rounded-lg border border-border/60 bg-surface px-2 py-1.5 text-[11px]"
                >
                  <span className="min-w-0 flex-1 font-medium text-text-primary">
                    {department?.name ?? id}
                  </span>
                  {relationshipIsTopDown && onToggleIncludeDescendants ? (
                    <label className="flex shrink-0 cursor-pointer items-center gap-1 text-[10px] text-text-secondary">
                      <input
                        type="checkbox"
                        className="size-3 rounded border-border"
                        checked={scope?.includeDescendants ?? false}
                        onChange={(e) =>
                          onToggleIncludeDescendants(
                            id,
                            e.currentTarget.checked,
                          )
                        }
                      />
                      زیرواحد
                    </label>
                  ) : null}
                  {onOpenUnitMembers ? (
                    <button
                      type="button"
                      className="shrink-0 text-[10px] font-semibold text-primary hover:underline"
                      onClick={() => onOpenUnitMembers(id)}
                    >
                      اعضا
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="shrink-0 rounded p-0.5 text-text-secondary hover:text-danger"
                    aria-label={`حذف واحد ${department?.name ?? ""}`}
                    onClick={() => onRemoveDepartment(id)}
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {explicitEmployees.length > 0 ? (
        <div>
          <p className="mb-1.5 text-[10px] font-semibold text-text-secondary">
            افراد انتخاب‌شده مستقیم
          </p>
          <ul className="flex flex-wrap gap-1">
            {explicitEmployees.map((employee) => (
              <li key={employee.id}>
                <span className="inline-flex max-w-full items-center gap-1 rounded-lg border border-border px-2 py-0.5 text-[10px]">
                  <span className="truncate">{employee.label}</span>
                  <button
                    type="button"
                    className="shrink-0 text-text-secondary hover:text-danger"
                    aria-label="حذف"
                    onClick={() => onRemoveExplicitEmployee(employee.id)}
                  >
                    <X className="size-3" aria-hidden />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section
        className="rounded-lg border border-border/70 bg-surface/80 px-2.5 py-2 text-[11px] leading-5 text-text-secondary"
        aria-label="پیش‌نمایش محدوده"
      >
        <p className="font-semibold text-text-primary">پیش‌نمایش</p>
        <p className="mt-1">
          تعداد افراد مؤثر از اتحاد واحدها و انتخاب‌های مستقیم محاسبه می‌شود
          (بدون شمارش تکراری).
        </p>
        {validAssignmentCount != null && validAssignmentCount > 0 ? (
          <p className="mt-2 font-semibold text-success">
            تخصیص معتبر پیشنهادی این روش:{" "}
            {toFarsiNumber(String(validAssignmentCount))}
          </p>
        ) : assignmentPreviewLoading ? (
          <p className="mt-2 text-text-secondary">در حال محاسبه تخصیص…</p>
        ) : (
          <p className="mt-2 text-text-secondary">
            پس از تکمیل محدوده، تعداد تخصیص در پس‌زمینه محاسبه می‌شود.
          </p>
        )}
      </section>
    </aside>
  );
}