import { useMemo, useState } from "react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { PaginationControls } from "../ui/PaginationControls";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import type {
  EvaluationAssignmentSource,
  EvaluationDepartment,
  EvaluationEmployee,
  EvaluationRelationship,
} from "../../evaluation/api";
import { resolveEmployeePersonName } from "../../evaluation/employeeDisplayName";
import {
  isEmployeeUnitManager,
  resolveUnitManagerIdsForSelectedDepartments,
  shouldShowBottomUpAllEvaluateUnitManagerOption,
} from "../../evaluation/topDownScopeEmployees";
import type { TopDownAssignmentMode } from "../../evaluation/evaluationCycleMultiRelationshipCompose";
import { EvaluationEvaluatorPicker } from "./EvaluationEvaluatorPicker";

const fieldClassName =
  "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

export type ComposeAssignmentRow = {
  key: string;
  evaluateeEmployeeId: string;
  evaluateeName: string;
  evaluateeDepartmentName: string | null;
  evaluateePositionTitle?: string | null;
  evaluatorEmployeeId: string;
  evaluatorName: string;
  source: EvaluationAssignmentSource;
  warningCode: string | null;
  externalDisplayName: string;
  externalEmail: string;
};

type EvaluationComposeAssignmentsSectionProps = {
  companyId: string;
  relationship: EvaluationRelationship;
  departments: EvaluationDepartment[];
  departmentIds: string[];
  startDate: string;
  rows: ComposeAssignmentRow[];
  scopeReady: boolean;
  onRowsChange: (
    updater: (current: ComposeAssignmentRow[]) => ComposeAssignmentRow[],
  ) => void;
  scopeEmployees: EvaluationEmployee[];
  companyAdmins: EvaluationEmployee[];
  fallbackReviewers: EvaluationEmployee[];
  employeeLabel: (employee: EvaluationEmployee) => string;
  bottomUpAllEvaluateUnitManager?: boolean;
  onBottomUpAllEvaluateUnitManagerChange?: (value: boolean) => void;
  topDownAllEvaluatedByUnitManager?: boolean;
  onTopDownAllEvaluatedByUnitManagerChange?: (value: boolean) => void;
  topDownAssignmentMode?: TopDownAssignmentMode;
};

const PAGE_SIZE = 25;

function EvaluatorReadOnly({ evaluatorName }: { evaluatorName: string }) {
  return (
    <div className="flex min-h-10 items-center border-y border-dashed border-border/60 bg-transparent px-1 py-2">
      <span className="truncate text-xs font-semibold text-text-primary">
        {evaluatorName?.trim() || "—"}
      </span>
    </div>
  );
}

function rowIsValid(
  row: ComposeAssignmentRow,
  relationship: EvaluationRelationship,
) {
  return Boolean(
    row.evaluatorEmployeeId &&
      row.evaluatorEmployeeId !== row.evaluateeEmployeeId,
  );
}

