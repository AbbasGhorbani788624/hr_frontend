import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  ChevronDown,
  LoaderCircle,
  Plus,
  Store,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import {
  deleteEvaluationAssignment,
  listEvaluationDepartments,
  listEvaluationEmployees,
  previewEvaluationParticipants,
  syncEvaluationParticipants,
  type EvaluationAssignmentSource,
  type EvaluationDepartment,
  type EvaluationEmployee,
  type EvaluationEmployeePage,
  type EvaluationParticipantSelection,
  type EvaluationRelationship,
} from "./api";
import { getEvaluationErrorMessage } from "./evaluationErrorCopy";
import { toFarsiNumber } from "../utils/TofarsiNumber";

const fieldClassName =
  "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

const relationshipOptions: {
  value: EvaluationRelationship;
  title: string;
  description: string;
  icon: typeof Users;
}[] = [
  {
    value: "TOP_DOWN",
    title: "از بالا به پایین",
    description: "مدیر بر پایهٔ رابطهٔ گزارش‌دهی سازمانی پیشنهاد می‌شود.",
    icon: ArrowDown,
  },
  {
    value: "BOTTOM_UP",
    title: "از پایین به بالا",
    description: "گزارش‌دهندگان مستقیم، مدیران انتخاب‌شده را ارزیابی می‌کنند.",
    icon: ArrowUp,
  },
  {
    value: "PEER",
    title: "همکار به همکار",
    description: "یک یا چند همکار برای هر فرد انتخاب می‌شوند.",
    icon: Users,
  },
  {
    value: "INTERNAL_CUSTOMER",
    title: "مشتری داخلی",
    description: "ارزیاب باید از واحد سازمانی دیگری باشد.",
    icon: Building2,
  },
  {
    value: "EXTERNAL_CUSTOMER",
    title: "مشتری خارجی",
    description: "مشتری بیرونی، کارکنان واحد فروش را ارزیابی می‌کند.",
    icon: Store,
  },
];

type AssignmentRow = {
  key: string;
  evaluateeEmployeeId: string;
  evaluateeName: string;
  evaluatorEmployeeId: string;
  evaluatorName: string;
  source: EvaluationAssignmentSource;
  warningCode: string | null;
  externalDisplayName: string;
  externalEmail: string;
  externalOrganization: string;
  externalPhone: string;
};

type InitialSelection = EvaluationParticipantSelection & {
  evaluatorEmployeeId?: string;
  evaluatorName?: string;
  externalContact?: {
    displayName: string;
    email: string;
    organization?: string;
    phone?: string;
  };
};

