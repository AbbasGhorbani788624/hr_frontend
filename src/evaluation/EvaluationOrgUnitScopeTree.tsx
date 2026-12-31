import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  ChevronDown,
  GitBranch,
  LoaderCircle,
  UserRound,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { fetchAllActiveEmployeeIdsInDepartment } from "./evaluationDepartmentMembers";
import { Button } from "../components/ui/Button";
import {
  listAllEvaluationEmployees,
  type EvaluationDepartment,
  type EvaluationEmployee,
  type EvaluationRelationship,
} from "./api";
import { departmentManagerLabel } from "./departmentManagerUtils";
import { sortEmployeesByManagerHierarchy } from "./evaluationEmployeeOrder";
import { toFarsiNumber } from "../utils/TofarsiNumber";
import {
  ORG_SCOPE_SCROLL_CLASS,
  ORG_SCOPE_COMPOSE_SCROLL_CLASS,
  buildDepartmentTree,
  collectDepartmentIds,
  departmentMatchesSearch,
  filterDepartmentTreeBySearch,
  findDepartmentAncestorPath,
  findDepartmentSubtree,
  type DepartmentNode,
} from "./orgDepartmentTree";
import { EvaluationScopeUnitMembersDrawer } from "./EvaluationScopeUnitMembersDrawer";
import type { ScopeSearchNavigateTarget } from "./EvaluationScopeUnifiedSearchBar";
import type { TopDownDepartmentScope } from "./topDownDepartmentScope";
import { PaginationControls } from "../components/ui/PaginationControls";

const EMPLOYEE_PAGE_SIZE = 100;

function toggleId(values: string[], value: string) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function employeeLabel(employee: EvaluationEmployee) {
  const name = `${employee.person.firstName} ${employee.person.lastName}`.trim();
  return employee.employeeCode
    ? `${name} (${toFarsiNumber(employee.employeeCode)})`
    : name;
}

export type EvaluationOrgUnitScopeTreeProps = {
  companyId: string;
  departments: EvaluationDepartment[];
  departmentIds: string[];
  onDepartmentIdsChange: (ids: string[]) => void;
  employeeIds: string[];
  onEmployeeIdsChange: (ids: string[]) => void;
  relationship: EvaluationRelationship;
  /** نمایش فقط زیردرخت این واحد (مثلاً واحد فروش) */
  subtreeRootId?: string | null;
  /** فقط انتخاب افراد، بدون تیک کل واحد */
  hideDepartmentCheckboxes?: boolean;
  /** یک نفر (ارزیاب از فروش) */
  singleEmployee?: boolean;
  showSelectAllDepartments?: boolean;
  personRoleLabel?: string;
  /** با تیک واحد، همهٔ اعضای همان واحد هم انتخاب می‌شوند */
  selectMembersWithDepartment?: boolean;
  /** افراد حذف‌شده از انتخاب ارزیابی‌شونده (مثلاً مدیرعامل در TOP_DOWN) */
  excludeEmployeeIds?: readonly string[];
  topDownDepartmentScopes?: TopDownDepartmentScope[];
  onTopDownDepartmentIncludeDescendantsChange?: (
    departmentId: string,
    includeDescendants: boolean,
  ) => void;
  /** ویزارد دوره — classic همان UI درخت قبلی با اسکرول بلندتر */
  layout?: "default" | "compose";
  composeVariant?: "classic" | "compact";
  filterTreeBySearch?: boolean;
  departmentSearch?: string;
  searchNavigateTarget?: ScopeSearchNavigateTarget | null;
  onSearchNavigateComplete?: () => void;
  membersDrawerDepartmentId?: string | null;
  onMembersDrawerDepartmentIdChange?: (departmentId: string | null) => void;
  scrollContainerRef?: RefObject<HTMLDivElement | null>;
  registerDepartmentActions?: (actions: {
    removeDepartment: (departmentId: string) => Promise<void>;
    removeEmployee: (employeeId: string) => void;
  }) => void;
};

