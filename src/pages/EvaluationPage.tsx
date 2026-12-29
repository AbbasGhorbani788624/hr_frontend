import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useLocation, useNavigate } from "react-router";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { Button } from "../components/ui/Button";
import { PaginationControls } from "../components/ui/PaginationControls";
import { TableActionButton } from "../components/ui/TableActionButton";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
  tableActionsClassName,
} from "../components/ui/tableStyles";
import { Input } from "../components/ui/Input";
import { Textarea } from "../components/ui/Textarea";
import { CYCLE_PURPOSE_MAX_LENGTH } from "../evaluation/cycleFormUtils";
import { Modal } from "../components/ui/Modal";
import { Select } from "../components/ui/Select";
import { PersianDatePicker } from "../components/ui/PersianDatePicker";
import { getEvaluationErrorMessage as getApiErrorMessage } from "../evaluation/evaluationErrorCopy";
import { toFarsiNumber } from "../utils/TofarsiNumber";
import { TopDownDepartmentScopePicker } from "../evaluation/TopDownDepartmentScopePicker";
import { EvaluationHubNav } from "../components/evaluation/EvaluationHubNav";
import { EvaluationCycleAssignmentOverviewPanel } from "../components/evaluation/EvaluationCycleAssignmentOverviewPanel";
import {
  EvaluationCycleInfoPanel,
  EvaluationCyclePurposeLine,
  EvaluationCycleStatusBadge,
} from "../components/evaluation/EvaluationCycleInfoPanel";
import { EvaluationCycleComposer } from "../components/evaluation/EvaluationCycleComposer";
import { EvaluationCycleAssignmentsTable } from "../components/evaluation/EvaluationCycleAssignmentsTable";
import { EvaluationCycleOperationalStatus } from "../components/evaluation/EvaluationCycleOperationalStatus";
import { formatCycleEnabledRelationships } from "../evaluation/evaluationCycleDisplay";
import { EvaluationEmployeeSearchPicker } from "../evaluation/EvaluationEmployeeSearchPicker";
import {
  deleteEvaluationCycle,
  getEvaluationCycle,
  getEvaluationCycleAssignmentOverview,
  listEvaluationAssignments,
  listEvaluationCycles,
  listEvaluationDepartments,
  listAllEvaluationEmployees,
  listEvaluationEmployees,
  syncEvaluationParticipants,
  type EvaluationCycle,
  type EvaluationCycleInput,
  type EvaluationDepartment,
  type EvaluationEmployee,
  type EvaluationEmployeePage,
} from "../evaluation/api";
import { sortEmployeesByManagerHierarchy } from "../evaluation/evaluationEmployeeOrder";
import { formatEvaluationCycleCode } from "../evaluation/evaluationCycleCode";
import { resolveEvaluationCycleOperationalDisplayForCycle } from "../evaluation/evaluationCycleOperationalDisplay";
import { useDebouncedSearch } from "../hooks/useDebouncedSearch";
import {
  EvaluationCyclesListFilterBar,
  type EvaluationCycleStatusFilter,
} from "../components/evaluation/EvaluationCyclesListFilterBar";

type CycleFormValues = {
  name: string;
  description: string;
  purpose: string;
  startDate: string;
  endDate: string;
  initialEndsAt: string;
  duringEndsAt: string;
  finalEndsAt: string;
};

type ParticipantSelection = {
  relationship:
    | "TOP_DOWN"
    | "BOTTOM_UP"
    | "PEER"
    | "INTERNAL_CUSTOMER"
    | "EXTERNAL_CUSTOMER";
  departmentIds?: string[];
  employeeIds?: string[];
  evaluatorEmployeeId?: string;
  evaluatorName?: string;
  externalContact?: {
    displayName: string;
    email: string;
    organization?: string;
    phone?: string;
  };
};

type CycleCreationRequest = {
  input: EvaluationCycleInput;
  participants: ParticipantSelection;
};

const CYCLES_PAGE_SIZE = 10;

export const relationshipLabels: Record<string, string> = {
  TOP_DOWN: "ارزیابی توسط مدیر",
  BOTTOM_UP: "ارزیابی توسط کارکنان",
  PEER: "همکار",
  INTERNAL_CUSTOMER: "مشتری داخلی",
  EXTERNAL_CUSTOMER: "مشتری خارجی",
};

const fieldClassName =
  "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

function emptyFormValues(): CycleFormValues {
  return {
    name: "",
    description: "",
    purpose: "",
    startDate: "",
    endDate: "",
    initialEndsAt: "",
    duringEndsAt: "",
    finalEndsAt: "",
  };
}

function toLocalDateTimeInput(value: string | null | undefined) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60_000,
  );
  return localDate.toISOString().slice(0, 16);
}

export function cycleToFormValues(cycle: EvaluationCycle): CycleFormValues {
  return {
    name: cycle.name,
    description: cycle.description ?? "",
    purpose: cycle.purpose ?? "",
    startDate: cycle.startDate.slice(0, 10),
    endDate: cycle.endDate.slice(0, 10),
    initialEndsAt: toLocalDateTimeInput(cycle.initialEndsAt),
    duringEndsAt: toLocalDateTimeInput(cycle.duringEndsAt),
    finalEndsAt: toLocalDateTimeInput(cycle.finalEndsAt),
  };
}

function toCycleInput(values: CycleFormValues): EvaluationCycleInput {
  return {
    name: values.name.trim(),
    description: values.description.trim() || undefined,
    purpose: values.purpose.trim(),
    startDate: values.startDate,
    endDate: values.endDate,
    initialEndsAt: new Date(values.initialEndsAt).toISOString(),
    duringEndsAt: new Date(values.duringEndsAt).toISOString(),
    finalEndsAt: new Date(values.finalEndsAt).toISOString(),
  };
}

function formatCycleDate(value: string, includeTime = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    ...(includeTime ? { timeStyle: "short" as const } : {}),
  }).format(date);
}

function QueryError({ error, fallback }: { error: unknown; fallback: string }) {
  return (
    <p
      className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm leading-6 text-danger"
      role="alert"
    >
      {getApiErrorMessage(error, fallback)}
    </p>
  );
}