export function EvaluationComposeAssignmentsSection({
  companyId,
  relationship,
  departments,
  departmentIds,
  startDate,
  rows,
  onRowsChange,
  scopeEmployees,
  companyAdmins,
  fallbackReviewers,
  employeeLabel,
  scopeReady,
  bottomUpAllEvaluateUnitManager = false,
  onBottomUpAllEvaluateUnitManagerChange,
  topDownAllEvaluatedByUnitManager = false,
  onTopDownAllEvaluatedByUnitManagerChange,
  topDownAssignmentMode = "HIERARCHY",
}: EvaluationComposeAssignmentsSectionProps) {
  const [page, setPage] = useState(1);
  const unitManagerIds = useMemo(() => {
    const ids = new Set(
      resolveUnitManagerIdsForSelectedDepartments(departmentIds, departments),
    );
    for (const row of rows) {
      if (isEmployeeUnitManager(row.evaluateeEmployeeId, departments)) {
        ids.add(row.evaluateeEmployeeId);
      }
    }
    for (const employee of scopeEmployees) {
      if (isEmployeeUnitManager(employee.id, departments)) {
        ids.add(employee.id);
      }
    }
    return ids;
  }, [departmentIds, departments, rows, scopeEmployees]);

  const showBottomUpAllEvaluateUnitManagerOption = useMemo(
    () =>
      relationship === "BOTTOM_UP" &&
      shouldShowBottomUpAllEvaluateUnitManagerOption(
        departmentIds,
        rows.map((row) => row.evaluateeEmployeeId),
        departments,
      ),
    [relationship, departmentIds, rows, departments],
  );

  const filtered = rows;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const incompleteCount = rows.filter(
    (row) => !rowIsValid(row, relationship),
  ).length;

  const hideBottomUpAssignmentTable =
    relationship === "BOTTOM_UP" && bottomUpAllEvaluateUnitManager;

  const showTopDownModePicker =
    relationship === "TOP_DOWN" &&
    topDownAssignmentMode === "HIERARCHY" &&
    scopeReady &&
    onTopDownAllEvaluatedByUnitManagerChange;

  return (
    <section
      id="compose-assign"
      className="scroll-mt-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-text-primary">
          تخصیص ارزیاب → ارزیابی‌شونده
        </h3>
        <span className="text-xs text-text-secondary" role="status">
          {toFarsiNumber(String(rows.length))} ردیف
          {incompleteCount > 0
            ? ` · ${toFarsiNumber(String(incompleteCount))} ناقص`
            : ""}
        </span>
      </div>
      {showTopDownModePicker ? (
        <fieldset className="mt-4 space-y-2 rounded-xl border border-border bg-background/50 p-3">
          <legend className="px-1 text-xs font-bold text-text-primary">
            نحوه ارزیابی کارکنان
          </legend>
          <label className="flex cursor-pointer items-start gap-2 text-xs">
            <input
              type="radio"
              name="top-down-assign-mode"
              className="mt-0.5 size-4"
              checked={!topDownAllEvaluatedByUnitManager}
              onChange={() => onTopDownAllEvaluatedByUnitManagerChange(false)}
            />
            <span>
              <span className="font-semibold text-text-primary">
                ارزیابی توسط مافوق مستقیم (پیشنهادی)
              </span>
              <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
                هر فرد توسط مافوق خود در همان واحد ارزیابی می‌شود؛ می‌توانید
                ارزیاب هر ردیف را از میان افراد مجاز ساختاری عوض کنید.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-xs">
            <input
              type="radio"
              name="top-down-assign-mode"
              className="mt-0.5 size-4"
              checked={topDownAllEvaluatedByUnitManager}
              onChange={() => onTopDownAllEvaluatedByUnitManagerChange(true)}
            />
            <span>
              <span className="font-semibold text-text-primary">
                ارزیابی همه کارکنان توسط مدیر واحد
              </span>
              <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
                برای کارکنان عادی فقط مدیر همان واحد یا مدیرعامل ارزیاب می‌شود؛
                برای خود مدیر واحد، مافوق ساختاری مجاز یا مدیرعامل.
              </span>
            </span>
          </label>
        </fieldset>
      ) : null}
      {relationship === "BOTTOM_UP" ? (
        <>
          {showBottomUpAllEvaluateUnitManagerOption ? (
            <p className="mt-2 text-[11px] leading-5 text-text-secondary">
              پیش‌فرض برای مدیر واحد: زیردست مستقیم ارزیاب است. با گزینهٔ زیر
              همهٔ اعضای واحد او را ارزیابی می‌کنند (جدول جزئیات در آن حالت مخفی
              می‌ماند).
            </p>
          ) : (
            <p className="mt-2 text-[11px] leading-5 text-text-secondary">
              زیردست مستقیم در همان واحد ارزیاب پیشنهادی است؛ اگر زیردست در واحد
              نباشد، از واحدهای پایین‌تر در ساختار انتخاب می‌شود.
            </p>
          )}
          {showBottomUpAllEvaluateUnitManagerOption &&
          onBottomUpAllEvaluateUnitManagerChange ? (
            <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-xl border border-primary/25 bg-primary-light/5 p-3 text-xs">
              <input
                type="checkbox"
                className="mt-0.5 size-4 rounded border-border"
                checked={bottomUpAllEvaluateUnitManager}
                onChange={(e) =>
                  onBottomUpAllEvaluateUnitManagerChange(e.currentTarget.checked)
                }
              />
              <span>
                <span className="font-semibold text-text-primary">
                  همه ارزیابِ مدیر واحد باشند
                </span>
                <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
                  همهٔ اعضای واحد، مدیر همان واحد را ارزیابی می‌کنند (نه فقط
                  زیردست مستقیم).
                </span>
              </span>
            </label>
          ) : null}
        </>
      ) : null}

      {rows.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm leading-7 text-text-secondary">
          {scopeReady
            ? "افراد یا واحدهای انتخاب‌شده همان «دامنه» است. اگر جدول خالی می‌ماند، نام دوره مدیریت عملکرد و تاریخ شروع را وارد کنید؛ ردیف‌های تخصیص خودکار می‌آیند (هدف برای فعال‌سازی لازم است، نه برای پیشنهاد تخصیص)."
            : "در بخش «دامنه در سازمان» حداقل یک واحد (تیک کنار نام واحد) یا فرد (تیک کنار نام) را انتخاب کنید."}
        </p>
      ) : hideBottomUpAssignmentTable ? (
        <p
          className="mt-4 rounded-xl border border-primary/20 bg-primary-light/5 p-5 text-center text-sm leading-7 text-text-secondary"
          role="status"
        >
          <span className="font-semibold text-text-primary">
            {toFarsiNumber(String(rows.length))} تخصیص (ارزیاب → مدیر واحد)
          </span>
          <br />

        </p>
      ) : (
        <>
          <div
            className="mt-4 max-h-[min(22rem,48vh)] overflow-auto overscroll-contain rounded-xl border border-border"
            tabIndex={0}
            aria-label="جدول تخصیص‌ها"
          >
            <table className="w-full min-w-[640px] text-right text-xs">
              <thead className="sticky top-0 z-[1] bg-background text-text-secondary">
                <tr>
                  <th className="p-3 font-semibold">ارزیابی‌شونده</th>
                  <th className="p-3 font-semibold">واحد</th>
                  <th className="p-3 font-semibold">سمت</th>
                  <th className="p-3 font-semibold">ارزیاب</th>
                  <th className="p-3 font-semibold">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row) => {
                  const valid = rowIsValid(row, relationship);
                  const useEvaluatorSearchPicker =
                    relationship === "TOP_DOWN" ||
                    relationship === "BOTTOM_UP" ||
                    relationship === "PEER" ||
                    relationship === "INTERNAL_CUSTOMER" ||
                    relationship === "EXTERNAL_CUSTOMER";
                  const positionTitle =
                    row.evaluateePositionTitle ??
                    scopeEmployees.find(
                      (item) => item.id === row.evaluateeEmployeeId,
                    )?.orgContext?.positionTitle ??
                    "—";

                  return (
                    <tr key={row.key} className="border-t border-border">
                      <td className="p-3 align-center">
                        <span className="font-medium text-text-primary">
                          {resolveEmployeePersonName(
                            row.evaluateeEmployeeId,
                            row.evaluateeName,
                            [scopeEmployees, companyAdmins],
                          )}
                        </span>
                        {unitManagerIds.has(row.evaluateeEmployeeId) ? (
                          <span className="mt-1 block text-[10px] font-semibold text-warning">
                            مدیر واحد
                          </span>
                        ) : null}
                      </td>
                      <td className="p-3 align-center text-text-secondary">
                        {row.evaluateeDepartmentName?.trim() || "—"}
                      </td>
                      <td className="p-3 align-center text-text-secondary">
                        {positionTitle}
                      </td>
                      <td className="min-w-[11rem] p-3 align-center">
                        {row.source === "UNIT_DELEGATED" ? (
                          <EvaluatorReadOnly
                            evaluatorName={resolveEmployeePersonName(
                              row.evaluatorEmployeeId,
                              row.evaluatorName,
                              [scopeEmployees, companyAdmins, fallbackReviewers],
                            )}
                          />
                        ) : useEvaluatorSearchPicker ? (
                          startDate ? (
                            <EvaluationEvaluatorPicker
                              companyId={companyId}
                              relationship={relationship}
                              startDate={startDate}
                              row={row}
                              scopeEmployees={scopeEmployees}
                              departments={departments}
                              departmentIds={departmentIds}
                              companyAdmins={companyAdmins}
                              employeeLabel={employeeLabel}
                              topDownAllEvaluatedByUnitManager={
                                relationship === "TOP_DOWN"
                                  ? topDownAllEvaluatedByUnitManager
                                  : false
                              }
                              evaluateeIsUnitManager={unitManagerIds.has(
                                row.evaluateeEmployeeId,
                              )}
                              onSelect={(id, name) =>
                                onRowsChange((current) =>
                                  current.map((r) =>
                                    r.key === row.key
                                      ? {
                                          ...r,
                                          evaluatorEmployeeId: id,
                                          evaluatorName: name,
                                          source: "MANUAL",
                                          warningCode: id
                                            ? null
                                            : r.warningCode,
                                        }
                                      : r,
                                  ),
                                )
                              }
                            />
                          ) : (
                            <EvaluatorReadOnly
                              evaluatorName={resolveEmployeePersonName(
                                row.evaluatorEmployeeId,
                                row.evaluatorName,
                                [scopeEmployees, companyAdmins, fallbackReviewers],
                              )}
                            />
                          )
                        ) : null}
                      </td>
                      <td className="p-3 align-center">
                        <span
                          className={`inline-block rounded-full px-2 py-1 text-[11px] font-semibold ${
                            valid
                              ? "bg-success/10 text-success"
                              : "bg-warning/10 text-warning"
                          }`}
                        >
                          {valid ? "معتبر" : "ناقص"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <PaginationControls
              page={safePage}
              totalPages={totalPages}
              onPageChange={setPage}
              className="mt-3"
            />
          ) : null}
        </>
      )}
    </section>
  );
}