export function EvaluationAssignmentWizard({
  companyId,
  cycleId,
  canEdit,
  initialSelection,
  onCommitted,
}: {
  companyId: string;
  cycleId: string;
  canEdit: boolean;
  initialSelection?: InitialSelection | null;
  onCommitted: () => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [relationship, setRelationship] = useState<EvaluationRelationship>(
    initialSelection?.relationship ?? "TOP_DOWN",
  );
  const [departmentIds, setDepartmentIds] = useState<string[]>(
    initialSelection?.departmentIds ?? [],
  );
  const [employeeIds, setEmployeeIds] = useState<string[]>(
    initialSelection?.employeeIds ?? [],
  );
  const [includeDescendants, setIncludeDescendants] = useState(true);
  const [targetSearch, setTargetSearch] = useState("");
  const [targetPage, setTargetPage] = useState(1);
  const [rowPage, setRowPage] = useState(1);
  const [reviewerSearch, setReviewerSearch] = useState("");
  const [reviewerPage, setReviewerPage] = useState(1);
  const [reviewerDepartmentFilter, setReviewerDepartmentFilter] = useState("");
  const [rows, setRows] = useState<AssignmentRow[]>([]);
  const [selectedEvaluatees, setSelectedEvaluatees] = useState<string[]>([]);
  const [bulkEvaluatorId, setBulkEvaluatorId] = useState("");
  const [bulkEvaluatorName, setBulkEvaluatorName] = useState("");
  const [seedSelection, setSeedSelection] = useState(initialSelection);

  const departmentsQuery = useQuery({
    queryKey: ["evaluation", companyId, "departments"],
    enabled: Boolean(companyId),
    queryFn: () => listEvaluationDepartments(companyId),
  });
  const departments = departmentsQuery.data ?? [];
  const salesDepartmentId = departments.find((department) => department.isSalesUnit)
    ?.id;
  const salesDepartmentIds = useMemo(
    () =>
      salesDepartmentId
        ? getDepartmentSubtreeIds(departments, salesDepartmentId)
        : [],
    [departments, salesDepartmentId],
  );
  const employeeTargetsQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "wizard-targets",
      relationship,
      salesDepartmentIds,
      targetPage,
      targetSearch,
    ],
    enabled: Boolean(
      companyId &&
        (relationship !== "EXTERNAL_CUSTOMER" || salesDepartmentId),
    ),
    queryFn: () =>
      listEvaluationEmployees(
        companyId,
        targetPage,
        targetSearch.trim(),
        relationship === "EXTERNAL_CUSTOMER"
          ? salesDepartmentIds
          : undefined,
      ),
  });
  const reviewerQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "wizard-reviewers",
      reviewerPage,
      reviewerSearch,
    ],
    enabled: Boolean(companyId && step >= 2),
    queryFn: () =>
      listEvaluationEmployees(companyId, reviewerPage, reviewerSearch.trim()),
  });
  const targetEmployees = useMemo(
    () =>
      (employeeTargetsQuery.data?.data ?? []).filter(
        (employee) => employee.employmentStatus === "ACTIVE",
      ),
    [employeeTargetsQuery.data],
  );
  const reviewerEmployees = useMemo(
    () =>
      (reviewerQuery.data?.data ?? []).filter(
        (employee) =>
          employee.employmentStatus === "ACTIVE" &&
          (!reviewerDepartmentFilter ||
            employee.orgContext?.workDepartmentName === reviewerDepartmentFilter),
      ),
    [reviewerQuery.data, reviewerDepartmentFilter],
  );

  const previewMutation = useMutation({
    mutationFn: () =>
      previewEvaluationParticipants(companyId, cycleId, {
        relationship,
        departmentIds:
          relationship === "EXTERNAL_CUSTOMER" ? [] : departmentIds,
        employeeIds,
        includeDescendants,
      }),
    onSuccess: (preview) => {
      const selectedEvaluator = seedSelection?.evaluatorEmployeeId;
      const externalContact = seedSelection?.externalContact;
      setRows(
        preview.assignments.map((proposal, index) => {
          const applyInternalSelection =
            selectedEvaluator &&
            ["PEER", "INTERNAL_CUSTOMER"].includes(relationship) &&
            selectedEvaluator !== proposal.evaluateeEmployeeId;
          return {
            key: `${proposal.evaluateeEmployeeId}:${index}:${Date.now()}`,
            evaluateeEmployeeId: proposal.evaluateeEmployeeId,
            evaluateeName:
              proposal.evaluatee?.name ??
              proposal.evaluateeEmployeeId.slice(0, 8),
            evaluatorEmployeeId: applyInternalSelection
              ? selectedEvaluator
              : (proposal.evaluatorEmployeeId ?? ""),
            evaluatorName:
              applyInternalSelection
                ? (seedSelection?.evaluatorName ?? selectedEvaluator.slice(0, 8))
                : (proposal.evaluator?.name ?? ""),
            source: applyInternalSelection ? "MANUAL" : proposal.source,
            warningCode:
              applyInternalSelection ? null : proposal.warningCode,
            externalDisplayName: externalContact?.displayName ?? "",
            externalEmail: externalContact?.email ?? "",
            externalOrganization: externalContact?.organization ?? "",
            externalPhone: externalContact?.phone ?? "",
          };
        }),
      );
      setStep(2);
      setRowPage(1);
      setSelectedEvaluatees([]);
      setSeedSelection(null);
    },
    onError: (error) =>
      toast.error(
        getEvaluationErrorMessage(error, "پیش‌نمایش تخصیص‌ها انجام نشد."),
      ),
  });

  const commitMutation = useMutation({
    mutationFn: () =>
      syncEvaluationParticipants(companyId, cycleId, {
        relationship,
        assignments: rows.map((row) => ({
          evaluateeEmployeeId: row.evaluateeEmployeeId,
          source: row.source,
          ...(relationship === "EXTERNAL_CUSTOMER"
            ? {
                externalContact: {
                  displayName: row.externalDisplayName.trim(),
                  email: row.externalEmail.trim(),
                  organization: row.externalOrganization.trim() || undefined,
                  phone: row.externalPhone.trim() || undefined,
                },
              }
            : { evaluatorEmployeeId: row.evaluatorEmployeeId }),
        })),
      }),
    onSuccess: async (result) => {
      toast.success(
        `${toFarsiNumber(String(result.addedCount))} تخصیص ثبت شد؛ ${toFarsiNumber(String(result.skippedExistingCount))} مورد تکراری از ثبت دوباره صرف‌نظر شد.`,
      );
      await Promise.all([
        onCommitted(),
        queryClient.invalidateQueries({
          queryKey: ["evaluation", companyId, "cycles", cycleId, "assignments"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["evaluation", companyId, "cycles", cycleId, "readiness"],
        }),
      ]);
      setStep(1);
      setRows([]);
      setSeedSelection(null);
    },
    onError: (error) =>
      toast.error(
        getEvaluationErrorMessage(
          error,
          "ثبت تخصیص‌ها انجام نشد؛ پیش‌نویس شما حفظ شده است.",
        ),
      ),
  });

  const targetCount = new Set(rows.map((row) => row.evaluateeEmployeeId)).size;
  const rowPageSize = 50;
  const rowTotalPages = Math.max(1, Math.ceil(rows.length / rowPageSize));
  const visibleRowPage = Math.min(rowPage, rowTotalPages);
  const visibleRows = rows.slice(
    (visibleRowPage - 1) * rowPageSize,
    visibleRowPage * rowPageSize,
  );
  const uniqueEvaluatorCount =
    relationship === "EXTERNAL_CUSTOMER"
      ? new Set(
          rows
            .filter((row) => row.externalEmail.trim())
            .map((row) => row.externalEmail.trim().toLowerCase()),
        ).size
      : new Set(rows.map((row) => row.evaluatorEmployeeId).filter(Boolean)).size;
  const duplicateKeys = new Set<string>();
  const validRowCount = rows.filter((row) => {
    const key =
      relationship === "EXTERNAL_CUSTOMER"
        ? `${row.evaluateeEmployeeId}:external:${row.externalEmail.trim().toLowerCase()}`
        : `${row.evaluateeEmployeeId}:${row.evaluatorEmployeeId}`;
    if (
      relationship === "EXTERNAL_CUSTOMER"
        ? !row.externalDisplayName.trim() || !isValidEmail(row.externalEmail)
        : !row.evaluatorEmployeeId ||
          row.evaluatorEmployeeId === row.evaluateeEmployeeId
    ) {
      return false;
    }
    if (duplicateKeys.has(key)) {
      return false;
    }
    duplicateKeys.add(key);
    return true;
  }).length;
  const incompleteCount = rows.length - validRowCount;
  const canPreview =
    relationship === "EXTERNAL_CUSTOMER"
      ? employeeIds.length > 0 && Boolean(salesDepartmentId)
      : departmentIds.length > 0 || employeeIds.length > 0;
  const canCommit = canEdit && rows.length > 0 && incompleteCount === 0;
  const evaluatorGroups = new Map<string, { label: string; evaluatees: string[] }>();
  for (const row of rows) {
    const evaluatorId =
      relationship === "EXTERNAL_CUSTOMER"
        ? row.externalEmail.trim().toLowerCase()
        : row.evaluatorEmployeeId;
    if (!evaluatorId) {
      continue;
    }
    const label =
      relationship === "EXTERNAL_CUSTOMER"
        ? row.externalDisplayName || row.externalEmail
        : row.evaluatorName || row.evaluatorEmployeeId;
    const group = evaluatorGroups.get(evaluatorId) ?? {
      label,
      evaluatees: [],
    };
    group.evaluatees.push(row.evaluateeName);
    evaluatorGroups.set(evaluatorId, group);
  }

  const changeRelationship = (next: EvaluationRelationship) => {
    setRelationship(next);
    setDepartmentIds([]);
    setEmployeeIds([]);
    setTargetPage(1);
    setTargetSearch("");
    setRows([]);
    setStep(1);
  };

  const addManualRow = (evaluateeEmployeeId: string) => {
    const evaluatee = rows.find(
      (row) => row.evaluateeEmployeeId === evaluateeEmployeeId,
    );
    setRows((current) => [
      ...current,
      {
        key: `${evaluateeEmployeeId}:manual:${Date.now()}:${current.length}`,
        evaluateeEmployeeId,
        evaluateeName:
          evaluatee?.evaluateeName ?? evaluateeEmployeeId.slice(0, 8),
        evaluatorEmployeeId: "",
        evaluatorName: "",
        source: "MANUAL",
        warningCode: "EVALUATOR_REQUIRED",
        externalDisplayName: "",
        externalEmail: "",
        externalOrganization: "",
        externalPhone: "",
      },
    ]);
  };

  const addBulkEvaluator = () => {
    if (!bulkEvaluatorId || selectedEvaluatees.length === 0) {
      return;
    }
    const applicableEvaluatees = selectedEvaluatees.filter(
      (id) => id !== bulkEvaluatorId,
    );
    if (applicableEvaluatees.length !== selectedEvaluatees.length) {
      toast.warning("خودارزیابی از تخصیص گروهی حذف شد.");
    }
    if (applicableEvaluatees.length === 0) {
      return;
    }
    const evaluator = reviewerEmployees.find(
      (employee) => employee.id === bulkEvaluatorId,
    );
    const evaluatorName = evaluator ? employeeName(evaluator) : bulkEvaluatorName;
    setRows((current) => [
      ...current,
      ...applicableEvaluatees.map((evaluateeEmployeeId, index) => {
        const evaluatee = current.find(
          (row) => row.evaluateeEmployeeId === evaluateeEmployeeId,
        );
        return {
          key: `${evaluateeEmployeeId}:bulk:${Date.now()}:${index}`,
          evaluateeEmployeeId,
          evaluateeName: evaluatee?.evaluateeName ?? evaluateeEmployeeId.slice(0, 8),
          evaluatorEmployeeId: bulkEvaluatorId,
          evaluatorName,
          source: "MANUAL" as const,
          warningCode: null,
          externalDisplayName: "",
          externalEmail: "",
          externalOrganization: "",
          externalPhone: "",
        };
      }),
    ]);
    setSelectedEvaluatees([]);
  };

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5" dir="rtl">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-text-primary">
            مدیریت و بازبینی تخصیص‌ها
          </h3>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            پیشنهادها فقط در این صفحه نمایش داده می‌شوند؛ هیچ تخصیصی تا تأیید نهایی شما ذخیره نمی‌شود.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5" aria-label="مراحل تخصیص">
          {["روش و افراد", "تعیین ارزیاب‌ها", "پیش‌نمایش نهایی"].map(
            (label, index) => (
              <span
                key={label}
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                  step === index + 1
                    ? "bg-primary text-white"
                    : "bg-background text-text-secondary"
                }`}
              >
                {toFarsiNumber(String(index + 1))}. {label}
              </span>
            ),
          )}
        </div>
      </header>

      {!canEdit ? (
        <p className="mt-4 rounded-lg bg-background p-3 text-sm text-text-secondary">
          پس از فعال‌شدن دوره، تخصیص‌ها قابل تغییر نیستند.
        </p>
      ) : step === 1 ? (
        <div className="mt-5 space-y-5">
          <div>
            <h4 className="text-sm font-bold text-text-primary">روش ارزیابی</h4>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {relationshipOptions.map(({ value, title, description, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={relationship === value}
                  onClick={() => changeRelationship(value)}
                  className={`rounded-xl border p-3 text-right transition-colors ${
                    relationship === value
                      ? "border-primary/50 bg-primary-light/20"
                      : "border-border bg-background hover:border-primary/30"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-bold text-text-primary">
                    <Icon className="size-4 text-primary" aria-hidden="true" />
                    {title}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-text-secondary">
                    {description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border p-4">
            <h4 className="text-sm font-bold text-text-primary">
              {relationship === "BOTTOM_UP"
                ? "کدام مدیران ارزیابی شوند؟"
                : relationship === "EXTERNAL_CUSTOMER"
                  ? "کدام کارکنان فروش ارزیابی شوند؟"
                  : "کدام کارکنان ارزیابی شوند؟"}
            </h4>
            {relationship !== "EXTERNAL_CUSTOMER" ? (
              <>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-text-secondary">
                    واحدهای انتخاب‌شده فقط هدف مشخصی هستند؛ گزینهٔ مبهم «همهٔ کارکنان» وجود ندارد.
                  </p>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-text-primary">
                    <input
                      type="checkbox"
                      checked={includeDescendants}
                      onChange={(event) =>
                        setIncludeDescendants(event.currentTarget.checked)
                      }
                      className="size-4 accent-primary"
                    />
                    شامل زیرواحدها
                  </label>
                </div>
                {departmentsQuery.isLoading ? (
                  <InlineLoading label="در حال دریافت درخت واحدها..." />
                ) : departmentsQuery.error ? (
                  <ErrorMessage
                    error={departmentsQuery.error}
                    fallback="دریافت واحدهای سازمانی انجام نشد."
                  />
                ) : departments.length === 0 ? (
                  <EmptyMessage text="واحد سازمانی فعالی برای انتخاب وجود ندارد." />
                ) : (
                  <div className="mt-3 max-h-80 space-y-2 overflow-y-auto rounded-xl bg-background p-3">
                    {buildDepartmentTree(departments).map((department) => (
                      <DepartmentTreeNode
                        key={department.id}
                        companyId={companyId}
                        department={department}
                        selectedIds={departmentIds}
                        onToggle={(id) =>
                          setDepartmentIds((current) => toggleId(current, id))
                        }
                      />
                    ))}
                  </div>
                )}
              </>
            ) : null}

            <label className="mt-4 block text-xs font-semibold text-text-secondary">
              {relationship === "EXTERNAL_CUSTOMER"
                ? "جست‌وجو در کارکنان واحد فروش"
                : "یا انتخاب مستقیم کارکنان"}
              <Input
                value={targetSearch}
                onChange={(event) => {
                  setTargetPage(1);
                  setTargetSearch(event.currentTarget.value);
                }}
                placeholder="نام یا کد کارمندی"
                className={fieldClassName}
              />
            </label>
            {employeeTargetsQuery.isLoading ? (
              <InlineLoading label="در حال دریافت کارکنان..." />
            ) : employeeTargetsQuery.error ? (
              <ErrorMessage
                error={employeeTargetsQuery.error}
                fallback="دریافت کارکنان انجام نشد."
              />
            ) : (
              <>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {targetEmployees.map((employee) => (
                    <EmployeeTargetRow
                      key={employee.id}
                      employee={employee}
                      checked={employeeIds.includes(employee.id)}
                      onChange={() =>
                        setEmployeeIds((current) => toggleId(current, employee.id))
                      }
                      relationship={relationship}
                    />
                  ))}
                  {targetEmployees.length === 0 ? (
                    <EmptyMessage text="کارمند فعالی با این جست‌وجو پیدا نشد." />
                  ) : null}
                </div>
                <Pagination
                  pagination={employeeTargetsQuery.data?.pagination}
                  page={targetPage}
                  onPageChange={setTargetPage}
                />
              </>
            )}
            {employeeIds.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2" aria-label="افراد انتخاب‌شده">
                {employeeIds.map((id) => {
                  const employee = targetEmployees.find((item) => item.id === id);
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-2 rounded-full bg-primary-light/30 px-3 py-1.5 text-xs text-text-primary"
                    >
                      {employee ? employeeLabel(employee) : id.slice(0, 8)}
                      <button
                        type="button"
                        onClick={() =>
                          setEmployeeIds((current) =>
                            current.filter((value) => value !== id),
                          )
                        }
                        aria-label={`حذف ${employee ? employeeLabel(employee) : "فرد"} از فهرست`}
                        className="font-bold text-danger"
                      >
                        ×
                      </button>
                    </span>
                  );
                })}
              </div>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="text-xs text-text-secondary">
              {relationship === "EXTERNAL_CUSTOMER" && !salesDepartmentId
                ? "برای روش مشتری خارجی، واحد فروش فعال باید تعریف شده باشد."
                : "مرحلهٔ بعد فقط پیشنهاد می‌سازد و هیچ داده‌ای را ذخیره نمی‌کند."}
            </p>
            <Button
              type="button"
              onClick={() => previewMutation.mutate()}
              disabled={!canPreview || previewMutation.isPending || !canEdit}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
            >
              {previewMutation.isPending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Users className="size-4" aria-hidden="true" />
              )}
              ساخت پیشنهادهای قابل‌ویرایش
            </Button>
          </div>
        </div>
      ) : step === 2 ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-sm font-bold text-text-primary">
              {toFarsiNumber(String(targetCount))} ارزیابی‌شونده ·{" "}
              {toFarsiNumber(String(rows.length))} ردیف پیشنهادی
            </p>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              منبع پیشنهاد کنار هر ردیف مشخص است. پیشنهادها را می‌توانید جایگزین یا حذف کنید و برای هر نفر چند ارزیاب بیفزایید.
            </p>
          </div>

          {relationship !== "EXTERNAL_CUSTOMER" ? (
            <section className="rounded-xl border border-border p-4">
              <h4 className="text-sm font-bold text-text-primary">
                افزودن گروهی ارزیاب
              </h4>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
                <label className="text-xs font-semibold text-text-secondary">
                  ارزیاب
                  <Select
                    value={bulkEvaluatorId}
                    onChange={(event) => {
                      const id = event.currentTarget.value;
                      const employee = reviewerEmployees.find((item) => item.id === id);
                      setBulkEvaluatorId(id);
                      setBulkEvaluatorName(employee ? employeeName(employee) : "");
                    }}
                    className={fieldClassName}
                  >
                    <option value="">انتخاب ارزیاب</option>
                    {reviewerEmployees.map((employee) => (
                      <option key={employee.id} value={employee.id}>
                        {employeeLabel(employee)}
                      </option>
                    ))}
                  </Select>
                </label>
                <Button
                  type="button"
                  onClick={addBulkEvaluator}
                  disabled={!bulkEvaluatorId || selectedEvaluatees.length === 0}
                  className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-primary/30 px-4 text-sm font-semibold text-primary disabled:opacity-50 sm:mt-0"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  افزودن به افراد انتخاب‌شده
                </Button>
              </div>
              <label className="mt-3 block text-xs font-semibold text-text-secondary">
                فیلتر واحد ارزیاب
                <Select
                  value={reviewerDepartmentFilter}
                  onChange={(event) =>
                    setReviewerDepartmentFilter(event.currentTarget.value)
                  }
                  className={fieldClassName}
                >
                  <option value="">همهٔ واحدها</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.name}>
                      {department.name}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="mt-3 block text-xs font-semibold text-text-secondary">
                جست‌وجوی ارزیاب
                <Input
                  value={reviewerSearch}
                  onChange={(event) => {
                    setReviewerPage(1);
                    setReviewerSearch(event.currentTarget.value);
                  }}
                  placeholder="نام یا کد کارمندی"
                  className={fieldClassName}
                />
              </label>
              <p className="mt-2 text-xs text-text-secondary">
                در جدول زیر، تیک کنار هر ارزیابی‌شونده را بزنید تا همین ارزیاب برای چند نفر افزوده شود.
              </p>
            </section>
          ) : null}

          {reviewerQuery.isLoading && relationship !== "EXTERNAL_CUSTOMER" ? (
            <InlineLoading label="در حال دریافت فهرست ارزیاب‌ها..." />
          ) : reviewerQuery.error && relationship !== "EXTERNAL_CUSTOMER" ? (
            <ErrorMessage
              error={reviewerQuery.error}
              fallback="دریافت ارزیاب‌ها انجام نشد."
            />
          ) : null}

          <div className="space-y-3">
            {visibleRows.map((row, pageIndex) => {
              const index = (visibleRowPage - 1) * rowPageSize + pageIndex;
              return (
              <AssignmentProposalCard
                key={row.key}
                row={row}
                relationship={relationship}
                reportCount={
                  relationship === "BOTTOM_UP"
                    ? rows.filter(
                        (item) =>
                          item.evaluateeEmployeeId === row.evaluateeEmployeeId &&
                          Boolean(item.evaluatorEmployeeId),
                      ).length
                    : undefined
                }
                reviewerEmployees={reviewerEmployees}
                reviewerSearch={reviewerSearch}
                onReviewerSearchChange={(value) => {
                  setReviewerPage(1);
                  setReviewerSearch(value);
                }}
                onChange={(patch) =>
                  setRows((current) =>
                    current.map((item) =>
                      item.key === row.key
                        ? {
                            ...item,
                            ...patch,
                            source:
                              patch.evaluatorEmployeeId !== undefined ||
                              patch.externalEmail !== undefined ||
                              patch.externalDisplayName !== undefined
                                ? "MANUAL"
                                : item.source,
                            warningCode: null,
                          }
                        : item,
                    ),
                  )
                }
                onRemove={() =>
                  setRows((current) =>
                    current.filter((item) => item.key !== row.key),
                  )
                }
                onAddAnother={() =>
                  addManualRow(row.evaluateeEmployeeId)
                }
                selected={selectedEvaluatees.includes(row.evaluateeEmployeeId)}
                onSelectEvaluatee={() =>
                  setSelectedEvaluatees((current) =>
                    toggleId(current, row.evaluateeEmployeeId),
                  )
                }
                canBulkSelect={
                  relationship !== "EXTERNAL_CUSTOMER" &&
                  rows.findIndex(
                    (item) =>
                      item.evaluateeEmployeeId === row.evaluateeEmployeeId,
                  ) === index
                }
              />
              );
            })}
            {rows.length === 0 ? (
              <EmptyMessage text="پیشنهادی برای این انتخاب پیدا نشد؛ به مرحلهٔ قبل برگردید و دامنه را تغییر دهید." />
            ) : null}
          </div>
            <RowPagination
              page={visibleRowPage}
              totalPages={rowTotalPages}
              onPageChange={setRowPage}
            />
          {relationship !== "EXTERNAL_CUSTOMER" ? (
            <Pagination
              pagination={reviewerQuery.data?.pagination}
              page={reviewerPage}
              onPageChange={setReviewerPage}
            />
          ) : null}

          <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4">
            <Button
              type="button"
              onClick={() => setStep(1)}
              className="h-10 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              بازگشت به انتخاب افراد
            </Button>
            <Button
              type="button"
              onClick={() => setStep(3)}
              disabled={rows.length === 0}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              بررسی پیش‌نمایش نهایی
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
            <SummaryTile label="ارزیابی‌شوندگان" value={targetCount} />
            <SummaryTile label="ارزیاب‌های یکتا" value={uniqueEvaluatorCount} />
            <SummaryTile label="کل تخصیص‌ها" value={rows.length} />
            <SummaryTile label="معتبر" value={validRowCount} tone="success" />
            <SummaryTile
              label="ناقص یا تکراری"
              value={incompleteCount}
              tone={incompleteCount ? "warning" : "success"}
            />
          </div>
          {previewMutation.data?.warnings.map((warning) => (
            <p
              key={warning.code}
              className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs text-warning"
            >
              {warning.code === "MISSING_EVALUATORS"
                ? `${toFarsiNumber(String(warning.count))} پیشنهاد به‌دلیل نبود رابطهٔ سازمانی، نیازمند تعیین دستی است.`
                : warning.code}
            </p>
          ))}
          <details className="rounded-xl border border-border p-4">
            <summary className="cursor-pointer text-sm font-semibold text-text-primary">
              مشاهدهٔ ارزیابی‌های هر ارزیاب
            </summary>
            <ul className="mt-3 space-y-2">
              {[...evaluatorGroups.entries()].map(([key, group]) => (
                <li key={key} className="rounded-lg bg-background p-3 text-xs">
                  <p className="font-semibold text-text-primary">{group.label}</p>
                  <p className="mt-1 leading-5 text-text-secondary">
                    {toFarsiNumber(String(group.evaluatees.length))} ارزیابی‌شونده:{" "}
                    {group.evaluatees.join("، ")}
                  </p>
                </li>
              ))}
              {evaluatorGroups.size === 0 ? (
                <li className="text-xs text-text-secondary">
                  هنوز ارزیابی‌شونده‌ای به ارزیاب تخصیص نیافته است.
                </li>
              ) : null}
            </ul>
          </details>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[720px] text-right text-xs">
              <thead className="bg-background text-text-secondary">
                <tr>
                  <th className="p-3 font-semibold">ارزیابی‌شونده</th>
                  <th className="p-3 font-semibold">ارزیاب</th>
                  <th className="p-3 font-semibold">منبع تعیین</th>
                  <th className="p-3 font-semibold">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => {
                  const complete =
                    relationship === "EXTERNAL_CUSTOMER"
                      ? Boolean(
                          row.externalDisplayName.trim() &&
                            isValidEmail(row.externalEmail),
                        )
                      : Boolean(
                          row.evaluatorEmployeeId &&
                            row.evaluatorEmployeeId !== row.evaluateeEmployeeId,
                        );
                  const rowKey =
                    relationship === "EXTERNAL_CUSTOMER"
                      ? `${row.evaluateeEmployeeId}:external:${row.externalEmail.trim().toLowerCase()}`
                      : `${row.evaluateeEmployeeId}:${row.evaluatorEmployeeId}`;
                  const duplicateCount = rows.filter((item) => {
                    const itemKey =
                      relationship === "EXTERNAL_CUSTOMER"
                        ? `${item.evaluateeEmployeeId}:external:${item.externalEmail.trim().toLowerCase()}`
                        : `${item.evaluateeEmployeeId}:${item.evaluatorEmployeeId}`;
                    return itemKey === rowKey;
                  }).length;
                  const valid = complete && duplicateCount === 1;
                  return (
                    <tr key={row.key} className="border-t border-border">
                      <td className="p-3 font-medium text-text-primary">
                        {row.evaluateeName}
                      </td>
                      <td className="p-3 text-text-secondary">
                        {relationship === "EXTERNAL_CUSTOMER"
                          ? `${row.externalDisplayName || "نامشخص"} · ${row.externalEmail || "ایمیل نامشخص"}`
                          : row.evaluatorName || row.evaluatorEmployeeId || "نیازمند تعیین"}
                      </td>
                      <td className="p-3 text-text-secondary">
                        {sourceLabel(row.source)}
                      </td>
                      <td className="p-3">
                        <span
                          className={`rounded-full px-2 py-1 font-semibold ${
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
          <RowPagination
            page={visibleRowPage}
            totalPages={rowTotalPages}
            onPageChange={setRowPage}
          />
          <div className="flex flex-wrap justify-between gap-2 border-t border-border pt-4">
            <Button
              type="button"
              onClick={() => setStep(2)}
              className="h-10 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              بازگشت و ویرایش تخصیص‌ها
            </Button>
            <Button
              type="button"
              onClick={() => commitMutation.mutate()}
              disabled={!canCommit || commitMutation.isPending}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {commitMutation.isPending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              ثبت نهایی تخصیص‌های معتبر
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function AssignmentProposalCard({
  row,
  relationship,
  reportCount,
  reviewerEmployees,
  reviewerSearch,
  onReviewerSearchChange,
  onChange,
  onRemove,
  onAddAnother,
  selected,
  onSelectEvaluatee,
  canBulkSelect,
}: {
  row: AssignmentRow;
  relationship: EvaluationRelationship;
  reportCount?: number;
  reviewerEmployees: EvaluationEmployee[];
  reviewerSearch: string;
  onReviewerSearchChange: (value: string) => void;
  onChange: (patch: Partial<AssignmentRow>) => void;
  onRemove: () => void;
  onAddAnother: () => void;
  selected: boolean;
  onSelectEvaluatee: () => void;
  canBulkSelect: boolean;
}) {
  const optionExists = reviewerEmployees.some(
    (employee) => employee.id === row.evaluatorEmployeeId,
  );
  const hasSelfEvaluator = row.evaluatorEmployeeId === row.evaluateeEmployeeId;
  return (
    <article className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          {canBulkSelect ? (
            <input
              type="checkbox"
              checked={selected}
              onChange={onSelectEvaluatee}
              aria-label={`انتخاب ${row.evaluateeName} برای افزودن گروهی ارزیاب`}
              className="mt-1 size-4 accent-primary"
            />
          ) : null}
          <div className="min-w-0">
            <p className="text-sm font-bold text-text-primary">
              {row.evaluateeName}
            </p>
            {reportCount !== undefined ? (
              <p className="mt-1 text-[11px] text-text-secondary">
                {toFarsiNumber(String(reportCount))} گزارش‌دهندهٔ مستقیم
              </p>
            ) : null}
            <p className="mt-1 text-[11px] text-text-secondary">
              منبع پیشنهاد: {sourceLabel(row.source)}
            </p>
          </div>
        </div>
        <Button
          type="button"
          onClick={onRemove}
          aria-label={`حذف تخصیص برای ${row.evaluateeName}`}
          className="inline-flex size-8 items-center justify-center rounded-lg border border-danger/30 text-danger hover:bg-danger/5"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </Button>
      </div>
      {relationship === "EXTERNAL_CUSTOMER" ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-text-secondary">
            نام مشتری
            <Input
              value={row.externalDisplayName}
              onChange={(event) =>
                onChange({ externalDisplayName: event.currentTarget.value })
              }
              className={fieldClassName}
            />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            ایمیل مشتری
            <Input
              type="email"
              value={row.externalEmail}
              onChange={(event) =>
                onChange({ externalEmail: event.currentTarget.value })
              }
              className={fieldClassName}
            />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            سازمان (اختیاری)
            <Input
              value={row.externalOrganization}
              onChange={(event) =>
                onChange({ externalOrganization: event.currentTarget.value })
              }
              className={fieldClassName}
            />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            تلفن (اختیاری)
            <Input
              value={row.externalPhone}
              onChange={(event) =>
                onChange({ externalPhone: event.currentTarget.value })
              }
              className={fieldClassName}
            />
          </label>
        </div>
      ) : (
        <>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
            <label className="text-xs font-semibold text-text-secondary">
              جست‌وجوی ارزیاب
              <Input
                value={reviewerSearch}
                onChange={(event) =>
                  onReviewerSearchChange(event.currentTarget.value)
                }
                placeholder="نام یا کد کارمندی"
                className={fieldClassName}
              />
            </label>
            <label className="text-xs font-semibold text-text-secondary">
              ارزیاب پیشنهادی یا انتخاب‌شده
              <Select
                value={row.evaluatorEmployeeId}
                onChange={(event) => {
                  const id = event.currentTarget.value;
                  const selectedEmployee = reviewerEmployees.find(
                    (employee) => employee.id === id,
                  );
                  onChange({
                    evaluatorEmployeeId: id,
                    evaluatorName: selectedEmployee
                      ? employeeName(selectedEmployee)
                      : id === row.evaluatorEmployeeId
                        ? row.evaluatorName
                        : "",
                  });
                }}
                className={fieldClassName}
              >
                <option value="">نیازمند تعیین ارزیاب</option>
                {row.evaluatorEmployeeId && !optionExists ? (
                  <option value={row.evaluatorEmployeeId}>
                    {row.evaluatorName || "ارزیاب پیشنهادی"} ·{" "}
                    {row.evaluatorEmployeeId.slice(0, 8)}
                  </option>
                ) : null}
                {reviewerEmployees.map((employee) => (
                  <option
                    key={employee.id}
                    value={employee.id}
                    disabled={employee.id === row.evaluateeEmployeeId}
                  >
                    {employeeLabel(employee)}
                    {employee.id === row.evaluateeEmployeeId
                      ? " (ارزیابی‌شونده)"
                      : ""}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          {hasSelfEvaluator ? (
            <p className="mt-2 text-xs text-danger">
              یک فرد نمی‌تواند ارزیاب خودش باشد.
            </p>
          ) : null}
        </>
      )}
      {row.warningCode ? (
        <p className="mt-2 rounded-lg bg-warning/5 p-2 text-xs text-warning">
          {row.warningCode === "NO_DIRECT_REPORTS"
            ? "برای این مدیر گزارش‌دهندهٔ مستقیمی در دامنهٔ انتخاب‌شده پیدا نشد."
            : "ارزیاب هنوز تعیین نشده است."}
        </p>
      ) : null}
      <Button
        type="button"
        onClick={onAddAnother}
        className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg border border-primary/30 px-3 text-xs font-semibold text-primary hover:bg-primary-light/20"
      >
        <Plus className="size-3.5" aria-hidden="true" />
        افزودن ارزیاب دیگر
      </Button>
    </article>
  );
}

function DepartmentTreeNode({
  companyId,
  department,
  selectedIds,
  onToggle,
}: {
  companyId: string;
  department: DepartmentNode;
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const membersQuery = useQuery({
    queryKey: ["evaluation", companyId, "department-count", department.id],
    enabled: expanded,
    queryFn: () => listEvaluationEmployees(companyId, 1, "", department.id),
  });
  return (
    <div>
      <div className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-surface">
        <input
          type="checkbox"
          checked={selectedIds.includes(department.id)}
          onChange={() => onToggle(department.id)}
          aria-label={`انتخاب واحد ${department.name}`}
          className="size-4 accent-primary"
        />
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
          className="flex min-w-0 flex-1 items-center gap-2 text-right"
        >
          <span className="min-w-0 flex-1 text-xs font-semibold text-text-primary">
            {department.name}
          </span>
          <span className="shrink-0 text-[11px] text-text-secondary">
            {membersQuery.isLoading
              ? "..."
              : membersQuery.data?.pagination.total !== undefined
                ? `${toFarsiNumber(String(membersQuery.data.pagination.total))} نفر`
                : "تعداد با بازکردن"}
          </span>
          <ChevronDown
            className={`size-4 shrink-0 text-text-secondary transition-transform ${expanded ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>
      {expanded && department.children.length > 0 ? (
        <div className="mr-4 border-r border-border pr-2">
          {department.children.map((child) => (
            <DepartmentTreeNode
              key={child.id}
              companyId={companyId}
              department={child}
              selectedIds={selectedIds}
              onToggle={onToggle}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

type DepartmentNode = EvaluationDepartment & { children: DepartmentNode[] };

function buildDepartmentTree(departments: EvaluationDepartment[]) {
  const nodes = new Map<string, DepartmentNode>();
  departments.forEach((department) =>
    nodes.set(department.id, { ...department, children: [] }),
  );
  const roots: DepartmentNode[] = [];
  nodes.forEach((node) => {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

function getDepartmentSubtreeIds(
  departments: EvaluationDepartment[],
  rootId: string,
) {
  const ids = new Set([rootId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const department of departments) {
      if (
        department.parentId &&
        ids.has(department.parentId) &&
        !ids.has(department.id)
      ) {
        ids.add(department.id);
        changed = true;
      }
    }
  }
  return [...ids];
}

function EmployeeTargetRow({
  employee,
  checked,
  onChange,
  relationship,
}: {
  employee: EvaluationEmployee;
  checked: boolean;
  onChange: () => void;
  relationship: EvaluationRelationship;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="mt-0.5 size-4 accent-primary"
      />
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-text-primary">
          {employeeLabel(employee)}
        </span>
        <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
          واحد: {employee.orgContext?.workDepartmentName ?? "مشخص نیست"}
          {relationship === "TOP_DOWN" ? (
            <>
              {" · "}مدیر مستقیم پیشنهادی:{" "}
              {employee.orgContext?.directManagerName ?? "نیازمند تعیین دستی"}
              {employee.orgContext?.directManagerReason
                ? ` · ${employee.orgContext.directManagerReason}`
                : ""}
            </>
          ) : null}
          {relationship === "BOTTOM_UP"
            ? " · گزارش‌دهندگان مستقیم، ارزیاب این مدیر خواهند بود."
            : ""}
        </span>
      </span>
    </label>
  );
}

function SummaryTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "success" | "warning";
}) {
  return (
    <div className="rounded-xl bg-background p-3">
      <p className="text-[11px] text-text-secondary">{label}</p>
      <p
        className={`mt-1 text-lg font-bold ${
          tone === "success"
            ? "text-success"
            : tone === "warning"
              ? "text-warning"
              : "text-text-primary"
        }`}
      >
        {toFarsiNumber(String(value))}
      </p>
    </div>
  );
}

function Pagination({
  pagination,
  page,
  onPageChange,
}: {
  pagination?: EvaluationEmployeePage["pagination"];
  page: number;
  onPageChange: (page: number) => void;
}) {
  if (!pagination || pagination.totalPages <= 1) {
    return null;
  }
  return (
    <div className="mt-3 flex items-center justify-between text-xs text-text-secondary">
      <span>
        صفحهٔ {toFarsiNumber(String(page))} از{" "}
        {toFarsiNumber(String(pagination.totalPages))}
      </span>
      <span className="flex gap-2">
        <Button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
        >
          قبلی
        </Button>
        <Button
          type="button"
          disabled={page >= pagination.totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
        >
          بعدی
        </Button>
      </span>
    </div>
  );
}

function RowPagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) {
    return null;
  }
  return (
    <div className="flex items-center justify-between text-xs text-text-secondary">
      <span>
        صفحهٔ {toFarsiNumber(String(page))} از{" "}
        {toFarsiNumber(String(totalPages))}
      </span>
      <span className="flex gap-2">
        <Button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
        >
          قبلی
        </Button>
        <Button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-border px-3 py-1.5 disabled:opacity-40"
        >
          بعدی
        </Button>
      </span>
    </div>
  );
}

function InlineLoading({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-2 py-3 text-xs text-text-secondary" role="status">
      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      {label}
    </p>
  );
}

function ErrorMessage({ error, fallback }: { error: unknown; fallback: string }) {
  return (
    <p className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-xs text-danger" role="alert">
      {getEvaluationErrorMessage(error, fallback)}
    </p>
  );
}

function EmptyMessage({ text }: { text: string }) {
  return (
    <p className="rounded-lg border border-dashed border-border p-4 text-xs text-text-secondary">
      {text}
    </p>
  );
}

function employeeName(employee: EvaluationEmployee) {
  return `${employee.person.firstName} ${employee.person.lastName}`.trim();
}

function employeeLabel(employee: EvaluationEmployee) {
  const name = employeeName(employee);
  return employee.employeeCode
    ? `${name} (${toFarsiNumber(employee.employeeCode)})`
    : name;
}

function sourceLabel(source: EvaluationAssignmentSource) {
  const labels: Record<EvaluationAssignmentSource, string> = {
    POSITION_MANAGER: "گزارش‌دهی مستقیم",
    POSITION_HIERARCHY: "سلسله‌مراتب سمت سازمانی",
    DEPARTMENT_MANAGER: "مدیر واحد یا واحد بالادست",
    MANUAL: "انتخاب دستی مدیر",
  };
  return labels[source];
}

function toggleId(values: string[], id: string) {
  return values.includes(id) ? values.filter((value) => value !== id) : [...values, id];
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

