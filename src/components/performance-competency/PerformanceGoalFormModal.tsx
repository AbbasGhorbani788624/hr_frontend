import { Textarea } from "../ui/Textarea";
import { Select } from "../ui/Select";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "../../lib/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { ExpectationsSidePanel } from "./ExpectationsSidePanel";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { Input } from "../ui/Input";
import { PersianNumberInput } from "../ui/PersianNumberInput";
import { scopeLabel } from "./labels";
import type { OrgScope } from "./types";
import { useOrgEntityOptions } from "./useOrgEntityOptions";
import {
  publishGoalsProfileIfNeeded,
  resolveProfileForGoalMutation,
} from "./resolveGoalsProfile";
import { entityProfilesQueryKey } from "./entityProfileApi";
import {
  dataSourceOptions,
  defaultUnitForType,
  directionOptions,
  emptyGoalForm,
  frequencyOptions,
  measurementTypeOptions,
  newQualitativeCriterion,
  performanceGoalScopes,
  qualitativeLevelOptions,
  unitOptionsForMeasurementType,
  type PerformanceGoalFormValues,
} from "./goalFormConstants";
import {
  buildGoalApiPayload,
  buildSimpleGoalApiPayload,
  goalDefinitionCode,
  validateOrganizationalSimpleGoalForm,
  validatePerformanceGoalForm,
  type GoalFormErrors,
} from "./goalFormValidation";
import type { GoalDefinition } from "./types";

type PerformanceGoalFormModalProps = {
  companyId: string;
  companyName: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialScope?: OrgScope;
  initialOwnerId?: string;
  initialOwnerIds?: string[];
  initialOwnerLabels?: { id: string; name: string }[];
  onBatchOwnersCompleted?: (employeeIds: string[]) => void;
  editGoalId?: string | null;
  prefillValues?: PerformanceGoalFormValues | null;
  persistMode?: "api" | "callback";
  onPersist?: (values: PerformanceGoalFormValues) => void;
  /** هاب انتظارات: فقط عنوان و شرح، بدون KPI و AI. */
  simpleOrganizationalMode?: boolean;
  presentation?: "modal" | "sidePanel";
};

class PartialEmployeeGoalSaveError extends Error {
  readonly completedEmployeeIds: string[];
  readonly failedEmployeeId: string;
  readonly originalError: unknown;

  constructor(
    completedEmployeeIds: string[],
    failedEmployeeId: string,
    originalError: unknown,
  ) {
    super("Employee goal batch only partially completed");
    this.completedEmployeeIds = completedEmployeeIds;
    this.failedEmployeeId = failedEmployeeId;
    this.originalError = originalError;
  }
}

function FormSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 border-b border-border pb-5 last:border-b-0 last:pb-0">
      <h3 className="text-sm font-bold text-text-primary">{title}</h3>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

const GOAL_FORM_ID = "performance-goal-form";

function FieldHint({ children }: { children: string }) {
  return <p className="text-[11px] leading-4 text-text-secondary">{children}</p>;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-xs text-danger" role="alert">
      {message}
    </p>
  );
}

const fieldClass =
  "h-10 w-full min-w-0 rounded-xl border border-border bg-background px-3 text-sm text-text-primary";

const textareaClass =
  "w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary";

function FormField({
  label,
  required,
  hint,
  error,
  children,
  className = "",
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <span className="text-sm font-medium leading-5 text-text-primary">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </span>
      {children}
      {hint ? <FieldHint>{hint}</FieldHint> : null}
      <FieldError message={error} />
    </div>
  );
}