export function EvaluationOrgUnitScopeTree({
  companyId,
  departments,
  departmentIds,
  onDepartmentIdsChange,
  employeeIds,
  onEmployeeIdsChange,
  relationship,
  subtreeRootId,
  hideDepartmentCheckboxes = false,
  singleEmployee = false,
  showSelectAllDepartments = true,
  personRoleLabel = "ارزیابی‌شونده",
  selectMembersWithDepartment = true,
  excludeEmployeeIds = [],
  topDownDepartmentScopes = [],
  onTopDownDepartmentIncludeDescendantsChange,
  layout = "default",
  composeVariant = "classic",
  filterTreeBySearch = false,
  departmentSearch = "",
  searchNavigateTarget = null,
  onSearchNavigateComplete,
  membersDrawerDepartmentId = null,
  onMembersDrawerDepartmentIdChange,
  scrollContainerRef,
  registerDepartmentActions,
}: EvaluationOrgUnitScopeTreeProps) {
  const isComposeShell = layout === "compose";
  const isCompactRows = isComposeShell && composeVariant === "compact";
  const excludedEmployeeIdSet = useMemo(
    () => new Set(excludeEmployeeIds),
    [excludeEmployeeIds],
  );
  const withoutExcluded = useCallback(
    (ids: string[]) =>
      excludedEmployeeIdSet.size === 0
        ? ids
        : ids.filter((id) => !excludedEmployeeIdSet.has(id)),
    [excludedEmployeeIdSet],
  );
  const deptMemberBindingsRef = useRef<Map<string, string[]>>(new Map());
  const [bindingVersion, setBindingVersion] = useState(0);
  const [selectingAllDepartments, setSelectingAllDepartments] = useState(false);

  const recomputeEmployeeIdsFromBindings = useCallback(() => {
    const merged = new Set<string>();
    for (const ids of deptMemberBindingsRef.current.values()) {
      for (const id of ids) {
        merged.add(id);
      }
    }
    return [...merged];
  }, []);

  const toggleMemberInDepartment = useCallback(
    (departmentId: string, employeeId: string) => {
      if (singleEmployee) {
        onEmployeeIdsChange(
          employeeIds.includes(employeeId) ? [] : [employeeId],
        );
        return;
      }
      if (departmentIds.includes(departmentId)) {
        const binding = deptMemberBindingsRef.current.get(departmentId) ?? [];
        deptMemberBindingsRef.current.delete(departmentId);
        setBindingVersion((v) => v + 1);
        onDepartmentIdsChange(
          departmentIds.filter((id) => id !== departmentId),
        );
        const withoutDeptBinding = employeeIds.filter(
          (id) => !binding.includes(id),
        );
        const remainingFromDept = binding.filter((id) => id !== employeeId);
        onEmployeeIdsChange(
          withoutExcluded([
            ...new Set([...withoutDeptBinding, ...remainingFromDept]),
          ]),
        );
        return;
      }
      onEmployeeIdsChange(
        withoutExcluded(toggleId(employeeIds, employeeId)),
      );
    },
    [
      departmentIds,
      employeeIds,
      onDepartmentIdsChange,
      onEmployeeIdsChange,
      singleEmployee,
      withoutExcluded,
    ],
  );

  const toggleDepartmentWithMembers = useCallback(
    async (departmentId: string, selected: boolean) => {
      if (!selectMembersWithDepartment || hideDepartmentCheckboxes) {
        onDepartmentIdsChange(toggleId(departmentIds, departmentId));
        return;
      }
      if (selected) {
        const memberIds = withoutExcluded(
          await fetchAllActiveEmployeeIdsInDepartment(companyId, departmentId),
        );
        deptMemberBindingsRef.current.set(departmentId, memberIds);
        setBindingVersion((v) => v + 1);
        onDepartmentIdsChange([...new Set([...departmentIds, departmentId])]);
        const boundUnion = new Set(recomputeEmployeeIdsFromBindings());
        for (const id of employeeIds) {
          boundUnion.add(id);
        }
        onEmployeeIdsChange([...boundUnion]);
      } else {
        deptMemberBindingsRef.current.delete(departmentId);
        setBindingVersion((v) => v + 1);
        onDepartmentIdsChange(departmentIds.filter((id) => id !== departmentId));
        const boundIds = new Set(recomputeEmployeeIdsFromBindings());
        onEmployeeIdsChange(employeeIds.filter((id) => boundIds.has(id)));
      }
    },
    [
      companyId,
      departmentIds,
      employeeIds,
      hideDepartmentCheckboxes,
      onDepartmentIdsChange,
      onEmployeeIdsChange,
      recomputeEmployeeIdsFromBindings,
      selectMembersWithDepartment,
      withoutExcluded,
    ],
  );

  const removeEmployeeFromScope = useCallback(
    (employeeId: string) => {
      for (const deptId of departmentIds) {
        const binding = deptMemberBindingsRef.current.get(deptId);
        if (binding?.includes(employeeId)) {
          toggleMemberInDepartment(deptId, employeeId);
          return;
        }
      }
      onEmployeeIdsChange(employeeIds.filter((id) => id !== employeeId));
    },
    [
      departmentIds,
      employeeIds,
      onEmployeeIdsChange,
      toggleMemberInDepartment,
    ],
  );

  useEffect(() => {
    registerDepartmentActions?.({
      removeDepartment: (departmentId) =>
        toggleDepartmentWithMembers(departmentId, false),
      removeEmployee: removeEmployeeFromScope,
    });
  }, [
    registerDepartmentActions,
    removeEmployeeFromScope,
    toggleDepartmentWithMembers,
  ]);

  void bindingVersion;

  const normalizedDepartmentSearch = departmentSearch.trim().toLowerCase();

  const visibleRoots = useMemo(() => {
    let roots = buildDepartmentTree(departments);
    if (subtreeRootId) {
      const subtree = findDepartmentSubtree(roots, subtreeRootId);
      roots = subtree ? [subtree] : [];
    }
    if (isComposeShell && filterTreeBySearch && normalizedDepartmentSearch) {
      roots = filterDepartmentTreeBySearch(roots, normalizedDepartmentSearch);
    }
    return roots;
  }, [
    departments,
    subtreeRootId,
    isComposeShell,
    filterTreeBySearch,
    normalizedDepartmentSearch,
  ]);

  const forceExpandSubtreeIds = useMemo(() => {
    const ids = new Set<string>();
    if (searchNavigateTarget?.departmentId) {
      const path = findDepartmentAncestorPath(
        departments,
        searchNavigateTarget.departmentId,
      );
      path?.forEach((id) => ids.add(id));
    }
    if (
      isCompactRows &&
      filterTreeBySearch &&
      normalizedDepartmentSearch
    ) {
      for (const department of departments) {
        if (departmentMatchesSearch(department, normalizedDepartmentSearch)) {
          const path = findDepartmentAncestorPath(departments, department.id);
          path?.forEach((id) => ids.add(id));
        }
      }
    }
    return ids;
  }, [
    departments,
    filterTreeBySearch,
    isCompactRows,
    normalizedDepartmentSearch,
    searchNavigateTarget?.departmentId,
  ]);

  const drawerDepartment =
    departments.find((item) => item.id === membersDrawerDepartmentId) ?? null;

  const allVisibleDepartmentIds = useMemo(
    () => collectDepartmentIds(visibleRoots),
    [visibleRoots],
  );

  const selectAllDepartments = async () => {
    if (allVisibleDepartmentIds.length === 0) {
      return;
    }
    if (!selectMembersWithDepartment || hideDepartmentCheckboxes) {
      onDepartmentIdsChange(allVisibleDepartmentIds);
      return;
    }
    setSelectingAllDepartments(true);
    try {
      const memberResults = await Promise.all(
        allVisibleDepartmentIds.map(async (departmentId) => ({
          departmentId,
          memberIds: withoutExcluded(
            await fetchAllActiveEmployeeIdsInDepartment(
              companyId,
              departmentId,
            ),
          ),
        })),
      );
      deptMemberBindingsRef.current.clear();
      const mergedEmployeeIds = new Set<string>(employeeIds);
      for (const { departmentId, memberIds } of memberResults) {
        deptMemberBindingsRef.current.set(departmentId, memberIds);
        for (const memberId of memberIds) {
          mergedEmployeeIds.add(memberId);
        }
      }
      setBindingVersion((v) => v + 1);
      onDepartmentIdsChange([...allVisibleDepartmentIds]);
      onEmployeeIdsChange(withoutExcluded([...mergedEmployeeIds]));
    } finally {
      setSelectingAllDepartments(false);
    }
  };

  const clearDepartments = () => {
    deptMemberBindingsRef.current.clear();
    setBindingVersion((v) => v + 1);
    onDepartmentIdsChange([]);
    onEmployeeIdsChange([]);
  };

  if (departments.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-text-secondary">
        واحد فعالی برای انتخاب وجود ندارد.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {!isComposeShell ? (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/15 bg-gradient-to-l from-primary-light/10 to-transparent p-3">
        <p className="flex items-start gap-2 text-xs leading-6 text-text-secondary">
          <GitBranch className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span>
            واحدها را در درخت زیر تیک بزنید؛ با انتخاب هر واحد،{" "}
            <strong className="font-semibold text-text-primary">
              همهٔ اعضای همان واحد
            </strong>{" "}
            به‌صورت خودکار انتخاب می‌شوند. خطوط عمودی، رابطهٔ زیرمجموعه را نشان
            می‌دهند.
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          {showSelectAllDepartments && !hideDepartmentCheckboxes ? (
            <>
              <Button
                type="button"
                disabled={selectingAllDepartments}
                onClick={() => {
                  void selectAllDepartments();
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-text-secondary disabled:opacity-50"
              >
                {selectingAllDepartments ? (
                  <LoaderCircle
                    className="size-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                انتخاب همهٔ واحدها
              </Button>
              <Button
                type="button"
                onClick={clearDepartments}
                className="h-9 rounded-lg border border-border px-3 text-xs font-semibold text-text-secondary"
              >
                پاک کردن واحدها
              </Button>
            </>
          ) : null}
        </div>
      </div>
      ) : (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {showSelectAllDepartments && !hideDepartmentCheckboxes ? (
            <>
              <Button
                type="button"
                disabled={selectingAllDepartments}
                onClick={() => {
                  void selectAllDepartments();
                }}
                className="h-8 rounded-lg border border-border px-2.5 text-[11px] font-semibold text-text-secondary disabled:opacity-50"
              >
                انتخاب همه
              </Button>
              <Button
                type="button"
                onClick={clearDepartments}
                className="h-8 rounded-lg border border-border px-2.5 text-[11px] font-semibold text-text-secondary"
              >
                پاک کردن
              </Button>
            </>
          ) : null}
        </div>
      )}
      <div
        ref={scrollContainerRef as RefObject<HTMLDivElement>}
        className={`rounded-xl border border-border bg-background/40 p-2 ${
          isComposeShell
            ? ORG_SCOPE_COMPOSE_SCROLL_CLASS
            : ORG_SCOPE_SCROLL_CLASS
        }`}
        role="tree"
        aria-label="واحدهای سازمانی"
      >
        {visibleRoots.map((department, index) => (
          <DepartmentScopeTreeRow
            key={department.id}
            companyId={companyId}
            department={department}
            departments={departments}
            relationship={relationship}
            depth={0}
            isLastSibling={index === visibleRoots.length - 1}
            departmentIds={departmentIds}
            onToggleDepartment={toggleDepartmentWithMembers}
            employeeIds={employeeIds}
            onToggleMember={toggleMemberInDepartment}
            hideDepartmentCheckboxes={hideDepartmentCheckboxes}
            singleEmployee={singleEmployee}
            personRoleLabel={personRoleLabel}
            selectMembersWithDepartment={selectMembersWithDepartment}
            excludeEmployeeIds={excludeEmployeeIds}
            topDownDepartmentScopes={topDownDepartmentScopes}
            onTopDownDepartmentIncludeDescendantsChange={
              onTopDownDepartmentIncludeDescendantsChange
            }
            layout={layout}
            composeVariant={composeVariant}
            forceExpandSubtreeIds={forceExpandSubtreeIds}
            searchNavigateTarget={searchNavigateTarget}
            onSearchNavigateComplete={onSearchNavigateComplete}
            onOpenMembersDrawer={onMembersDrawerDepartmentIdChange}
          />
        ))}
      </div>
      {isCompactRows ? (
        <EvaluationScopeUnitMembersDrawer
          open={Boolean(membersDrawerDepartmentId)}
          onClose={() => onMembersDrawerDepartmentIdChange?.(null)}
          companyId={companyId}
          department={drawerDepartment}
          departments={departments}
          relationship={relationship}
          employeeIds={employeeIds}
          departmentIds={departmentIds}
          personRoleLabel={personRoleLabel}
          excludeEmployeeIds={excludeEmployeeIds}
          onToggleMember={toggleMemberInDepartment}
        />
      ) : null}
    </div>
  );
}

function DepartmentScopeTreeRow({
  companyId,
  department,
  departments,
  relationship,
  depth,
  isLastSibling,
  departmentIds,
  onToggleDepartment,
  employeeIds,
  onToggleMember,
  hideDepartmentCheckboxes,
  singleEmployee,
  personRoleLabel,
  selectMembersWithDepartment,
  excludeEmployeeIds,
  topDownDepartmentScopes,
  onTopDownDepartmentIncludeDescendantsChange,
  layout = "default",
  composeVariant = "classic",
  forceExpandSubtreeIds,
  searchNavigateTarget = null,
  onSearchNavigateComplete,
  onOpenMembersDrawer,
}: {
  companyId: string;
  department: DepartmentNode;
  departments: EvaluationDepartment[];
  relationship: EvaluationRelationship;
  depth: number;
  isLastSibling: boolean;
  departmentIds: string[];
  onToggleDepartment: (departmentId: string, selected: boolean) => Promise<void>;
  employeeIds: string[];
  onToggleMember: (departmentId: string, employeeId: string) => void;
  hideDepartmentCheckboxes: boolean;
  singleEmployee: boolean;
  personRoleLabel: string;
  selectMembersWithDepartment: boolean;
  excludeEmployeeIds: readonly string[];
  topDownDepartmentScopes: TopDownDepartmentScope[];
  onTopDownDepartmentIncludeDescendantsChange?: (
    departmentId: string,
    includeDescendants: boolean,
  ) => void;
  layout?: "default" | "compose";
  composeVariant?: "classic" | "compact";
  forceExpandSubtreeIds?: Set<string>;
  searchNavigateTarget?: ScopeSearchNavigateTarget | null;
  onSearchNavigateComplete?: () => void;
  onOpenMembersDrawer?: (departmentId: string | null) => void;
}) {
  const isCompactRows = layout === "compose" && composeVariant === "compact";
  const rowRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [subtreeExpanded, setSubtreeExpanded] = useState(false);
  const [memberPage, setMemberPage] = useState(1);
  const [togglingUnit, setTogglingUnit] = useState(false);
  const unitSelected = departmentIds.includes(department.id);
  const isNavigateHere =
    searchNavigateTarget?.departmentId === department.id;

  const subtreeOpen =
    subtreeExpanded ||
    Boolean(forceExpandSubtreeIds?.has(department.id)) ||
    !isCompactRows;

  const membersQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "unit-members",
      department.id,
    ],
    enabled:
      !isCompactRows &&
      (expanded || unitSelected || isNavigateHere) &&
      Boolean(companyId),
    queryFn: () =>
      listAllEvaluationEmployees(companyId, "", department.id),
  });

  useEffect(() => {
    if (!isNavigateHere || !searchNavigateTarget) {
      return;
    }
    if (searchNavigateTarget.employeeId) {
      setExpanded(true);
    }
    const timer = window.setTimeout(() => {
      rowRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (searchNavigateTarget.employeeId) {
        document
          .getElementById(`scope-emp-row-${searchNavigateTarget.employeeId}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      onSearchNavigateComplete?.();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isNavigateHere, onSearchNavigateComplete, searchNavigateTarget]);

  const pagination = membersQuery.data?.pagination;
  const excluded = useMemo(
    () => new Set(excludeEmployeeIds),
    [excludeEmployeeIds],
  );
  const sortedMembers = useMemo(
    () =>
      sortEmployeesByManagerHierarchy(
        (membersQuery.data?.data ?? []).filter(
          (employee) =>
            employee.employmentStatus === "ACTIVE" &&
            !excluded.has(employee.id),
        ),
      ),
    [membersQuery.data?.data, excluded],
  );
  const totalMemberPages = Math.max(
    1,
    Math.ceil(sortedMembers.length / EMPLOYEE_PAGE_SIZE),
  );
  const safeMemberPage = Math.min(memberPage, totalMemberPages);
  const members = sortedMembers.slice(
    (safeMemberPage - 1) * EMPLOYEE_PAGE_SIZE,
    safeMemberPage * EMPLOYEE_PAGE_SIZE,
  );

  const toggleEmployee = (employeeId: string) => {
    if (excluded.has(employeeId)) {
      return;
    }
    onToggleMember(department.id, employeeId);
  };

  const hasChildren = department.children.length > 0;

  return (
    <div
      ref={rowRef}
      id={`scope-dept-row-${department.id}`}
      className={`relative ${depth > 0 ? "mr-4 border-r-2 border-primary/25 pr-3" : ""} ${
        !isLastSibling && depth > 0 ? "pb-2" : isCompactRows ? "pb-0.5" : "pb-1"
      }`}
    >
      <div
        className={`relative flex items-center gap-2 rounded-xl border px-3 py-2.5 shadow-sm transition ${
          isCompactRows ? "!gap-1.5 !rounded-lg !px-2 !py-1 !shadow-none" : ""
        } ${
          unitSelected
            ? "border-primary/50 bg-surface-selected ring-1 ring-primary/20"
            : "border-border/80 bg-surface hover:border-primary/30"
        } ${
          isNavigateHere && !searchNavigateTarget?.employeeId
            ? "ring-2 ring-primary/50"
            : ""
        }`}
      >
        {depth > 0 ? (
          <span
            className="absolute -right-[13px] top-1/2 h-0.5 w-3 bg-primary/30"
            aria-hidden
          />
        ) : null}
        {!hideDepartmentCheckboxes ? (
          <input
            type="checkbox"
            checked={unitSelected}
            disabled={togglingUnit}
            onChange={async () => {
              setTogglingUnit(true);
              try {
                await onToggleDepartment(department.id, !unitSelected);
                if (!unitSelected) {
                  setExpanded(true);
                }
              } finally {
                setTogglingUnit(false);
              }
            }}
            aria-label={`انتخاب کل واحد ${department.name}`}
            className="size-4 shrink-0 accent-primary"
          />
        ) : null}
        <Building2
          className={`size-4 shrink-0 ${unitSelected ? "text-primary" : "text-text-secondary"}`}
          aria-hidden
        />
        {hasChildren && isCompactRows ? (
          <button
            type="button"
            aria-expanded={subtreeOpen}
            aria-label={subtreeOpen ? "جمع کردن زیرواحدها" : "نمایش زیرواحدها"}
            onClick={() => setSubtreeExpanded((current) => !current)}
            className="shrink-0 rounded p-0.5 text-text-secondary hover:bg-surface-hover"
          >
            <ChevronDown
              className={`size-3.5 transition-transform ${subtreeOpen ? "rotate-180" : "-rotate-90"}`}
              aria-hidden
            />
          </button>
        ) : null}
        <button
          type="button"
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-center gap-2 text-right"
          onClick={() => {
            if (isCompactRows) {
              onOpenMembersDrawer?.(department.id);
              return;
            }
            setExpanded((current) => !current);
            setMemberPage(1);
          }}
        >
          {!isCompactRows ? (
            <ChevronDown
              className={`size-4 shrink-0 text-text-secondary transition-transform ${expanded ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          ) : null}
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold text-text-primary">
              {department.name}
            </span>
            {!isCompactRows ? (
              <span className="mt-0.5 block text-[10px] text-text-secondary">
                {departmentManagerLabel(department, departments)}
              </span>
            ) : null}
          </span>
        </button>
        {isCompactRows ? (
          <button
            type="button"
            className="shrink-0 text-[10px] font-semibold text-primary hover:underline"
            onClick={() => onOpenMembersDrawer?.(department.id)}
          >
            اعضا
          </button>
        ) : null}
      </div>

      {relationship === "TOP_DOWN" &&
      !isCompactRows &&
      unitSelected &&
      department.children.length > 0 &&
      onTopDownDepartmentIncludeDescendantsChange ? (
        <label className="mr-8 mt-1 flex cursor-pointer items-center gap-2 text-[11px] text-text-secondary">
          <input
            type="checkbox"
            className="size-3.5 shrink-0 rounded border-border"
            checked={
              topDownDepartmentScopes.find(
                (scope) => scope.departmentId === department.id,
              )?.includeDescendants ?? false
            }
            onChange={(e) =>
              onTopDownDepartmentIncludeDescendantsChange(
                department.id,
                e.currentTarget.checked,
              )
            }
          />
          شامل زیرواحدها
        </label>
      ) : null}

      {!isCompactRows &&
      (expanded || unitSelected || isNavigateHere) &&
      selectMembersWithDepartment ? (
        <div className="mr-1 mt-2 space-y-1 rounded-lg border border-dashed border-primary/20 bg-background/60 p-2">
          {membersQuery.isLoading ? (
            <p className="flex items-center gap-2 py-2 text-[11px] text-text-secondary">
              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
              در حال بارگذاری افراد…
            </p>
          ) : members.length === 0 ? (
            <p className="py-2 text-[11px] text-text-secondary">
              کارمند فعالی در این واحد نیست.
            </p>
          ) : (
            members.map((employee) => (
              <label
                key={employee.id}
                id={`scope-emp-row-${employee.id}`}
                className={`flex cursor-pointer items-start gap-2 rounded-lg bg-background/80 px-2 py-1.5 ${
                  searchNavigateTarget?.employeeId === employee.id
                    ? "ring-2 ring-primary/45"
                    : ""
                }`}
              >
                <input
                  type={singleEmployee ? "radio" : "checkbox"}
                  name={singleEmployee ? "scope-single-evaluator" : undefined}
                  checked={employeeIds.includes(employee.id)}
                  onChange={() => toggleEmployee(employee.id)}
                  className="mt-0.5 size-4 accent-primary"
                />
                <span className="min-w-0 text-[11px]">
                  <span className="flex items-center gap-1 font-semibold text-text-primary">
                    <UserRound className="size-3 text-primary" aria-hidden="true" />
                    {employeeLabel(employee)}
                  </span>
                  <span className="mt-0.5 block leading-5 text-text-secondary">
                    {personRoleLabel}
                    {relationship === "TOP_DOWN"
                      ? ` · ارزیاب پیشنهادی: ${employee.orgContext?.directManagerName ?? "تعیین دستی"}`
                      : ""}
                  </span>
                </span>
              </label>
            ))
          )}
          {pagination && totalMemberPages > 1 ? (
            <PaginationControls
              page={safeMemberPage}
              totalPages={totalMemberPages}
              onPageChange={setMemberPage}
              className="pt-1"
            />
          ) : null}
        </div>
      ) : null}

      {hasChildren && (isCompactRows ? subtreeOpen : true) ? (
        <div className={isCompactRows ? "mt-0.5 space-y-0.5" : "mt-2 space-y-1"}>
          {department.children.map((child, childIndex) => (
            <DepartmentScopeTreeRow
              key={child.id}
              companyId={companyId}
              department={child}
              departments={departments}
              relationship={relationship}
              depth={depth + 1}
              isLastSibling={childIndex === department.children.length - 1}
              departmentIds={departmentIds}
              onToggleDepartment={onToggleDepartment}
              employeeIds={employeeIds}
              onToggleMember={onToggleMember}
              hideDepartmentCheckboxes={hideDepartmentCheckboxes}
              singleEmployee={singleEmployee}
              personRoleLabel={personRoleLabel}
              selectMembersWithDepartment={selectMembersWithDepartment}
              excludeEmployeeIds={excludeEmployeeIds}
              topDownDepartmentScopes={topDownDepartmentScopes}
              onTopDownDepartmentIncludeDescendantsChange={
                onTopDownDepartmentIncludeDescendantsChange
              }
              layout={layout}
              composeVariant={composeVariant}
              forceExpandSubtreeIds={forceExpandSubtreeIds}
              searchNavigateTarget={searchNavigateTarget}
              onSearchNavigateComplete={onSearchNavigateComplete}
              onOpenMembersDrawer={onOpenMembersDrawer}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}