function CycleForm({
  initialValues,
  submitLabel,
  isSaving,
  canSubmit = true,
  children,
  onCancel,
  onSubmit,
}: {
  initialValues: CycleFormValues;
  submitLabel: string;
  isSaving: boolean;
  canSubmit?: boolean;
  children?: ReactNode;
  onCancel?: () => void;
  onSubmit: (input: EvaluationCycleInput) => void;
}) {
  const [values, setValues] = useState(initialValues);
  const update = (key: keyof CycleFormValues, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const phaseDeadlines = [
      new Date(values.initialEndsAt),
      new Date(values.duringEndsAt),
      new Date(values.finalEndsAt),
    ];
    const deadlineTimes = phaseDeadlines.map((date) => date.getTime());
    if (
      deadlineTimes.some(Number.isNaN) ||
      !(
        deadlineTimes[0] < deadlineTimes[1] &&
        deadlineTimes[1] < deadlineTimes[2]
      )
    ) {
      toast.error(
        "مهلت‌ها باید معتبر و به ترتیب فاز اولیه، حین دوره و نهایی باشند.",
      );
      return;
    }
    const purposeLen = values.purpose.trim().length;
    if (!purposeLen || purposeLen > CYCLE_PURPOSE_MAX_LENGTH) {
      toast.error(
        `هدف دوره مدیریت عملکرد باید بین ۱ تا ${toFarsiNumber(String(CYCLE_PURPOSE_MAX_LENGTH))} کاراکتر باشد.`,
      );
      return;
    }
    onSubmit(toCycleInput(values));
  };

  return (
    <form className="space-y-4" onSubmit={submit} dir="rtl">
      <label className="block text-sm font-medium text-text-primary">
        نام دوره مدیریت عملکرد
        <Input
          required
          maxLength={300}
          value={values.name}
          onChange={(event) => update("name", event.currentTarget.value)}
          className={fieldClassName}
        />
      </label>
      <label className="block text-sm font-medium text-text-primary">
        توضیحات (اختیاری)
        <Input
          maxLength={5000}
          value={values.description}
          onChange={(event) => update("description", event.currentTarget.value)}
          className={fieldClassName}
        />
      </label>
      <label className="block text-sm font-medium text-text-primary">
        هدف دوره مدیریت عملکرد
        <Textarea
          required
          maxLength={CYCLE_PURPOSE_MAX_LENGTH}
          value={values.purpose}
          onChange={(event) => update("purpose", event.currentTarget.value)}
          className={`${fieldClassName} min-h-[8rem]`}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-text-primary">
          شروع دوره
          <PersianDatePicker
            required
            value={values.startDate}
            onChange={(value) => update("startDate", value)}
            className={fieldClassName}
          />
        </label>
        <label className="block text-sm font-medium text-text-primary">
          پایان دوره
          <PersianDatePicker
            required
            value={values.endDate}
            onChange={(value) => update("endDate", value)}
            className={fieldClassName}
          />
        </label>
        <label className="block text-sm font-medium text-text-primary">
          مهلت فاز اولیه
          <PersianDatePicker
            required
            includeTime
            value={values.initialEndsAt}
            onChange={(value) => update("initialEndsAt", value)}
            className={fieldClassName}
          />
        </label>
        <label className="block text-sm font-medium text-text-primary">
          مهلت فاز حین دوره
          <PersianDatePicker
            required
            includeTime
            value={values.duringEndsAt}
            onChange={(value) => update("duringEndsAt", value)}
            className={fieldClassName}
          />
        </label>
        <label className="block text-sm font-medium text-text-primary sm:col-span-2">
          مهلت فاز نهایی
          <PersianDatePicker
            required
            includeTime
            value={values.finalEndsAt}
            onChange={(value) => update("finalEndsAt", value)}
            className={fieldClassName}
          />
        </label>
      </div>
      {children}
      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        {onCancel ? (
          <Button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="h-10 rounded-xl border border-border px-4 text-sm font-medium text-text-secondary hover:bg-background disabled:opacity-50"
          >
            انصراف
          </Button>
        ) : null}
        <Button
          type="submit"
          disabled={isSaving || !canSubmit}
          className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
        >
          {isSaving ? "در حال ذخیره..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}

type EvaluationPageLocationState = {
  selectCycleId?: string;
};

export function EvaluationPage() {
  const { companyId } = useCompany();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] =
    useState<EvaluationCycleStatusFilter>("");
  const [selectedCycleId, setSelectedCycleId] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [initialAssignmentSelection, setInitialAssignmentSelection] =
    useState<ParticipantSelection | null>(null);
  const {
    draft: cycleSearchDraft,
    query: cycleSearch,
    setDraft: setCycleSearchDraft,
    clear: clearCycleSearch,
  } = useDebouncedSearch({
    onQueryChange: () => setSelectedCycleId(""),
  });

  const cyclesQuery = useQuery({
    queryKey: ["evaluation", companyId, "cycles", statusFilter, cycleSearch],
    enabled: Boolean(companyId),
    queryFn: () =>
      listEvaluationCycles(companyId, {
        status: statusFilter || undefined,
        search: cycleSearch || undefined,
      }),
  });

  const allCyclesQuery = useQuery({
    queryKey: ["evaluation", companyId, "cycles", "catalog-total"],
    enabled: Boolean(companyId),
    queryFn: () => listEvaluationCycles(companyId),
    staleTime: 30_000,
  });

  useEffect(() => {
    const selectCycleId = (location.state as EvaluationPageLocationState | null)
      ?.selectCycleId;
    if (!selectCycleId) {
      return;
    }
    setSelectedCycleId(selectCycleId);
    setStatusFilter("");
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);
  const cycles = cyclesQuery.data ?? [];
  const visibleSelectedCycleId = cycles.some(
    (cycle) => cycle.id === selectedCycleId,
  )
    ? selectedCycleId
    : "";
  const selectedCycle = cycles.find(
    (cycle) => cycle.id === visibleSelectedCycleId,
  );

  return (
    <CompanyAdminPage title="" subtitle="" hidePageHeader>
      {!companyId ? (
        <p
          className="rounded-xl border border-warning/30 bg-surface p-5 text-sm text-text-secondary"
          role="status"
        >
          برای مشاهدهٔ دوره‌ها، ابتدا شرکت جاری را انتخاب کنید.
        </p>
      ) : (
        <>
          <EvaluationHubNav />
          <div className="mt-3">
            {visibleSelectedCycleId && selectedCycle ? (
              <CycleDetail
                key={selectedCycleId}
                companyId={companyId}
                cycleId={visibleSelectedCycleId}
                fallbackCycle={selectedCycle}
                initialSelection={initialAssignmentSelection}
                onAssignmentsCommitted={() =>
                  setInitialAssignmentSelection(null)
                }
                onBack={() => {
                  setInitialAssignmentSelection(null);
                  setSelectedCycleId("");
                }}
              />
            ) : isCreateOpen ? (
              <EvaluationCycleComposer
                companyId={companyId}
                onCancel={() => setIsCreateOpen(false)}
                onCompleted={async () => {
                  setIsCreateOpen(false);
                  setInitialAssignmentSelection(null);
                  setSelectedCycleId("");
                  setStatusFilter("");
                  await queryClient.invalidateQueries({
                    queryKey: ["evaluation", companyId, "cycles"],
                  });
                  await queryClient.invalidateQueries({
                    queryKey: ["evaluation", companyId, "cycles", "catalog-total"],
                  });
                }}
              />
            ) : (
              <CycleList
                cycles={cycles}
                totalCycleCount={allCyclesQuery.data?.length ?? 0}
                isTotalCountReady={allCyclesQuery.isSuccess}
                isLoading={cyclesQuery.isLoading}
                isRefreshing={
                  cyclesQuery.isFetching && !cyclesQuery.isLoading
                }
                error={cyclesQuery.error}
                statusFilter={statusFilter}
                cycleSearchDraft={cycleSearchDraft}
                onCycleSearchChange={setCycleSearchDraft}
                onStatusChange={(status) => {
                  setSelectedCycleId("");
                  setStatusFilter(status);
                }}
                onClearFilters={() => {
                  clearCycleSearch();
                  setStatusFilter("");
                  setSelectedCycleId("");
                }}
                onSelect={(cycleId) => {
                  setSelectedCycleId(cycleId);
                }}
                onCreate={() => setIsCreateOpen(true)}
              />
            )}
          </div>
        </>
      )}
    </CompanyAdminPage>
  );
}

export function CycleCreationForm({
  companyId,
  isSaving,
  onCancel,
  onSubmit,
}: {
  companyId: string;
  isSaving: boolean;
  onCancel: () => void;
  onSubmit: (request: CycleCreationRequest) => void;
}) {
  const [relationship, setRelationship] =
    useState<ParticipantSelection["relationship"]>("TOP_DOWN");
  const [scope, setScope] = useState<"DEPARTMENTS" | "EMPLOYEES">(
    "DEPARTMENTS",
  );
  const [selectedDepartmentIds, setSelectedDepartmentIds] = useState<string[]>(
    [],
  );
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [employeePage, setEmployeePage] = useState(1);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [evaluatorPage, setEvaluatorPage] = useState(1);
  const [evaluatorSearch, setEvaluatorSearch] = useState("");
  const [selectedEvaluator, setSelectedEvaluator] =
    useState<EvaluationEmployee | null>(null);
  const [externalContact, setExternalContact] = useState({
    displayName: "",
    email: "",
    organization: "",
    phone: "",
  });

  const departmentsQuery = useQuery({
    queryKey: ["evaluation", companyId, "departments"],
    enabled: Boolean(companyId),
    queryFn: () => listEvaluationDepartments(companyId),
  });
  const departments = departmentsQuery.data ?? [];
  const salesDepartment = departments.find(
    (department) => department.isSalesUnit,
  );
  const isExternalCustomer = relationship === "EXTERNAL_CUSTOMER";
  const isTopDown = relationship === "TOP_DOWN";
  const needsInternalEvaluator =
    relationship === "PEER" || relationship === "INTERNAL_CUSTOMER";
  const canSubmit = isExternalCustomer
    ? selectedEmployeeIds.length > 0 && Boolean(salesDepartment?.id)
    : isTopDown
      ? selectedDepartmentIds.length > 0 || selectedEmployeeIds.length > 0
      : scope === "DEPARTMENTS"
        ? selectedDepartmentIds.length > 0
        : selectedEmployeeIds.length > 0;
  const employeesQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "employees",
      "create",
      relationship,
      salesDepartment?.id,
      employeePage,
      employeeSearch,
    ],
    enabled: Boolean(
      companyId &&
      ((scope === "EMPLOYEES" && !isExternalCustomer) ||
        (isExternalCustomer && Boolean(salesDepartment?.id))),
    ),
    queryFn: () =>
      listEvaluationEmployees(
        companyId,
        employeePage,
        employeeSearch.trim(),
        isExternalCustomer ? salesDepartment?.id : undefined,
      ),
  });
  const evaluatorEmployeesQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "employees",
      "create-evaluator",
      evaluatorPage,
      evaluatorSearch,
    ],
    enabled: Boolean(companyId && needsInternalEvaluator),
    queryFn: () =>
      listEvaluationEmployees(companyId, evaluatorPage, evaluatorSearch.trim()),
  });

  const activeEmployees = (employeesQuery.data?.data ?? []).filter(
    (employee) => employee.employmentStatus === "ACTIVE",
  );
  const activeEvaluatorEmployees = (
    evaluatorEmployeesQuery.data?.data ?? []
  ).filter((employee) => employee.employmentStatus === "ACTIVE");
  const changeRelationship = (
    nextRelationship: ParticipantSelection["relationship"],
  ) => {
    if (
      relationship === "EXTERNAL_CUSTOMER" &&
      nextRelationship !== "EXTERNAL_CUSTOMER"
    ) {
      setScope("DEPARTMENTS");
      setSelectedEmployeeIds([]);
    }
    setRelationship(nextRelationship);
    setEmployeePage(1);
    setEmployeeSearch("");
    if (nextRelationship === "TOP_DOWN") {
      setScope("DEPARTMENTS");
      setSelectedEmployeeIds([]);
    }
    if (nextRelationship === "EXTERNAL_CUSTOMER") {
      setScope("EMPLOYEES");
      setSelectedDepartmentIds([]);
      setSelectedEmployeeIds([]);
      setSelectedEvaluator(null);
    }
    if (
      nextRelationship !== "PEER" &&
      nextRelationship !== "INTERNAL_CUSTOMER"
    ) {
      setSelectedEvaluator(null);
    }
  };

  return (
    <section className="space-y-4 p-4 sm:p-5" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <h2 className="font-bold text-text-primary">ایجاد دوره مدیریت عملکرد</h2>
        <p className="mt-1 text-xs leading-6 text-text-secondary">
          مشخصات دوره و انتخاب اولیهٔ روش و دامنه را وارد کنید. پس از ایجاد
          پیش‌نویس، پیشنهاد ارزیاب‌ها را در همین صفحه بازبینی و به‌صورت صریح ثبت
          می‌کنید.
        </p>
      </header>
      <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <CycleForm
          initialValues={emptyFormValues()}
          submitLabel="ایجاد پیش‌نویس و ادامهٔ بازبینی"
          isSaving={isSaving}
          canSubmit={canSubmit}
          onCancel={onCancel}
          onSubmit={(input) =>
            onSubmit({
              input,
              participants: {
                ...(isTopDown
                  ? {
                      ...(selectedDepartmentIds.length > 0
                        ? { departmentIds: selectedDepartmentIds }
                        : {}),
                      ...(selectedEmployeeIds.length > 0
                        ? { employeeIds: selectedEmployeeIds }
                        : {}),
                    }
                  : scope === "DEPARTMENTS"
                    ? { departmentIds: selectedDepartmentIds }
                    : { employeeIds: selectedEmployeeIds }),
                relationship,
                ...(needsInternalEvaluator
                  ? {
                      evaluatorEmployeeId: selectedEvaluator?.id,
                      evaluatorName: selectedEvaluator
                        ? employeeLabel(selectedEvaluator)
                        : undefined,
                    }
                  : {}),
                ...(isExternalCustomer
                  ? {
                      externalContact: {
                        displayName: externalContact.displayName.trim(),
                        email: externalContact.email.trim(),
                        organization:
                          externalContact.organization.trim() || undefined,
                        phone: externalContact.phone.trim() || undefined,
                      },
                    }
                  : {}),
              },
            })
          }
        >
          <section className="space-y-4 rounded-xl border border-border bg-background p-4">
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                روش ارزیابی
              </h3>
              <p className="mt-1 text-xs leading-5 text-text-secondary">
                جهت ارزیابی مشخص می‌کند چه کسی ارزیابی را تکمیل می‌کند.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <SelectionRadio
                  checked={relationship === "TOP_DOWN"}
                  onChange={() => changeRelationship("TOP_DOWN")}
                  title="ارزیابی توسط مدیر"
                  description="مدیر بر پایهٔ رابطهٔ گزارش‌دهی یا مدیر واحد پیشنهاد می‌شود؛ در نبود رابطه، ارزیاب باید دستی تعیین شود."
                />
                <SelectionRadio
                  checked={relationship === "BOTTOM_UP"}
                  onChange={() => changeRelationship("BOTTOM_UP")}
                  title="ارزیابی توسط کارکنان"
                  description="اعضای واحد، مدیر آن را ارزیابی می‌کنند؛ برای انتخاب فرد، گزارش‌های مستقیم او ارزیاب هستند."
                />
                <SelectionRadio
                  checked={relationship === "PEER"}
                  onChange={() => changeRelationship("PEER")}
                  title="همکار به همکار"
                  description="یک کارمند به‌عنوان ارزیاب برای یک یا چند نفر انتخاب می‌شود؛ وابستگی سازمانی مهم نیست."
                />
                <SelectionRadio
                  checked={relationship === "INTERNAL_CUSTOMER"}
                  onChange={() => changeRelationship("INTERNAL_CUSTOMER")}
                  title="مشتری درون‌سازمانی"
                  description="یک کارمند شرکت به‌عنوان مشتری داخلی، افراد انتخاب‌شده را ارزیابی می‌کند."
                />
                <SelectionRadio
                  checked={relationship === "EXTERNAL_CUSTOMER"}
                  onChange={() => changeRelationship("EXTERNAL_CUSTOMER")}
                  title="مشتری برون‌سازمانی"
                  description="مخاطب خارجی، کارکنان انتخاب‌شده از واحد فروش را ارزیابی می‌کند."
                />
              </div>
            </div>

            {needsInternalEvaluator ? (
              <div className="border-t border-border pt-4">
                <h4 className="text-sm font-semibold text-text-primary">
                  انتخاب ارزیاب داخلی
                </h4>
                <p className="mt-1 text-xs text-text-secondary">
                  ارزیاب از کل شرکت انتخاب می‌شود و می‌تواند در واحد یا سمت
                  متفاوتی باشد.
                </p>
                <label className="mt-3 block text-xs font-semibold text-text-secondary">
                  جست‌وجوی ارزیاب
                  <Input
                    value={evaluatorSearch}
                    onChange={(event) => {
                      setEvaluatorPage(1);
                      setEvaluatorSearch(event.currentTarget.value);
                    }}
                    placeholder="نام یا کد کارمندی ارزیاب"
                    className={fieldClassName}
                  />
                </label>
                {evaluatorEmployeesQuery.isLoading ? (
                  <InlineLoading label="در حال دریافت ارزیاب‌ها..." />
                ) : evaluatorEmployeesQuery.error ? (
                  <QueryError
                    error={evaluatorEmployeesQuery.error}
                    fallback="دریافت ارزیاب‌ها انجام نشد."
                  />
                ) : (
                  <>
                    <div className="mt-3 space-y-2">
                      {activeEvaluatorEmployees.map((employee) => (
                        <EmployeeRadioRow
                          key={employee.id}
                          employee={employee}
                          checked={selectedEvaluator?.id === employee.id}
                          onChange={() => setSelectedEvaluator(employee)}
                        />
                      ))}
                      {selectedEvaluator &&
                      !activeEvaluatorEmployees.some(
                        (employee) => employee.id === selectedEvaluator.id,
                      ) ? (
                        <EmployeeRadioRow
                          employee={selectedEvaluator}
                          checked
                          onChange={() => setSelectedEvaluator(null)}
                        />
                      ) : null}
                    </div>
                    <EmployeePagination
                      pagination={evaluatorEmployeesQuery.data?.pagination}
                      page={evaluatorPage}
                      onPageChange={setEvaluatorPage}
                    />
                  </>
                )}
              </div>
            ) : null}

            {isExternalCustomer ? (
              <div className="border-t border-border pt-4">
                <h4 className="text-sm font-semibold text-text-primary">
                  مشخصات مشتری خارجی
                </h4>
                {departmentsQuery.isLoading ? (
                  <InlineLoading label="در حال بررسی واحد فروش..." />
                ) : departmentsQuery.error ? (
                  <QueryError
                    error={departmentsQuery.error}
                    fallback="بررسی واحد فروش انجام نشد."
                  />
                ) : !salesDepartment ? (
                  <p className="mt-2 rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs text-warning">
                    برای ارزیابی مشتری برون‌سازمانی، ابتدا یک واحد فروش فعال
                    تعریف کنید.
                  </p>
                ) : (
                  <>
                    <p className="mt-1 text-xs text-text-secondary">
                      کارکنان واحد «{salesDepartment.name}» به‌عنوان افراد مورد
                      ارزیابی انتخاب می‌شوند.
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className="text-xs font-semibold text-text-secondary">
                        نام مشتری
                        <Input
                          maxLength={200}
                          value={externalContact.displayName}
                          onChange={(event) =>
                            setExternalContact((current) => ({
                              ...current,
                              displayName: event.currentTarget.value,
                            }))
                          }
                          className={fieldClassName}
                        />
                      </label>
                      <label className="text-xs font-semibold text-text-secondary">
                        ایمیل مشتری
                        <Input
                          type="email"
                          maxLength={255}
                          value={externalContact.email}
                          onChange={(event) =>
                            setExternalContact((current) => ({
                              ...current,
                              email: event.currentTarget.value,
                            }))
                          }
                          className={fieldClassName}
                        />
                      </label>
                      <label className="text-xs font-semibold text-text-secondary">
                        سازمان مشتری (اختیاری)
                        <Input
                          maxLength={300}
                          value={externalContact.organization}
                          onChange={(event) =>
                            setExternalContact((current) => ({
                              ...current,
                              organization: event.currentTarget.value,
                            }))
                          }
                          className={fieldClassName}
                        />
                      </label>
                      <label className="text-xs font-semibold text-text-secondary">
                        تلفن (اختیاری)
                        <Input
                          maxLength={50}
                          value={externalContact.phone}
                          onChange={(event) =>
                            setExternalContact((current) => ({
                              ...current,
                              phone: event.currentTarget.value,
                            }))
                          }
                          className={fieldClassName}
                        />
                      </label>
                    </div>
                  </>
                )}
              </div>
            ) : null}

            {isTopDown ? (
              <TopDownDepartmentScopePicker
                companyId={companyId}
                departments={departments}
                departmentsLoading={departmentsQuery.isLoading}
                departmentsError={departmentsQuery.error}
                selectedDepartmentIds={selectedDepartmentIds}
                onSelectedDepartmentIdsChange={setSelectedDepartmentIds}
                selectedEmployeeIds={selectedEmployeeIds}
                onSelectedEmployeeIdsChange={setSelectedEmployeeIds}
              />
            ) : (
              <>
                <div className="border-t border-border pt-4">
                  <h3 className="text-sm font-bold text-text-primary">
                    چه کسانی ارزیابی شوند؟
                  </h3>
                  {isExternalCustomer ? (
                    <p className="mt-1 text-xs text-text-secondary">
                      فقط کارکنان واحد فروش را انتخاب کنید.
                    </p>
                  ) : (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <SelectionRadio
                        checked={scope === "DEPARTMENTS"}
                        onChange={() => setScope("DEPARTMENTS")}
                        title="واحدهای سازمانی"
                        description="یک یا چند واحد به‌همراه زیرمجموعه‌ها"
                      />
                      <SelectionRadio
                        checked={scope === "EMPLOYEES"}
                        onChange={() => setScope("EMPLOYEES")}
                        title="افراد مشخص"
                        description="انتخاب یک یا چند کارمند"
                      />
                    </div>
                  )}
                </div>

                {scope === "DEPARTMENTS" ? (
                  <div className="border-t border-border pt-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-semibold text-text-primary">
                          انتخاب واحدهای سازمانی
                        </h4>
                        <p className="mt-1 text-xs text-text-secondary">
                          انتخاب هر واحد، همهٔ زیرمجموعه‌های آن را هم شامل
                          می‌شود.
                        </p>
                      </div>
                    </div>
                    {departmentsQuery.isLoading ? (
                      <InlineLoading label="در حال دریافت واحدهای سازمانی..." />
                    ) : departmentsQuery.error ? (
                      <QueryError
                        error={departmentsQuery.error}
                        fallback="دریافت واحدهای سازمانی انجام نشد."
                      />
                    ) : departments.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-border p-4 text-xs text-text-secondary">
                        واحد سازمانی فعالی برای انتخاب وجود ندارد.
                      </p>
                    ) : (
                      <div className="max-h-80 space-y-2 overflow-y-auto rounded-xl border border-border p-2">
                        {departments.map((department) => (
                          <DepartmentSelectionCard
                            key={department.id}
                            companyId={companyId}
                            department={department}
                            departments={departments}
                            relationship={relationship}
                            checked={selectedDepartmentIds.includes(
                              department.id,
                            )}
                            onChange={() =>
                              setSelectedDepartmentIds((current) =>
                                toggleSelection(current, department.id),
                              )
                            }
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}

                {scope === "EMPLOYEES" ? (
                  <div className="border-t border-border pt-4">
                    <label className="block text-xs font-semibold text-text-secondary">
                      جست‌وجوی نام یا کد کارمندی
                      <Input
                        value={employeeSearch}
                        onChange={(event) => {
                          setEmployeePage(1);
                          setEmployeeSearch(event.currentTarget.value);
                        }}
                        placeholder="نام یا کد کارمندی"
                        className={fieldClassName}
                      />
                    </label>
                    {employeesQuery.isLoading ? (
                      <InlineLoading label="در حال دریافت کارکنان..." />
                    ) : employeesQuery.error ? (
                      <QueryError
                        error={employeesQuery.error}
                        fallback="دریافت کارکنان انجام نشد."
                      />
                    ) : (
                      <>
                        <div className="mt-3 space-y-2">
                          {activeEmployees.length === 0 ? (
                            <p className="rounded-lg border border-dashed border-border p-4 text-xs text-text-secondary">
                              کارمند فعالی با این جست‌وجو پیدا نشد.
                            </p>
                          ) : (
                            activeEmployees.map((employee) =>
                              isExternalCustomer ? (
                                <EmployeeRadioRow
                                  key={employee.id}
                                  employee={employee}
                                  checked={selectedEmployeeIds.includes(
                                    employee.id,
                                  )}
                                  onChange={() =>
                                    setSelectedEmployeeIds([employee.id])
                                  }
                                />
                              ) : (
                                <EmployeeSelectionRow
                                  key={employee.id}
                                  employee={employee}
                                  relationship={relationship}
                                  checked={selectedEmployeeIds.includes(
                                    employee.id,
                                  )}
                                  onChange={() =>
                                    setSelectedEmployeeIds((current) =>
                                      toggleSelection(current, employee.id),
                                    )
                                  }
                                />
                              ),
                            )
                          )}
                        </div>
                        <EmployeePagination
                          pagination={employeesQuery.data?.pagination}
                          page={employeePage}
                          onPageChange={setEmployeePage}
                        />
                      </>
                    )}
                    {selectedEmployeeIds.length > 0 ? (
                      <p className="mt-2 text-xs text-text-secondary">
                        {toFarsiNumber(String(selectedEmployeeIds.length))} فرد
                        انتخاب شده
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </>
            )}
          </section>
          {!canSubmit ? (
            <p className="text-xs text-danger" role="status">
              {isTopDown
                ? "برای ادامه، یک واحد سازمانی انتخاب کنید (یا در بخش اختیاری، افراد مشخص)."
                : "برای ادامه، دست‌کم یک واحد سازمانی یا فرد انتخاب کنید."}
            </p>
          ) : null}
        </CycleForm>
      </div>
    </section>
  );
}

function SelectionRadio({
  checked,
  onChange,
  title,
  description,
}: {
  checked: boolean;
  onChange: () => void;
  title: string;
  description: string;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 ${
        checked
          ? "border-primary/50 bg-primary-light/20"
          : "border-border bg-surface"
      }`}
    >
      <input
        type="radio"
        checked={checked}
        onChange={onChange}
        className="mt-0.5 size-4 accent-primary"
      />
      <span>
        <span className="block text-xs font-bold text-text-primary">
          {title}
        </span>
        <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
          {description}
        </span>
      </span>
    </label>
  );
}

function DepartmentSelectionCard({
  companyId,
  department,
  departments,
  relationship,
  checked,
  onChange,
}: {
  companyId: string;
  department: EvaluationDepartment;
  departments: EvaluationDepartment[];
  relationship: ParticipantSelection["relationship"];
  checked: boolean;
  onChange: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [page, setPage] = useState(1);
  const membersQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "departments",
      department.id,
      "members",
    ],
    enabled: expanded,
    queryFn: () => listAllEvaluationEmployees(companyId, "", department.id),
  });
  const sortedMembers = useMemo(
    () =>
      sortEmployeesByManagerHierarchy(
        (membersQuery.data?.data ?? []).filter(
          (employee) => employee.employmentStatus === "ACTIVE",
        ),
      ),
    [membersQuery.data?.data],
  );
  const totalMemberPages = Math.max(1, Math.ceil(sortedMembers.length / 100));
  const safeMemberPage = Math.min(page, totalMemberPages);
  const members = sortedMembers.slice(
    (safeMemberPage - 1) * 100,
    safeMemberPage * 100,
  );
  const effectiveManager = findDepartmentManager(department, departments);
  const managerName = effectiveManager?.manager
    ? `${effectiveManager.manager.firstName ?? ""} ${effectiveManager.manager.lastName ?? ""}`.trim()
    : null;
  const managerLabel = managerName
    ? `${
        effectiveManager?.departmentId === department.id
          ? "مدیر واحد"
          : "مدیر واحد بالادست"
      }: ${managerName}`
    : department.resolvedManager?.ambiguous
      ? "مدیر نامشخص (چند انتساب فعال)"
      : department.managerPositionId
        ? "سمت مدیر خالی است"
        : "مدیری برای این واحد تعریف نشده";

  return (
    <article className="rounded-xl border border-border bg-surface p-3">
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          aria-label={`انتخاب واحد ${department.name}`}
          className="mt-1 size-4 shrink-0 accent-primary"
        />
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((current) => !current)}
          className="flex min-w-0 flex-1 items-start gap-2 text-right"
        >
          <span className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text-primary">
              {department.name}
            </p>
            <p className="mt-1 text-xs text-text-secondary">{managerLabel}</p>
            {department.parentId ? (
              <p className="mt-1 text-xs text-text-secondary">
                زیرمجموعهٔ{" "}
                {departments.find((item) => item.id === department.parentId)
                  ?.name ?? "واحد بالادست"}
              </p>
            ) : null}
          </span>
          <ChevronDown
            className={`mt-0.5 size-4 shrink-0 text-text-secondary transition-transform ${expanded ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
      </div>
      {expanded ? (
        <div className="mt-3 border-t border-border pt-3">
          {membersQuery.isLoading ? (
            <InlineLoading label="در حال دریافت اعضای واحد..." />
          ) : membersQuery.error ? (
            <QueryError
              error={membersQuery.error}
              fallback="دریافت اعضای واحد انجام نشد."
            />
          ) : members.length === 0 ? (
            <p className="text-xs text-text-secondary">
              عضو فعالی برای این واحد پیدا نشد.
            </p>
          ) : (
            <ul className="space-y-2">
              {members.map((employee) => (
                <li
                  key={employee.id}
                  className="rounded-lg bg-background px-3 py-2 text-xs"
                >
                  <p className="font-semibold text-text-primary">
                    {employeeLabel(employee)}
                  </p>
                  <p className="mt-1 text-text-secondary">
                    واحد:{" "}
                    {employee.orgContext?.workDepartmentName ?? department.name}
                    {" · "}مدیر مستقیم:{" "}
                    {employee.orgContext?.directManagerName ?? "مشخص نیست"}
                    {employee.orgContext?.positionTitle
                      ? ` · سمت: ${employee.orgContext.positionTitle}`
                      : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <EmployeePagination
            pagination={membersQuery.data?.pagination}
            page={safeMemberPage}
            onPageChange={setPage}
            totalPages={totalMemberPages}
          />
        </div>
      ) : null}
      {relationship === "BOTTOM_UP" && !effectiveManager?.manager ? (
        <p className="mt-2 text-xs text-warning">
          برای ارزیابی ارزیابی توسط کارکنان، این واحد به مدیر فعال و مشخص نیاز دارد.
        </p>
      ) : null}
    </article>
  );
}

function EmployeeSelectionRow({
  employee,
  relationship,
  checked,
  onChange,
}: {
  employee: EvaluationEmployee;
  relationship: ParticipantSelection["relationship"];
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="mt-1 size-4 shrink-0 accent-primary"
      />
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-text-primary">
          {employeeLabel(employee)}
        </span>
        <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
          واحد: {employee.orgContext?.workDepartmentName ?? "مشخص نیست"}
          {" · "}مدیر مستقیم:{" "}
          {employee.orgContext?.directManagerName ?? "مشخص نیست"}
          {employee.orgContext?.positionTitle
            ? ` · سمت: ${employee.orgContext.positionTitle}`
            : ""}
        </span>
        {relationship === "BOTTOM_UP" ? (
          <span className="mt-1 block text-[11px] text-primary">
            گزارش‌های مستقیم این فرد، ارزیاب او خواهند بود.
          </span>
        ) : null}
      </span>
    </label>
  );
}

function EmployeeRadioRow({
  employee,
  checked,
  onChange,
}: {
  employee: EvaluationEmployee;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface p-3">
      <input
        type="radio"
        checked={checked}
        onChange={onChange}
        className="mt-1 size-4 shrink-0 accent-primary"
      />
      <span className="min-w-0">
        <span className="block text-xs font-semibold text-text-primary">
          {employeeLabel(employee)}
        </span>
        <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
          واحد: {employee.orgContext?.workDepartmentName ?? "مشخص نیست"}
          {" · "}مدیر مستقیم:{" "}
          {employee.orgContext?.directManagerName ?? "مشخص نیست"}
        </span>
      </span>
    </label>
  );
}

function EmployeePagination({
  pagination,
  page,
  onPageChange,
  totalPages = pagination?.totalPages,
}: {
  pagination?: EvaluationEmployeePage["pagination"];
  page: number;
  onPageChange: (page: number) => void;
  totalPages?: number;
}) {
  if (!pagination || !totalPages || totalPages <= 1) {
    return null;
  }
  return (
    <PaginationControls
      page={page}
      totalPages={totalPages}
      onPageChange={onPageChange}
      className="mt-2"
    />
  );
}

function CycleList({
  cycles,
  totalCycleCount,
  isTotalCountReady,
  isLoading,
  isRefreshing,
  error,
  statusFilter,
  cycleSearchDraft,
  onCycleSearchChange,
  onStatusChange,
  onClearFilters,
  onSelect,
  onCreate,
}: {
  cycles: EvaluationCycle[];
  totalCycleCount: number;
  isTotalCountReady: boolean;
  isLoading: boolean;
  isRefreshing?: boolean;
  error: unknown;
  statusFilter: EvaluationCycleStatusFilter;
  cycleSearchDraft: string;
  onCycleSearchChange: (value: string) => void;
  onStatusChange: (status: EvaluationCycleStatusFilter) => void;
  onClearFilters: () => void;
  onSelect: (cycleId: string) => void;
  onCreate: () => void;
}) {
  const [page, setPage] = useState(1);

  const sortedCycles = useMemo(
    () => [...cycles].sort((a, b) => b.cycleNumber - a.cycleNumber),
    [cycles],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(sortedCycles.length / CYCLES_PAGE_SIZE),
  );
  const safePage = Math.min(page, totalPages);
  const pageItems = sortedCycles.slice(
    (safePage - 1) * CYCLES_PAGE_SIZE,
    safePage * CYCLES_PAGE_SIZE,
  );

  const hasListFilters =
    Boolean(cycleSearchDraft.trim()) || Boolean(statusFilter);

  const showNoCyclesEver =
    isTotalCountReady && totalCycleCount === 0 && !isLoading && !error;
  const showNoFilterResults =
    isTotalCountReady &&
    totalCycleCount > 0 &&
    sortedCycles.length === 0 &&
    !isLoading &&
    !error;
  const showCatalogLoading =
    !isLoading && !error && sortedCycles.length === 0 && !isTotalCountReady;

  useEffect(() => {
    setPage(1);
  }, [statusFilter, cycleSearchDraft]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const createCycleButton = (
    <Button
      type="button"
      onClick={onCreate}
      className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
    >
      <Plus className="size-4 shrink-0" aria-hidden="true" />
      دوره جدید
    </Button>
  );

  return (
    <section
      className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
      dir="rtl"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h2 className="text-base font-bold text-text-primary">دوره‌ها</h2>
          {isTotalCountReady ? (
            <span className="inline-flex rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-semibold text-text-secondary">
              {toFarsiNumber(String(totalCycleCount))}
            </span>
          ) : null}
          {hasListFilters && sortedCycles.length !== totalCycleCount ? (
            <span className="text-[11px] text-text-secondary" role="status">
              {toFarsiNumber(String(sortedCycles.length))} نتیجه
            </span>
          ) : null}
        </div>
        {createCycleButton}
      </header>

      <div className="border-b border-border px-4 py-3 sm:px-5">
        <EvaluationCyclesListFilterBar
          searchDraft={cycleSearchDraft}
          onSearchDraftChange={onCycleSearchChange}
          statusFilter={statusFilter}
          onStatusFilterChange={onStatusChange}
          onClearAll={onClearFilters}
          isRefreshing={isRefreshing}
        />
      </div>

      <div className="px-4 py-4 sm:px-5 sm:py-5">
        {isLoading ? (
          <div
            className="flex min-h-36 items-center justify-center gap-2 text-sm text-text-secondary"
            role="status"
          >
            <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            در حال دریافت دوره‌ها...
          </div>
        ) : error ? (
          <QueryError error={error} fallback="دریافت دوره‌ها انجام نشد." />
        ) : showCatalogLoading ? (
          <div
            className="flex min-h-24 items-center justify-center gap-2 text-sm text-text-secondary"
            role="status"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            در حال بارگذاری فهرست…
          </div>
        ) : showNoCyclesEver ? (
          <div className="py-4 text-center sm:py-6">
            <CalendarDays
              className="mx-auto size-8 text-text-secondary/80"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-semibold text-text-primary">
              هنوز دوره‌ای ایجاد نشده است
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs leading-6 text-text-secondary">
              برای شروع، اولین دوره مدیریت عملکرد شرکت را ایجاد کنید.
            </p>
            <div className="mt-4 flex justify-center">
              <Button
                type="button"
                onClick={onCreate}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"
              >
                <Plus className="size-4 shrink-0" aria-hidden="true" />
                ایجاد دوره جدید
              </Button>
            </div>
            <ol className="mx-auto mt-6 max-w-md space-y-1.5 text-start text-[11px] leading-5 text-text-secondary">
              <li>۱. در صورت نیاز، از تب «قالب‌های ارزیابی» فرم‌ها را بسازید.</li>
              <li>۲. دوره را ایجاد و تنظیمات را تکمیل کنید.</li>
              <li>۳. پس از آماده‌سازی، دوره را فعال کنید.</li>
            </ol>
          </div>
        ) : showNoFilterResults ? (
          <div className="py-6 text-center">
            <p className="text-sm font-semibold text-text-primary">
              نتیجه‌ای یافت نشد
            </p>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              با جستجو یا فیلتر وضعیت فعلی هیچ دوره‌ای نمایش داده نمی‌شود. عبارت
              را تغییر دهید یا فیلترها را پاک کنید.
            </p>
            <Button
              type="button"
              onClick={onClearFilters}
              className="mt-4 h-10 rounded-xl border border-border bg-background px-4 text-sm font-semibold text-text-secondary"
            >
              پاک کردن فیلترها
            </Button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
            <table className={dataTableClassName}>
              <thead>
                <tr className="border-b border-border text-text-secondary">
                  <th className={dataTableHeadCellClassName}>نام دوره</th>
                  <th className={dataTableHeadCellClassName}>هدف</th>
                  <th className={dataTableHeadCellClassName}>کد</th>
                  <th className={dataTableHeadCellClassName}>شروع</th>
                  <th className={dataTableHeadCellClassName}>پایان</th>
                  <th className={dataTableHeadCellClassName}>روش‌های ارزیابی</th>
                  <th className={dataTableHeadCellClassName}>تخصیص</th>
                  <th className={dataTableHeadCellClassName}>وضعیت</th>
                  <th className={dataTableHeadCellClassName}>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((cycle) => (
                  <tr
                    key={cycle.id}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className={`${dataTableBodyCellClassName} text-start`}>
                      <span className="font-semibold text-text-primary">
                        {cycle.name}
                      </span>
                    </td>
                    <td className={`${dataTableBodyCellClassName} max-w-[14rem] text-start`}>
                      <EvaluationCyclePurposeLine cycle={cycle} />
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <span dir="ltr" className="font-mono text-xs">
                        {formatEvaluationCycleCode(cycle.cycleNumber)}
                      </span>
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {formatCycleDate(cycle.startDate)}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {formatCycleDate(cycle.endDate)}
                    </td>
                    <td className={`${dataTableBodyCellClassName} max-w-[12rem] text-start text-xs text-text-primary`}>
                      {formatCycleEnabledRelationships(cycle.enabledRelationships)}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      {cycle.assignmentCount !== undefined
                        ? toFarsiNumber(String(cycle.assignmentCount))
                        : "—"}
                    </td>
                    <td className={`${dataTableBodyCellClassName} min-w-[10rem] text-start`}>
                      <EvaluationCycleStatusBadge status={cycle.status} />
                      {cycle.status === "ACTIVE" ? (
                        (() => {
                          const operational =
                            resolveEvaluationCycleOperationalDisplayForCycle(
                              cycle,
                            );
                          return operational ? (
                            <EvaluationCycleOperationalStatus
                              display={operational}
                              compact
                            />
                          ) : null;
                        })()
                      ) : null}
                    </td>
                    <td className={dataTableBodyCellClassName}>
                      <div className={tableActionsClassName}>
                        {cycle.status === "DRAFT" ? (
                          <TableActionButton
                            icon={Pencil}
                            label="ویرایش و تخصیص"
                            tone="primary"
                            onClick={() => onSelect(cycle.id)}
                          />
                        ) : (
                          <TableActionButton
                            icon={Eye}
                            label="مشاهده دوره مدیریت عملکرد"
                            tone="neutral"
                            onClick={() => onSelect(cycle.id)}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
              <p className="text-xs text-text-secondary" role="status">
                صفحه {toFarsiNumber(String(safePage))} از{" "}
                {toFarsiNumber(String(totalPages))}
                {hasListFilters ? (
                  <>
                    {" · "}
                    {toFarsiNumber(String(sortedCycles.length))} دوره فیلترشده
                  </>
                ) : null}
              </p>
              <PaginationControls
                page={safePage}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </footer>
          </>
        )}
      </div>
    </section>
  );
}

function CycleDetail({
  companyId,
  cycleId,
  fallbackCycle,
  initialSelection: _initialSelection,
  onAssignmentsCommitted,
  onBack,
}: {
  companyId: string;
  cycleId: string;
  fallbackCycle: EvaluationCycle;
  initialSelection: ParticipantSelection | null;
  onAssignmentsCommitted: () => void;
  onBack: () => void;
}) {
  void _initialSelection;
  const queryClient = useQueryClient();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [syncRelationship, setSyncRelationship] =
    useState<ParticipantSelection["relationship"]>("TOP_DOWN");
  const [syncEvaluatorEmployeeId, setSyncEvaluatorEmployeeId] = useState("");
  const [syncEvaluatorName, setSyncEvaluatorName] = useState("");
  const [syncExternalContact, setSyncExternalContact] = useState({
    displayName: "",
    email: "",
  });
  const [selectedDepartmentIds, setSelectedDepartmentIds] = useState<string[]>(
    [],
  );
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [employeePage, setEmployeePage] = useState(1);
  const [employeeSearch, setEmployeeSearch] = useState("");

  const cycleQuery = useQuery({
    queryKey: ["evaluation", companyId, "cycles", cycleId],
    enabled: Boolean(companyId && cycleId),
    queryFn: () => getEvaluationCycle(companyId, cycleId),
  });
  const assignmentsQuery = useQuery({
    queryKey: ["evaluation", companyId, "cycles", cycleId, "assignments"],
    enabled: Boolean(companyId && cycleId),
    queryFn: () => listEvaluationAssignments(companyId, cycleId),
  });
  const overviewQuery = useQuery({
    queryKey: ["evaluation", companyId, "cycles", cycleId, "assignment-overview"],
    enabled: Boolean(companyId && cycleId),
    queryFn: () => getEvaluationCycleAssignmentOverview(companyId, cycleId),
  });
  const departmentsQuery = useQuery({
    queryKey: ["evaluation", companyId, "departments"],
    enabled: Boolean(companyId),
    queryFn: () => listEvaluationDepartments(companyId),
  });
  const salesDepartmentId = departmentsQuery.data?.find(
    (department) => department.isSalesUnit,
  )?.id;
  const employeesQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "employees",
      syncRelationship,
      salesDepartmentId,
      employeePage,
      employeeSearch,
    ],
    enabled: Boolean(
      companyId &&
      (syncRelationship !== "EXTERNAL_CUSTOMER" || salesDepartmentId),
    ),
    queryFn: () =>
      listEvaluationEmployees(
        companyId,
        employeePage,
        employeeSearch.trim(),
        syncRelationship === "EXTERNAL_CUSTOMER"
          ? salesDepartmentId
          : undefined,
      ),
  });

  const cycle = cycleQuery.data ?? fallbackCycle;
  const assignments = assignmentsQuery.data ?? [];
  const operationalDisplay = useMemo(() => {
    const overview = overviewQuery.data;
    return resolveEvaluationCycleOperationalDisplayForCycle(cycle, overview
      ? {
          operational: overview.operational,
          totals: overview.totals,
        }
      : undefined);
  }, [cycle, overviewQuery.data]);
  const activeEmployees = useMemo(
    () =>
      (employeesQuery.data?.data ?? []).filter(
        (employee) => employee.employmentStatus === "ACTIVE",
      ),
    [employeesQuery.data],
  );

  const refreshCycleData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["evaluation", companyId, "cycles"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["evaluation", companyId, "cycles", cycleId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["evaluation", companyId, "cycles", cycleId, "assignments"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["evaluation", companyId, "cycles", cycleId, "readiness"],
      }),
    ]);
  };

  const deleteCycleMutation = useMutation({
    mutationFn: () => deleteEvaluationCycle(companyId, cycleId),
    onSuccess: async () => {
      toast.success("دورهٔ پیش‌نویس حذف شد.");
      setIsDeleteModalOpen(false);
      await queryClient.invalidateQueries({
        queryKey: ["evaluation", companyId, "cycles"],
      });
      onBack();
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "حذف دوره انجام نشد.")),
  });
  const syncMutation = useMutation({
    mutationFn: () =>
      syncEvaluationParticipants(companyId, cycleId, {
        relationship: syncRelationship,
        departmentIds: selectedDepartmentIds,
        employeeIds: selectedEmployeeIds,
        ...(["PEER", "INTERNAL_CUSTOMER"].includes(syncRelationship)
          ? { evaluatorEmployeeId: syncEvaluatorEmployeeId }
          : {}),
        ...(syncRelationship === "EXTERNAL_CUSTOMER"
          ? { externalContact: syncExternalContact }
          : {}),
      }),
    onSuccess: async (result) => {
      toast.success(
        `${toFarsiNumber(String(result.addedCount))} تخصیص جدید ایجاد شد؛ ${toFarsiNumber(String(result.skippedExistingCount))} مورد تکراری بود.`,
      );
      if ((result.skippedNoValidEvaluatorCount ?? 0) > 0) {
        toast.warning(
          `${toFarsiNumber(
            String(result.skippedNoValidEvaluatorCount),
          )} تخصیص به‌دلیل نبود ارزیاب معتبر ایجاد نشد.`,
        );
      }
      await refreshCycleData();
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "همگام‌سازی مشمولین انجام نشد.")),
  });
  const canEdit = cycle.status === "DRAFT";
  const requiresInternalEvaluator =
    syncRelationship === "PEER" || syncRelationship === "INTERNAL_CUSTOMER";
  const isExternalCustomer = syncRelationship === "EXTERNAL_CUSTOMER";
  const hasParticipantSelection =
    (isExternalCustomer
      ? selectedEmployeeIds.length > 0 && Boolean(salesDepartmentId)
      : selectedDepartmentIds.length > 0 || selectedEmployeeIds.length > 0) &&
    (!requiresInternalEvaluator || Boolean(syncEvaluatorEmployeeId)) &&
    (!isExternalCustomer ||
      Boolean(
        syncExternalContact.displayName.trim() &&
        syncExternalContact.email.trim(),
      ));
  const employeesPagination = employeesQuery.data?.pagination;
  const changeSyncRelationship = (
    nextRelationship: ParticipantSelection["relationship"],
  ) => {
    if (
      syncRelationship === "EXTERNAL_CUSTOMER" &&
      nextRelationship !== "EXTERNAL_CUSTOMER"
    ) {
      setSelectedEmployeeIds([]);
    }
    setSyncRelationship(nextRelationship);
    setEmployeePage(1);
    setEmployeeSearch("");
    if (nextRelationship === "EXTERNAL_CUSTOMER") {
      setSelectedDepartmentIds([]);
      setSelectedEmployeeIds([]);
    }
    if (
      nextRelationship !== "PEER" &&
      nextRelationship !== "INTERNAL_CUSTOMER"
    ) {
      setSyncEvaluatorEmployeeId("");
    }
  };

  return (
    <section className="space-y-5 p-4 sm:p-6" dir="rtl">
      {canEdit ? (
        <>
          <div className="mb-2 flex flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-danger/40 px-3 text-xs font-semibold text-danger hover:bg-danger/10"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              حذف پیش‌نویس
            </Button>
          </div>
          <EvaluationCycleComposer
            companyId={companyId}
            cycle={cycle}
            onCancel={onBack}
            onCompleted={async () => {
              await refreshCycleData();
              onAssignmentsCommitted();
            }}
          />
        </>
      ) : (
        <>
          <Button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs font-semibold text-text-secondary hover:bg-background"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            بازگشت به فهرست
          </Button>
          <header className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <EvaluationCycleInfoPanel
              cycle={cycle}
              formatDate={(value) => formatCycleDate(value ?? "", true)}
              showPhaseDeadlines
              operationalDisplay={operationalDisplay}
            />
          </header>
        </>
      )}

      <section
        hidden
        aria-hidden="true"
        className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
      >
        <div className="flex items-start gap-3">
          <Users
            className="mt-0.5 size-5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div>
            <h3 className="font-bold text-text-primary">مشمولین دوره</h3>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              روش را انتخاب کنید و سپس واحدها یا افراد موردنظر را مشخص کنید. با
              انتخاب واحد، زیرمجموعه‌های آن هم در دامنه قرار می‌گیرند. تخصیص‌های
              موجود دوباره ساخته نمی‌شوند.
            </p>
          </div>
        </div>
        {canEdit ? (
          <div className="mt-4 space-y-4">
            <label className="block text-xs font-semibold text-text-secondary">
              روش ارزیابی
              <Select
                value={syncRelationship}
                onChange={(event) =>
                  changeSyncRelationship(
                    event.currentTarget
                      .value as ParticipantSelection["relationship"],
                  )
                }
                className={fieldClassName}
              >
                <option value="TOP_DOWN">
                  ارزیابی توسط مدیر؛ مدیر مستقیم ارزیابی می‌کند
                </option>
                <option value="BOTTOM_UP">
                  ارزیابی توسط کارکنان؛ اعضا مدیر را ارزیابی می‌کنند
                </option>
                <option value="PEER">همکار به همکار</option>
                <option value="INTERNAL_CUSTOMER">مشتری درون‌سازمانی</option>
                <option value="EXTERNAL_CUSTOMER">مشتری برون‌سازمانی</option>
              </Select>
            </label>
            {requiresInternalEvaluator ? (
              <label className="block text-xs font-semibold text-text-secondary">
                ارزیاب داخلی
                <div className="mt-1">
                  <EvaluationEmployeeSearchPicker
                    companyId={companyId}
                    value={syncEvaluatorEmployeeId}
                    displayName={syncEvaluatorName}
                    onSelect={(id, name) => {
                      setSyncEvaluatorEmployeeId(id);
                      setSyncEvaluatorName(name);
                    }}
                    employeeLabel={employeeLabel}
                    searchPlaceholder="جستجو نام یا کد کارمندی در کل شرکت…"
                  />
                </div>
              </label>
            ) : null}
            {isExternalCustomer ? (
              <>
                <p className="rounded-lg border border-border bg-background p-3 text-xs text-text-secondary">
                  ارزیابی مشتری خارجی فقط برای کارکنان واحد فروش فعال است
                  {salesDepartmentId
                    ? ` (${departmentsQuery.data?.find((department) => department.id === salesDepartmentId)?.name})`
                    : "؛ واحد فروش تعریف نشده است."}
                  .
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-text-secondary">
                    نام مشتری
                    <Input
                      value={syncExternalContact.displayName}
                      onChange={(event) =>
                        setSyncExternalContact((current) => ({
                          ...current,
                          displayName: event.currentTarget.value,
                        }))
                      }
                      className={fieldClassName}
                    />
                  </label>
                  <label className="text-xs font-semibold text-text-secondary">
                    ایمیل مشتری
                    <Input
                      type="email"
                      value={syncExternalContact.email}
                      onChange={(event) =>
                        setSyncExternalContact((current) => ({
                          ...current,
                          email: event.currentTarget.value,
                        }))
                      }
                      className={fieldClassName}
                    />
                  </label>
                </div>
              </>
            ) : null}
            {!isExternalCustomer ? (
              <div>
                <p className="mb-2 text-xs font-semibold text-text-secondary">
                  افزودن بر اساس واحد سازمانی
                </p>
                <p className="mb-2 text-xs text-text-secondary">
                  با انتخاب هر واحد، زیرمجموعه‌های آن هم انتخاب می‌شوند.
                </p>
                {departmentsQuery.isLoading ? (
                  <InlineLoading label="در حال دریافت واحدها..." />
                ) : departmentsQuery.error ? (
                  <QueryError
                    error={departmentsQuery.error}
                    fallback="دریافت واحدهای سازمانی انجام نشد."
                  />
                ) : (departmentsQuery.data ?? []).length === 0 ? (
                  <p className="text-xs text-text-secondary">
                    واحد سازمانی فعالی برای انتخاب وجود ندارد.
                  </p>
                ) : (
                  <div className="flex max-h-36 flex-wrap gap-2 overflow-y-auto rounded-xl border border-border p-3">
                    {(departmentsQuery.data ?? []).map((department) => (
                      <CheckboxChip
                        key={department.id}
                        label={department.name}
                        checked={selectedDepartmentIds.includes(department.id)}
                        onChange={() =>
                          setSelectedDepartmentIds((current) =>
                            toggleSelection(current, department.id),
                          )
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : null}
            <div>
              <label className="block text-xs font-semibold text-text-secondary">
                {isExternalCustomer
                  ? "انتخاب کارکنان واحد فروش"
                  : "جست‌وجو و انتخاب افراد"}
                <Input
                  value={employeeSearch}
                  onChange={(event) => {
                    setEmployeePage(1);
                    setEmployeeSearch(event.currentTarget.value);
                  }}
                  placeholder="نام یا کد کارمندی"
                  className={fieldClassName}
                />
              </label>
              {employeesQuery.isLoading ? (
                <InlineLoading label="در حال دریافت کارکنان..." />
              ) : employeesQuery.error ? (
                <QueryError
                  error={employeesQuery.error}
                  fallback="دریافت کارکنان انجام نشد."
                />
              ) : (
                <>
                  <div className="mt-2 flex max-h-48 flex-wrap gap-2 overflow-y-auto rounded-xl border border-border p-3">
                    {activeEmployees.length === 0 ? (
                      <p className="text-xs text-text-secondary">
                        کارمند فعالی با این جست‌وجو پیدا نشد.
                      </p>
                    ) : (
                      activeEmployees.map((employee) =>
                        isExternalCustomer ? (
                          <EmployeeRadioRow
                            key={employee.id}
                            employee={employee}
                            checked={selectedEmployeeIds.includes(employee.id)}
                            onChange={() =>
                              setSelectedEmployeeIds([employee.id])
                            }
                          />
                        ) : (
                          <CheckboxChip
                            key={employee.id}
                            label={employeeLabel(employee)}
                            checked={selectedEmployeeIds.includes(employee.id)}
                            onChange={() =>
                              setSelectedEmployeeIds((current) =>
                                toggleSelection(current, employee.id),
                              )
                            }
                          />
                        ),
                      )
                    )}
                  </div>
                  {employeesPagination ? (
                    <EmployeePagination
                      pagination={employeesPagination}
                      page={employeePage}
                      onPageChange={(nextPage) => setEmployeePage(nextPage)}
                    />
                  ) : null}
                </>
              )}
              {selectedEmployeeIds.length > 0 ? (
                <p className="mt-2 text-xs text-text-secondary">
                  {toFarsiNumber(String(selectedEmployeeIds.length))} فرد انتخاب
                  شده
                </p>
              ) : null}
            </div>
            <Button
              type="button"
              onClick={() => syncMutation.mutate()}
              disabled={!hasParticipantSelection || syncMutation.isPending}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {syncMutation.isPending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Users className="size-4" aria-hidden="true" />
              )}
              همگام‌سازی مشمولین
            </Button>
          </div>
        ) : (
          <p className="mt-4 rounded-lg bg-background p-3 text-sm text-text-secondary">
            پس از فعال‌شدن دوره، فهرست مشمولین دیگر قابل تغییر نیست.
          </p>
        )}
      </section>

      {!canEdit ? (
        <>
          <EvaluationCycleAssignmentOverviewPanel
            companyId={companyId}
            cycleId={cycleId}
            enabled={!canEdit}
          />
          <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-text-primary">تخصیص‌ها</h3>
                <p className="mt-1 text-xs text-text-secondary">
                  رابطه و ارزیاب را برای هر فرد مشخص کنید.
                </p>
              </div>
              <span className="rounded-full bg-background px-3 py-1 text-xs font-semibold text-text-secondary">
                {toFarsiNumber(String(assignments.length))} تخصیص
              </span>
            </div>
            {assignmentsQuery.isLoading ? (
              <InlineLoading label="در حال دریافت تخصیص‌ها..." />
            ) : assignmentsQuery.error ? (
              <div className="mt-4">
                <QueryError
                  error={assignmentsQuery.error}
                  fallback="دریافت تخصیص‌ها انجام نشد."
                />
              </div>
            ) : assignments.length === 0 ? (
              <div className="mt-4">
                <div className="rounded-xl border border-dashed border-border bg-background p-6 text-center">
                  <p className="text-sm font-semibold text-text-primary">
                    هنوز تخصیصی وجود ندارد
                  </p>
                  <p className="mt-1 text-xs text-text-secondary">
                    از بخش مدیریت تخصیص‌ها پیشنهاد بسازید، ارزیاب‌ها را بازبینی
                    کنید و ثبت نهایی را انجام دهید.
                  </p>
                </div>
              </div>
            ) : (
              <EvaluationCycleAssignmentsTable
                companyId={companyId}
                cycle={cycle}
                assignments={assignments}
              />
            )}
          </section>
        </>
      ) : null}
      <Modal
        isOpen={isDeleteModalOpen}
        title="حذف دورهٔ پیش‌نویس"
        description="این عملیات برگشت‌پذیر نیست."
        onClose={() => setIsDeleteModalOpen(false)}
        closeDisabled={deleteCycleMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setIsDeleteModalOpen(false)}
              disabled={deleteCycleMutation.isPending}
              className="h-10 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => deleteCycleMutation.mutate()}
              disabled={deleteCycleMutation.isPending}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:bg-danger/90 disabled:opacity-50"
            >
              {deleteCycleMutation.isPending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Trash2 className="size-4" aria-hidden="true" />
              )}
              حذف دوره
            </Button>
          </>
        }
      >
        <p className="text-sm leading-7 text-text-secondary">
          دورهٔ «{cycle.name}» و تمام مشمولین و اطلاعات وابستهٔ آن حذف می‌شوند.
          این کار فقط برای دورهٔ پیش‌نویس مجاز است.
        </p>
      </Modal>
    </section>
  );
}

export function CycleDeadline({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-background p-3">
      <dt className="text-xs text-text-secondary">{label}</dt>
      <dd className="mt-1 font-semibold text-text-primary">
        {formatCycleDate(value, true)}
      </dd>
    </div>
  );
}

function CheckboxChip({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="inline-flex max-w-full items-center gap-2 rounded-lg border border-border bg-surface px-2.5 py-2 text-xs text-text-primary">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="size-4 shrink-0 accent-primary"
      />
      <span className="truncate">{label}</span>
    </label>
  );
}

function InlineLoading({ label }: { label: string }) {
  return (
    <div
      className="flex items-center gap-2 py-3 text-xs text-text-secondary"
      role="status"
    >
      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      {label}
    </div>
  );
}

function toggleSelection(values: string[], value: string) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function findDepartmentManager(
  department: EvaluationDepartment,
  departments: EvaluationDepartment[],
) {
  const visited = new Set<string>();
  let current: EvaluationDepartment | undefined = department;
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    if (current.resolvedManager?.managerEmployee) {
      return {
        manager: current.resolvedManager.managerEmployee,
        departmentId: current.id,
      };
    }
    const parentId: string | null = current.parentId;
    current = parentId
      ? departments.find((item) => item.id === parentId)
      : undefined;
  }
  return null;
}

function employeeLabel(employee: EvaluationEmployee) {
  const name =
    `${employee.person.firstName} ${employee.person.lastName}`.trim();
  return employee.employeeCode
    ? `${name} (${toFarsiNumber(employee.employeeCode)})`
    : name;
}