export function PerformanceGoalFormModal({
  companyId,
  companyName,
  isOpen,
  onClose,
  onSuccess,
  initialScope = "COMPANY",
  initialOwnerId,
  initialOwnerIds = [],
  initialOwnerLabels = [],
  onBatchOwnersCompleted,
  editGoalId = null,
  prefillValues = null,
  persistMode = "api",
  onPersist,
  simpleOrganizationalMode = false,
  presentation = "modal",
}: PerformanceGoalFormModalProps) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<PerformanceGoalFormValues>(() =>
    emptyGoalForm(companyId, initialScope),
  );
  const [errors, setErrors] = useState<GoalFormErrors>({});
  const [submitError, setSubmitError] = useState("");

  const isEdit = Boolean(editGoalId);
  const isEmployeeBatch = !isEdit && initialScope === "EMPLOYEE" && initialOwnerIds.length > 0;

  const goalQuery = useQuery({
    queryKey: ["company", companyId, "goal-definition", editGoalId],
    enabled: isOpen && Boolean(editGoalId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: GoalDefinition }>(
          `/companies/${encodeURIComponent(companyId)}/goal-definitions/${encodeURIComponent(editGoalId!)}`,
        )
      ).data.data,
  });

  useEffect(() => {
    if (!isOpen) return;
    if (editGoalId && goalQuery.data) {
      const g = goalQuery.data;
      setValues({
        scope: initialScope,
        ownerId: initialOwnerId ?? (initialScope === "COMPANY" ? companyId : ""),
        title: g.title,
        description: g.description ?? "",
        kpi: g.kpi ?? "",
        measurementType: (g.measurementType as PerformanceGoalFormValues["measurementType"]) ?? "",
        unit: g.unit ?? "",
        baselineValue: g.baselineValue != null ? String(g.baselineValue) : "",
        targetValue: g.targetValue != null ? String(g.targetValue) : "",
        measurementDirection:
          (g.measurementDirection as PerformanceGoalFormValues["measurementDirection"]) ?? "",
        qualitativeCriteria: (g.qualitativeCriteria ?? []).map((row) => ({
          localId: row.id,
          title: row.title,
          description: row.description ?? "",
          achievementLevel: row.achievementLevel as QualitativeCriterionDraft["achievementLevel"],
        })),
        dataSource: (g.dataSource as PerformanceGoalFormValues["dataSource"]) ?? "",
        dataSourceOther: g.dataSourceOther ?? "",
        validFrom: g.validFrom ?? "",
        validTo: g.validTo ?? "",
        measurementFrequency:
          (g.measurementFrequency as PerformanceGoalFormValues["measurementFrequency"]) ?? "",
        weight: g.weight != null ? String(g.weight) : "",
        initialStatus: g.status === "ACTIVE" ? "ACTIVE" : "DRAFT",
      });
      return;
    }
    if (!editGoalId) {
      const owner =
        initialOwnerId ??
        (initialScope === "COMPANY" ? companyId : "");
      if (prefillValues) {
        setValues({
          ...prefillValues,
          scope: initialScope,
          ownerId: owner,
        });
        return;
      }
      setValues(emptyGoalForm(companyId, initialScope));
      setValues((prev) => ({
        ...prev,
        scope: initialScope,
        ownerId: owner,
        initialStatus: "ACTIVE",
      }));
    }
  }, [
    isOpen,
    editGoalId,
    goalQuery.data,
    companyId,
    initialScope,
    initialOwnerId,
    prefillValues,
  ]);

  const { options: ownerOptions } = useOrgEntityOptions(
    companyId,
    values.scope,
    companyName,
    !isEmployeeBatch,
  );

  const unitOptions = useMemo(
    () => unitOptionsForMeasurementType(values.measurementType),
    [values.measurementType],
  );

  const showNumericBlock =
    values.measurementType && values.measurementType !== "QUALITATIVE";
  const showQualitative = values.measurementType === "QUALITATIVE";

  const saveMutation = useMutation({
    mutationFn: async () => {
      const validation = simpleOrganizationalMode
        ? validateOrganizationalSimpleGoalForm(values)
        : validatePerformanceGoalForm(values);
      setErrors(validation);
      if (Object.keys(validation).length > 0) {
        throw new Error("validation");
      }

      if (persistMode === "callback" && onPersist) {
        onPersist(values);
        return { profileIds: [], completedEmployeeIds: [] };
      }

      const payload = simpleOrganizationalMode
        ? buildSimpleGoalApiPayload(values)
        : buildGoalApiPayload(values);

      if (isEdit && editGoalId) {
        await api.patch(
          `/companies/${encodeURIComponent(companyId)}/goal-definitions/${encodeURIComponent(editGoalId)}`,
          payload,
        );
        if (
          !simpleOrganizationalMode &&
          values.initialStatus === "ACTIVE" &&
          goalQuery.data?.status !== "ACTIVE"
        ) {
          await api.post(
            `/companies/${encodeURIComponent(companyId)}/goal-definitions/${encodeURIComponent(editGoalId)}/approve`,
          );
        }
        return { profileIds: [], completedEmployeeIds: [] };
      }

      const ownerIds =
        values.scope === "COMPANY"
          ? [companyId]
          : isEmployeeBatch
            ? initialOwnerIds
            : [values.ownerId];
      const completedEmployeeIds: string[] = [];
      const profileIds: string[] = [];

      for (const ownerId of ownerIds) {
        try {
          const { profileId, needsApply } = await resolveProfileForGoalMutation(
            companyId,
            values.scope,
            ownerId,
          );
          await api.post(
            `/companies/${encodeURIComponent(companyId)}/entity-profiles/${encodeURIComponent(profileId)}/goal-definitions`,
            simpleOrganizationalMode
              ? payload
              : { ...payload, initialStatus: "ACTIVE" },
          );
          await publishGoalsProfileIfNeeded(companyId, profileId, needsApply);
          profileIds.push(profileId);
          if (isEmployeeBatch) completedEmployeeIds.push(ownerId);
        } catch (error) {
          if (isEmployeeBatch && completedEmployeeIds.length > 0) {
            throw new PartialEmployeeGoalSaveError(
              completedEmployeeIds,
              ownerId,
              error,
            );
          }
          throw error;
        }
      }

      return { profileIds, completedEmployeeIds };
    },
    onSuccess: async (result) => {
      toast.success(
        isEdit
          ? "تغییرات هدف ذخیره شد."
          : isEmployeeBatch
            ? `هدف برای ${initialOwnerIds.length} کارمند ثبت شد.`
            : "هدف اضافه شد.",
      );
      if (result?.profileIds.length) {
        await queryClient.invalidateQueries({
          queryKey: ["company", companyId, "entity-profiles"],
        });
        await queryClient.invalidateQueries({
          queryKey: ["company", companyId, "goal-definitions"],
        });
        for (const ownerId of isEmployeeBatch
          ? initialOwnerIds
          : [values.scope === "COMPANY" ? companyId : values.ownerId]) {
          await queryClient.invalidateQueries({
            queryKey: entityProfilesQueryKey(companyId, values.scope, ownerId),
          });
        }
      }
      onSuccess();
      onClose();
    },
    onError: (error) => {
      if (error instanceof Error && error.message === "validation") return;
      if (error instanceof PartialEmployeeGoalSaveError) {
        onBatchOwnersCompleted?.(error.completedEmployeeIds);
        void onSuccess();
        const completedNames = error.completedEmployeeIds
          .map((id) => initialOwnerLabels.find((employee) => employee.id === id)?.name)
          .filter(Boolean);
        const failedName =
          initialOwnerLabels.find((employee) => employee.id === error.failedEmployeeId)
            ?.name ?? "کارمند بعدی";
        const detail = getApiErrorMessage(
          error.originalError,
          "ثبت هدف ناموفق بود.",
        );
        setSubmitError(
          `${completedNames.length} نفر ثبت شدند (${completedNames.join("، ")}). ثبت برای «${failedName}» و افراد بعدی انجام نشد. افراد ثبت‌شده از انتخاب خارج شدند. ${detail}`,
        );
        return;
      }
      setSubmitError(getApiErrorMessage(error, "ذخیره هدف ناموفق بود."));
    },
  });

  const setScope = (scope: OrgScope) => {
    setValues((prev) => ({
      ...prev,
      scope,
      ownerId: scope === "COMPANY" ? companyId : "",
    }));
  };

  const showForm = !(goalQuery.isLoading && isEdit);

  const panelTitle =
    isEdit
      ? "ویرایش هدف عملکردی"
      : simpleOrganizationalMode
        ? "افزودن هدف عملکردی"
        : "ایجاد هدف عملکردی";

  const footerContent =
    showForm ? (
      <>
        <Button
          type="button"
          onClick={onClose}
          disabled={saveMutation.isPending}
          className="h-9 rounded-lg border border-border px-4 text-sm"
        >
          انصراف
        </Button>
        <Button
          type="submit"
          form={GOAL_FORM_ID}
          disabled={saveMutation.isPending}
          className="inline-flex h-9 min-w-28 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm text-white"
        >
          {saveMutation.isPending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          {isEdit ? "ذخیره تغییرات" : "ایجاد هدف"}
          {!isEdit && isEmployeeBatch
            ? ` برای ${initialOwnerIds.length} کارمند`
            : ""}
        </Button>
      </>
    ) : undefined;

  const body =
    goalQuery.isLoading && isEdit ? (
      <LoaderCircle className="mx-auto size-6 animate-spin text-primary" />
    ) : (
        <form
          id={GOAL_FORM_ID}
          className="space-y-5 text-sm"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmitError("");
            void saveMutation.mutate();
          }}
        >
          <FormSection
            title={simpleOrganizationalMode ? "هدف عملکردی" : "۱. اطلاعات اصلی"}
          >
            {!simpleOrganizationalMode ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span>
                  سطح هدف <span className="text-danger">*</span>
                </span>
                <Select
                  value={values.scope}
                  disabled={isEdit || isEmployeeBatch}
                  onChange={(e) => setScope(e.target.value as OrgScope)}
                  className={fieldClass}
                >
                  {performanceGoalScopes.map((scope) => (
                    <option
                      key={scope}
                      value={scope}
                      disabled={scope === "EMPLOYEE" && !isEmployeeBatch}
                    >
                      {scopeLabel[scope]}
                    </option>
                  ))}
                </Select>
              </label>

              <label className="block space-y-1">
                <span>
                  مالک هدف <span className="text-danger">*</span>
                </span>
                {values.scope === "EMPLOYEE" && isEmployeeBatch ? (
                  <div className="space-y-2 rounded-xl border border-primary/20 bg-primary-light/10 p-3">
                    <p className="text-sm font-semibold text-text-primary">
                      این هدف برای {initialOwnerIds.length} کارمند ثبت می‌شود.
                    </p>
                    <ul className="max-h-28 space-y-1 overflow-y-auto text-xs text-text-secondary">
                      {initialOwnerLabels.map((employee) => (
                        <li key={employee.id}>{employee.name}</li>
                      ))}
                    </ul>
                    <Button
                      type="button"
                      onClick={onClose}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      بازگشت به انتخاب کارمند
                    </Button>
                  </div>
                ) : values.scope === "COMPANY" ? (
                  <div className={`flex items-center ${fieldClass} text-text-secondary`}>
                    {companyName || "شرکت جاری"}
                  </div>
                ) : (
                  <Select
                    value={values.ownerId}
                    disabled={isEdit}
                    onChange={(e) =>
                      setValues((p) => ({ ...p, ownerId: e.target.value }))
                    }
                    className={fieldClass}
                  >
                    <option value="">انتخاب کنید…</option>
                    {ownerOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                )}
                <FieldError message={errors.ownerId} />
              </label>
            </div>
            ) : null}

            <label className="block space-y-1">
              <span>
                عنوان <span className="text-danger">*</span>
              </span>
              <Input
                className={fieldClass}
                value={values.title}
                onChange={(e) =>
                  setValues((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="مثلاً کاهش زمان جذب نیرو"
              />
              <FieldError message={errors.title} />
            </label>

          

            <label className="block space-y-1">
              <span>
                توضیحات <span className="text-danger">*</span>
              </span>
              <Textarea
                value={values.description}
                rows={simpleOrganizationalMode ? 4 : 3}
                onChange={(e) =>
                  setValues((p) => ({ ...p, description: e.target.value }))
                }
                placeholder={
                  simpleOrganizationalMode
                    ? "شرح هدف و نتیجهٔ مورد انتظار."
                    : "نتیجه مورد انتظار از تحقق این هدف را توضیح دهید."
                }
                className={textareaClass}
              />
              {!simpleOrganizationalMode ? (
                <FieldHint>
                  شرح باید بر نتیجه مورد انتظار تمرکز داشته باشد، نه لیست وظایف
                  روزمره.
                </FieldHint>
              ) : null}
              <FieldError message={errors.description} />
            </label>
          </FormSection>

          {!simpleOrganizationalMode ? (
          <>
          <FormSection title="۲. شاخص و روش اندازه‌گیری">
            <label className="block space-y-1">
              <span>
                شاخص عملکرد (KPI) <span className="text-danger">*</span>
              </span>
              <Input
                className={fieldClass}
                value={values.kpi}
                onChange={(e) => setValues((p) => ({ ...p, kpi: e.target.value }))}
                placeholder="مثلاً میانگین زمان استخدام"
              />
              <FieldHint>مشخص می‌کند چه چیزی اندازه‌گیری می‌شود.</FieldHint>
              <FieldError message={errors.kpi} />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span>
                  روش اندازه‌گیری <span className="text-danger">*</span>
                </span>
                <Select
                  value={values.measurementType}
                  onChange={(e) => {
                    const measurementType = e.target
                      .value as PerformanceGoalFormValues["measurementType"];
                    setValues((p) => ({
                      ...p,
                      measurementType,
                      unit: defaultUnitForType(measurementType),
                      baselineValue: "",
                      targetValue: "",
                      measurementDirection: "",
                      qualitativeCriteria:
                        measurementType === "QUALITATIVE"
                          ? p.qualitativeCriteria.length
                            ? p.qualitativeCriteria
                            : [newQualitativeCriterion()]
                          : [],
                    }));
                  }}
                  className={fieldClass}
                >
                  <option value="">انتخاب کنید…</option>
                  {measurementTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
                <FieldError message={errors.measurementType} />
              </label>

              {showNumericBlock ? (
                <label className="block space-y-1">
                  <span>
                    واحد اندازه‌گیری <span className="text-danger">*</span>
                  </span>
                  <Select
                    value={values.unit}
                    onChange={(e) =>
                      setValues((p) => ({ ...p, unit: e.target.value }))
                    }
                    className={fieldClass}
                  >
                    <option value="">انتخاب واحد…</option>
                    {unitOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                  <FieldError message={errors.unit} />
                </label>
              ) : null}
            </div>

            {showNumericBlock ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <FormField
                  label="مقدار مبنا"
                  hint="وضعیت فعلی قبل از شروع دوره هدف."
                >
                  <PersianNumberInput
                    className={fieldClass}
                    value={values.baselineValue}
                    onValueChange={(baselineValue) =>
                      setValues((p) => ({ ...p, baselineValue }))
                    }
                    placeholder="مثلاً ۳۰"
                  />
                </FormField>
                <FormField label="مقدار هدف" required error={errors.targetValue}>
                  <PersianNumberInput
                    className={fieldClass}
                    value={values.targetValue}
                    onValueChange={(targetValue) =>
                      setValues((p) => ({ ...p, targetValue }))
                    }
                    placeholder="مثلاً ۲۰"
                  />
                </FormField>
                <FormField
                  label="جهت مطلوب"
                  required
                  error={errors.measurementDirection}
                >
                  <Select
                    value={values.measurementDirection}
                    onChange={(e) =>
                      setValues((p) => ({
                        ...p,
                        measurementDirection: e.target
                          .value as PerformanceGoalFormValues["measurementDirection"],
                      }))
                    }
                    className={fieldClass}
                  >
                    <option value="">انتخاب…</option>
                    {directionOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
            ) : null}

            {showQualitative ? (
              <div className="space-y-3 rounded-xl border border-dashed border-border p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-text-primary">معیارهای تحقق کیفی</p>
                  <Button
                    type="button"
                    onClick={() =>
                      setValues((p) => ({
                        ...p,
                        qualitativeCriteria: [
                          ...p.qualitativeCriteria,
                          newQualitativeCriterion(),
                        ],
                      }))
                    }
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2 text-xs"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    معیار
                  </Button>
                </div>
                {values.qualitativeCriteria.map((row) => (
                  <div
                    key={row.localId}
                    className="grid gap-2 rounded-lg border border-border bg-background p-3 sm:grid-cols-2"
                  >
                    <Input
                      className={fieldClass}
                      value={row.title}
                      placeholder="عنوان معیار"
                      onChange={(e) =>
                        setValues((p) => ({
                          ...p,
                          qualitativeCriteria: p.qualitativeCriteria.map((item) =>
                            item.localId === row.localId
                              ? { ...item, title: e.target.value }
                              : item,
                          ),
                        }))
                      }
                    />
                    <Select
                      value={row.achievementLevel}
                      onChange={(e) =>
                        setValues((p) => ({
                          ...p,
                          qualitativeCriteria: p.qualitativeCriteria.map((item) =>
                            item.localId === row.localId
                              ? {
                                  ...item,
                                  achievementLevel: e.target
                                    .value as typeof row.achievementLevel,
                                }
                              : item,
                          ),
                        }))
                      }
                      className={fieldClass}
                    >
                      {qualitativeLevelOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                    <Textarea
                      value={row.description}
                      rows={2}
                      placeholder="توضیحات"
                      className={`sm:col-span-2 ${textareaClass}`}
                      onChange={(e) =>
                        setValues((p) => ({
                          ...p,
                          qualitativeCriteria: p.qualitativeCriteria.map((item) =>
                            item.localId === row.localId
                              ? { ...item, description: e.target.value }
                              : item,
                          ),
                        }))
                      }
                    />
                    <div className="sm:col-span-2 flex justify-end">
                      <Button
                        type="button"
                        className="inline-flex items-center gap-1 text-xs text-danger"
                        onClick={() =>
                          setValues((p) => ({
                            ...p,
                            qualitativeCriteria: p.qualitativeCriteria.filter(
                              (item) => item.localId !== row.localId,
                            ),
                          }))
                        }
                      >
                        <Trash2 className="size-3.5" />
                        حذف
                      </Button>
                    </div>
                  </div>
                ))}
                <FieldError message={errors.qualitativeCriteria} />
              </div>
            ) : null}
          </FormSection>

          <FormSection title="۳. منبع داده">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span>منبع داده</span>
                <Select
                  value={values.dataSource}
                  onChange={(e) =>
                    setValues((p) => ({
                      ...p,
                      dataSource: e.target
                        .value as PerformanceGoalFormValues["dataSource"],
                    }))
                  }
                  className={fieldClass}
                >
                  <option value="">انتخاب کنید…</option>
                  {dataSourceOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </label>
              {values.dataSource === "OTHER" ? (
                <label className="block space-y-1">
                  <span>توضیح منبع</span>
                  <Input
                    className={fieldClass}
                    value={values.dataSourceOther}
                    onChange={(e) =>
                      setValues((p) => ({
                        ...p,
                        dataSourceOther: e.target.value,
                      }))
                    }
                  />
                </label>
              ) : null}
            </div>
          </FormSection>

          <FormSection title="۴. زمان‌بندی">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="تاریخ شروع" required error={errors.validFrom}>
                <PersianDatePicker
                  className={fieldClass}
                  value={values.validFrom}
                  onChange={(validFrom) =>
                    setValues((p) => ({ ...p, validFrom }))
                  }
                />
              </FormField>
              <FormField label="تاریخ پایان" required error={errors.validTo}>
                <PersianDatePicker
                  className={fieldClass}
                  value={values.validTo}
                  onChange={(validTo) => setValues((p) => ({ ...p, validTo }))}
                />
              </FormField>
            </div>
            <FormField
              label="تناوب اندازه‌گیری"
              required
              error={errors.measurementFrequency}
              hint="بازه اعتبار هدف با تناوب اندازه‌گیری متفاوت است؛ مثلاً هدف یک‌ساله می‌تواند ماهانه اندازه‌گیری شود."
            >
              <Select
                value={values.measurementFrequency}
                onChange={(e) =>
                  setValues((p) => ({
                    ...p,
                    measurementFrequency: e.target
                      .value as PerformanceGoalFormValues["measurementFrequency"],
                  }))
                }
                className={fieldClass}
              >
                <option value="">انتخاب کنید…</option>
                {frequencyOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </FormField>
          </FormSection>

          <FormSection title="۵. اهمیت">
            <FormField
              label="وزن هدف (٪)"
              required
              error={errors.weight}
              hint="اهمیت هدف در ارزیابی؛ مجموع وزن اهداف فعال هم‌پوشان نباید از ۱۰۰٪ بیشتر شود."
            >
              <PersianNumberInput
                className={fieldClass}
                value={values.weight}
                onValueChange={(weight) =>
                  setValues((p) => ({ ...p, weight }))
                }
                placeholder="۱ تا ۱۰۰"
              />
            </FormField>
          </FormSection>
          </>
          ) : null}

          {submitError ? (
            <p className="text-sm text-danger" role="alert">
              {submitError}
            </p>
          ) : null}
        </form>
    );

  if (presentation === "sidePanel") {
    return (
      <ExpectationsSidePanel
        isOpen={isOpen}
        onClose={onClose}
        title={panelTitle}
        closeDisabled={saveMutation.isPending}
        footer={footerContent}
      >
        {body}
      </ExpectationsSidePanel>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={panelTitle}
      size="lg"
      closeDisabled={saveMutation.isPending}
      footer={footerContent}
    >
      {body}
    </Modal>
  );
}

type QualitativeCriterionDraft = PerformanceGoalFormValues["qualitativeCriteria"][number];