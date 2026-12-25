import { Check } from "lucide-react";
import { useMemo } from "react";
import type { EvaluationDepartment } from "../../evaluation/api";
import { EvaluationEmployeeSearchPicker } from "../../evaluation/EvaluationEmployeeSearchPicker";
import {
  buildDepartmentTree,
  type DepartmentNode,
} from "../../evaluation/orgDepartmentTree";
import { resolveEmployeePersonName } from "../../evaluation/employeeDisplayName";
import type { EvaluationEmployee } from "../../evaluation/api";
import type { TopDownDepartmentScope } from "../../evaluation/topDownDepartmentScope";
import {
  departmentIdsFromTopDownScopes,
  setTopDownScopeIncludeDescendants,
  syncTopDownDepartmentScopes,
} from "../../evaluation/topDownDepartmentScope";

type Props = {
  companyId: string;
  departments: EvaluationDepartment[];
  departmentScopes: TopDownDepartmentScope[];
  onDepartmentScopesChange: (scopes: TopDownDepartmentScope[]) => void;
  evaluatorEmployeeId: string;
  evaluatorDisplayName: string;
  onEvaluatorChange: (employeeId: string, displayName: string) => void;
  employeeLabel: (employee: EvaluationEmployee) => string;
};

function toggleDepartmentId(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
}

function DepartmentCheckboxNode({
  node,
  depth,
  departmentScopes,
  onToggle,
  onIncludeDescendantsChange,
}: {
  node: DepartmentNode;
  depth: number;
  departmentScopes: TopDownDepartmentScope[];
  onToggle: (id: string) => void;
  onIncludeDescendantsChange: (
    departmentId: string,
    includeDescendants: boolean,
  ) => void;
}) {
  const departmentIds = departmentIdsFromTopDownScopes(departmentScopes);
  const checked = departmentIds.includes(node.id);
  const selectedScope = departmentScopes.find(
    (scope) => scope.departmentId === node.id,
  );
  return (
    <>
      <label
        className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-primary-light/10"
        style={{ paddingRight: `${8 + depth * 14}px` }}
      >
        <input
          type="checkbox"
          className="size-4 shrink-0 rounded border-border"
          checked={checked}
          onChange={() => onToggle(node.id)}
        />
        <span className="font-medium text-text-primary">{node.name}</span>
      </label>
      {checked && node.children.length > 0 ? (
        <label
          className="flex cursor-pointer items-center gap-2 py-1 text-[11px] text-text-secondary"
          style={{ paddingRight: `${24 + depth * 14}px` }}
        >
          <input
            type="checkbox"
            className="size-3.5 shrink-0 rounded border-border"
            checked={selectedScope?.includeDescendants ?? false}
            onChange={(e) =>
              onIncludeDescendantsChange(node.id, e.currentTarget.checked)
            }
          />
          شامل زیرواحدها
        </label>
      ) : null}
      {node.children.map((child) => (
        <DepartmentCheckboxNode
          key={child.id}
          node={child}
          depth={depth + 1}
          departmentScopes={departmentScopes}
          onToggle={onToggle}
          onIncludeDescendantsChange={onIncludeDescendantsChange}
        />
      ))}
    </>
  );
}

export function EvaluationTopDownDelegatedEvaluatorPanel({
  companyId,
  departments,
  departmentScopes,
  onDepartmentScopesChange,
  evaluatorEmployeeId,
  evaluatorDisplayName,
  onEvaluatorChange,
  employeeLabel,
}: Props) {
  const tree = useMemo(
    () => buildDepartmentTree(departments),
    [departments],
  );

  const evaluatorName = evaluatorEmployeeId
    ? resolveEmployeePersonName(
        evaluatorEmployeeId,
        evaluatorDisplayName,
        [],
      ) || evaluatorDisplayName
    : "";

  const departmentIds = departmentIdsFromTopDownScopes(departmentScopes);

  const selectedDepartmentNames = useMemo(() => {
    const byId = new Map(departments.map((d) => [d.id, d.name]));
    return departmentIds
      .map((id) => byId.get(id))
      .filter(Boolean) as string[];
  }, [departmentIds, departments]);

  const resultReady =
    Boolean(evaluatorEmployeeId) && departmentScopes.length > 0;

  return (
    <div className="space-y-6">
      <fieldset className="space-y-3 rounded-xl border border-border bg-background/50 p-4">
        <legend className="px-1 text-xs font-bold text-text-primary">
          مرحله ۱ — انتخاب ارزیاب توسط مدیرعامل
        </legend>
        <p className="text-[11px] leading-5 text-text-secondary">
          یک نفر از سازمان را به‌عنوان ارزیاب ثابت برای واحدهای انتخابی تعیین
          کنید.
        </p>
        <EvaluationEmployeeSearchPicker
          companyId={companyId}
          value={evaluatorEmployeeId}
          displayName={evaluatorDisplayName}
          onSelect={onEvaluatorChange}
          placeholder="انتخاب ارزیاب…"
          searchPlaceholder="نام یا کد کارمندی…"
          employeeLabel={employeeLabel}
          className="max-w-md"
        />
      </fieldset>

      <fieldset className="space-y-3 rounded-xl border border-border bg-background/50 p-4">
        <legend className="px-1 text-xs font-bold text-text-primary">
          مرحله ۲ — انتخاب واحدهای تحت مسئولیت
        </legend>
        <p className="text-[11px] leading-5 text-text-secondary">
          برای هر واحد می‌توانید فقط همان واحد یا همراه با زیرواحدها را در
          دامنه بگذارید.
        </p>
        <div className="max-h-64 overflow-y-auto rounded-lg border border-border bg-card p-2">
          {tree.length === 0 ? (
            <p className="p-2 text-xs text-text-secondary">
              واحد سازمانی فعالی یافت نشد.
            </p>
          ) : (
            tree.map((node) => (
              <DepartmentCheckboxNode
                key={node.id}
                node={node}
                depth={0}
                departmentScopes={departmentScopes}
                onToggle={(id) => {
                  const nextIds = toggleDepartmentId(departmentIds, id);
                  onDepartmentScopesChange(
                    syncTopDownDepartmentScopes(nextIds, departmentScopes, false),
                  );
                }}
                onIncludeDescendantsChange={(departmentId, includeDescendants) => {
                  onDepartmentScopesChange(
                    setTopDownScopeIncludeDescendants(
                      departmentScopes,
                      departmentId,
                      includeDescendants,
                    ),
                  );
                }}
              />
            ))
          )}
        </div>
      </fieldset>

      <div
        className={`rounded-xl border p-4 text-xs ${
          resultReady
            ? "border-success/40 bg-success/5 text-text-primary"
            : "border-border bg-background/40 text-text-secondary"
        }`}
        role="status"
      >
        <span className="mb-1 flex items-center gap-1.5 font-bold">
          {resultReady ? (
            <Check className="size-4 text-success" aria-hidden="true" />
          ) : null}
          نتیجه
        </span>
        {resultReady ? (
          <p className="leading-6">
            <span className="font-semibold">{evaluatorName}</span> ارزیاب تمام
            کارکنان واحدهای{" "}
            <span className="font-semibold">
              {selectedDepartmentNames.join("، ")}
            </span>{" "}
            می‌شود.
          </p>
        ) : (
          <p className="leading-6">
            پس از انتخاب ارزیاب و حداقل یک واحد، خلاصهٔ تخصیص اینجا نمایش داده
            می‌شود.
          </p>
        )}
      </div>
    </div>
  );
}