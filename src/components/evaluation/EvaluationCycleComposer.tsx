import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  LoaderCircle,
  Store,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { EvaluationComposeAssignmentsSection } from "./EvaluationComposeAssignmentsSection";
import { EvaluationCycleReadinessPanel } from "./EvaluationCycleReadinessPanel";
import { EvaluationCycleFormTemplatesSection } from "./EvaluationCycleFormTemplatesSection";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Textarea } from "../ui/Textarea";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { getEvaluationErrorMessage } from "../../evaluation/evaluationErrorCopy";
import {
  EvaluationParticipantScopePanel,
  isScopeReady,
  isValidEmail,
} from "../../evaluation/EvaluationParticipantScopePanel";
import {
  activateEvaluationCycle,
  createEvaluationCycle,
  getEvaluationCycleReadiness,
  listEvaluationAssignments,
  listEvaluationCompanyAdmins,
  listEvaluationDepartments,
  listEvaluationEmployees,
  previewEvaluationParticipants,
  previewEvaluationParticipantsDraft,
  syncEvaluationParticipants,
  updateEvaluationCycle,
  type EvaluationAssignmentSource,
  type EvaluationCycle,
  type EvaluationEmployee,
  type EvaluationRelationship,
} from "../../evaluation/api";
import {
  cycleFormValid,
  cycleFormValidForAssignmentPreview,
  cycleToFormValues,
  CYCLE_PURPOSE_MAX_LENGTH,
  emptyCycleFormValues,
  toCycleInput,
  validateCyclePhaseDeadlines,
  type CycleFormValues,
} from "../../evaluation/cycleFormUtils";
import { evaluationRelationshipLabels } from "../../evaluation/evaluationRelationshipLabels";
import {
  loadEmployeesInTopDownScope,
  shouldShowBottomUpAllEvaluateUnitManagerOption,
} from "../../evaluation/topDownScopeEmployees";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

const fieldClassName =
  "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

const textareaFieldClassName =
  "mt-1 min-h-[6rem] w-full resize-y rounded-xl border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

const relationshipOptions: {
  value: EvaluationRelationship;
  title: string;
  hint: string;
  icon: typeof Users;
}[] = [
  {
    value: "TOP_DOWN",
    title: "ارزیابی توسط مدیر",
    hint: "مدیر واحد یا گزارش‌دهی مستقیم، ارزیاب می‌شود.",
    icon: ArrowDown,
  },
  {
    value: "BOTTOM_UP",
    title: "ارزیابی توسط کارکنان",
    hint: "زیردستان، مدیر انتخاب‌شده را ارزیابی می‌کنند.",
    icon: ArrowUp,
  },
  {
    value: "PEER",
    title: "همکار",
    hint: "ارزیاب دستی برای هر فرد.",
    icon: Users,
  },
  {
    value: "INTERNAL_CUSTOMER",
    title: "مشتری داخلی",
    hint: "ارزیاب از واحد دیگر.",
    icon: Building2,
  },
  {
    value: "EXTERNAL_CUSTOMER",
    title: "مشتری خارجی",
    hint: "کارکنان واحد فروش، افراد انتخاب‌شده از سازمان را ارزیابی می‌کنند.",
    icon: Store,
  },
];

type ComposeRow = {
  key: string;
  evaluateeEmployeeId: string;
  evaluateeName: string;
  evaluateeDepartmentName: string | null;
  evaluateePositionTitle: string | null;
  evaluatorEmployeeId: string;
  evaluatorName: string;
  source: EvaluationAssignmentSource;
  warningCode: string | null;
  externalDisplayName: string;
  externalEmail: string;
  externalOrganization: string;
  externalPhone: string;
};

type EvaluationCycleComposerProps = {
  companyId: string;
  cycle?: EvaluationCycle | null;
  onCompleted: (cycleId: string) => void;
  onCancel: () => void;
};

export function EvaluationCycleComposer({
  companyId,
  cycle,
  onCompleted,
  onCancel,
}: EvaluationCycleComposerProps) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<CycleFormValues>(
    cycle ? cycleToFormValues(cycle) : emptyCycleFormValues(),
  );
  const [relationship, setRelationship] =
    useState<EvaluationRelationship>("TOP_DOWN");
  const [departmentIds, setDepartmentIds] = useState<string[]>([]);
  const [employeeIds, setEmployeeIds] = useState<string[]>([]);
  const [rows, setRows] = useState<ComposeRow[]>([]);
  const [bottomUpAllEvaluateUnitManager, setBottomUpAllEvaluateUnitManager] =
    useState(false);
  const [topDownAllEvaluatedByUnitManager, setTopDownAllEvaluatedByUnitManager] =
    useState(false);
  const [pendingTopDownMode, setPendingTopDownMode] = useState<
    boolean | null
  >(null);
  const [isTopDownModeModalOpen, setIsTopDownModeModalOpen] = useState(false);
  const [seedEvaluatorEmployeeId, setSeedEvaluatorEmployeeId] = useState("");
  const [externalContact, setExternalContact] = useState({
    displayName: "",
    email: "",
  });
  const [isActivateModalOpen, setIsActivateModalOpen] = useState(false);
  const [formTemplateByRelationship, setFormTemplateByRelationship] = useState<
    Record<string, string>
  >(cycle?.formTemplateByRelationship ?? {});
  const [previewAnnouncement, setPreviewAnnouncement] = useState("");
  const silentPreviewRef = useRef(false);
  const skipAutoPreviewRef = useRef(Boolean(cycle?.id));
  const rowsLengthRef = useRef(0);
  rowsLengthRef.current = rows.length;

  const departmentsQuery = useQuery({
    queryKey: ["evaluation", companyId, "departments"],
    queryFn: () => listEvaluationDepartments(companyId),
    enabled: Boolean(companyId),
  });
  const departments = departmentsQuery.data ?? [];

  useEffect(() => {
    if (relationship !== "BOTTOM_UP" || !bottomUpAllEvaluateUnitManager) {
      return;
    }
    if (
      !shouldShowBottomUpAllEvaluateUnitManagerOption(
        departmentIds,
        employeeIds,
        departments,
      )
    ) {
      setBottomUpAllEvaluateUnitManager(false);
      setRows([]);
    }
  }, [
    relationship,
    departmentIds,
    employeeIds,
    departments,
    bottomUpAllEvaluateUnitManager,
  ]);
  const salesDepartmentId = departments.find((d) => d.isSalesUnit)?.id;

  const companyAdminsQuery = useQuery({
    queryKey: ["evaluation", companyId, "company-admins"],
    enabled:
      Boolean(companyId) &&
      (relationship === "TOP_DOWN" || relationship === "BOTTOM_UP"),
    queryFn: () => listEvaluationCompanyAdmins(companyId),
  });
  const companyAdmins = companyAdminsQuery.data ?? [];

  const fallbackReviewersQuery = useQuery({
    queryKey: ["evaluation", companyId, "compose-fallback-reviewers"],
    enabled:
      Boolean(companyId) &&
      relationship !== "TOP_DOWN" &&
      relationship !== "BOTTOM_UP",
    queryFn: () => listEvaluationEmployees(companyId, 1, ""),
  });
  const fallbackReviewers = (fallbackReviewersQuery.data?.data ?? []).filter(
    (e) => e.employmentStatus === "ACTIVE",
  );

  const existingAssignmentsQuery = useQuery({
    queryKey: ["evaluation", companyId, "cycles", cycle?.id, "assignments"],
    enabled: Boolean(cycle?.id),
    queryFn: () => listEvaluationAssignments(companyId, cycle!.id),
  });

  useEffect(() => {
    if (!cycle?.id || !existingAssignmentsQuery.data?.length) return;
    setRows(
      existingAssignmentsQuery.data.map((a, index) => ({
        key: a.id ?? `load-${index}`,
        evaluateeEmployeeId: a.evaluateeEmployeeId,
        evaluateeName: a.evaluatee?.name ?? a.evaluateeEmployeeId.slice(0, 8),
        evaluateeDepartmentName: null,
        evaluateePositionTitle: null,
        evaluatorEmployeeId: a.evaluatorEmployeeId ?? "",
        evaluatorName: a.evaluatorEmployee?.name ?? "",
        source: (a.orgSnapshot?.assignmentSource as EvaluationAssignmentSource) ?? "MANUAL",
        warningCode: a.evaluatorEmployeeId ? null : "EVALUATOR_REQUIRED",
        externalDisplayName: "",
        externalEmail: "",
        externalOrganization: "",
        externalPhone: "",
      })),
    );
  }, [cycle?.id, existingAssignmentsQuery.data]);

  useEffect(() => {
    setFormTemplateByRelationship(cycle?.formTemplateByRelationship ?? {});
  }, [cycle?.id, cycle?.formTemplateByRelationship]);

  const readinessQuery = useQuery({
    queryKey: ["evaluation", companyId, "cycles", cycle?.id, "readiness"],
    enabled: Boolean(cycle?.id),
    queryFn: () => getEvaluationCycleReadiness(companyId, cycle!.id),
  });

  const scopeReady = isScopeReady(
    relationship,
    departmentIds,
    employeeIds,
    salesDepartmentId,
    seedEvaluatorEmployeeId,
  );

  const scopeDepartmentIds = departmentIds;

  const scopeEmployeesQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "compose-scope-employees",
      relationship,
      scopeDepartmentIds,
      employeeIds,
    ],
    enabled: Boolean(companyId) && scopeReady,
    queryFn: () =>
      loadEmployeesInTopDownScope(
        companyId,
        scopeDepartmentIds,
        employeeIds,
        false,
      ).then((map) => [...map.values()]),
  });
  const scopeEmployees = scopeEmployeesQuery.data ?? [];

  const previewMutation = useMutation({
    mutationFn: async () => {
      const bottomUpUseExplicitEmployees =
        relationship === "BOTTOM_UP" && employeeIds.length > 0;
      const base = {
        relationship,
        departmentIds: bottomUpUseExplicitEmployees ? [] : departmentIds,
        employeeIds,
        includeDescendants: false,
        startDate: values.startDate,
      };
      const selection = {
        relationship: base.relationship,
        departmentIds: base.departmentIds,
        employeeIds: base.employeeIds,
        includeDescendants: base.includeDescendants,
        bottomUpAllEvaluateUnitManager:
          relationship === "BOTTOM_UP"
            ? bottomUpAllEvaluateUnitManager
            : undefined,
        topDownAllEvaluatedByUnitManager:
          relationship === "TOP_DOWN"
            ? topDownAllEvaluatedByUnitManager
            : undefined,
      };
      const preview = cycle?.id
        ? await previewEvaluationParticipants(companyId, cycle.id, selection)
        : await previewEvaluationParticipantsDraft(companyId, {
            ...selection,
            startDate: base.startDate,
          });
      const employeeById = await loadEmployeesInTopDownScope(
        companyId,
        departmentIds,
        employeeIds,
        false,
      );
      return { preview, employeeById };
    },
    onSuccess: ({ preview, employeeById }) => {
      const seedEmp = fallbackReviewers.find(
        (e) => e.id === seedEvaluatorEmployeeId,
      );
      const adminById = new Map(companyAdmins.map((item) => [item.id, item]));
      setRows((currentRows) => {
        const manualByEvaluatee = new Map(
          currentRows
            .filter((row) => row.source === "MANUAL" && row.evaluatorEmployeeId)
            .map((row) => [row.evaluateeEmployeeId, row]),
        );
        return preview.assignments.map((p, index) => {
          const meta = employeeById.get(p.evaluateeEmployeeId);
          const applySeed =
            seedEvaluatorEmployeeId &&
            ["PEER", "INTERNAL_CUSTOMER"].includes(relationship) &&
            seedEvaluatorEmployeeId !== p.evaluateeEmployeeId;
          let evaluatorEmployeeId = applySeed
            ? seedEvaluatorEmployeeId
            : (p.evaluatorEmployeeId ?? "");
          let evaluatorName = applySeed
            ? seedEmp
              ? employeeLabel(seedEmp)
              : adminById.get(seedEvaluatorEmployeeId)
                ? employeeLabel(adminById.get(seedEvaluatorEmployeeId)!)
                : ""
            : (p.evaluator?.name ?? "");
          let source: EvaluationAssignmentSource = applySeed
            ? "MANUAL"
            : p.source;
          let warningCode = applySeed ? null : p.warningCode;

          const manualRow = manualByEvaluatee.get(p.evaluateeEmployeeId);
          if (manualRow && !applySeed) {
            evaluatorEmployeeId = manualRow.evaluatorEmployeeId;
            evaluatorName = manualRow.evaluatorName;
            source = "MANUAL";
            warningCode =
              manualRow.evaluatorEmployeeId &&
              manualRow.evaluatorEmployeeId !== p.evaluateeEmployeeId
                ? null
                : manualRow.warningCode;
          }

          return {
            key: `p-${p.evaluateeEmployeeId}-${evaluatorEmployeeId}-${index}`,
            evaluateeEmployeeId: p.evaluateeEmployeeId,
            evaluateeName: p.evaluatee?.name ?? p.evaluateeEmployeeId.slice(0, 8),
            evaluateeDepartmentName: meta?.orgContext?.workDepartmentName ?? null,
            evaluateePositionTitle: meta?.orgContext?.positionTitle ?? null,
            evaluatorEmployeeId,
            evaluatorName,
            source,
            warningCode,
            externalDisplayName: externalContact.displayName,
            externalEmail: externalContact.email,
            externalOrganization: "",
            externalPhone: "",
          };
        });
      });
      const message = `${toFarsiNumber(String(preview.summary.validCount))} تخصیص معتبر از ${toFarsiNumber(String(preview.summary.assignmentCount))} پیشنهاد`;
      setPreviewAnnouncement(message);
      if (!silentPreviewRef.current) {
        toast.success(message);
      }
      silentPreviewRef.current = false;
      if (rowsLengthRef.current === 0) {
        document
          .getElementById("compose-assign")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    onError: (e) =>
      toast.error(getEvaluationErrorMessage(e, "محاسبهٔ تخصیص‌ها ناموفق بود")),
  });

  const { incompleteCount, validRowCount } = useMemo(() => {
    const duplicateKeys = new Set<string>();
    let valid = 0;
    for (const row of rows) {
      const complete = Boolean(
        row.evaluatorEmployeeId &&
          row.evaluatorEmployeeId !== row.evaluateeEmployeeId,
      );
      const key = `${row.evaluateeEmployeeId}:${row.evaluatorEmployeeId}`;
      if (!complete || duplicateKeys.has(key)) {
        continue;
      }
      duplicateKeys.add(key);
      valid += 1;
    }
    return { incompleteCount: rows.length - valid, validRowCount: valid };
  }, [rows, relationship]);

  const formTemplateRelationships = useMemo(() => {
    if (cycle?.id && readinessQuery.data) {
      return readinessQuery.data.requiredRelationships ?? [];
    }
    if (relationship !== "TOP_DOWN") {
      return [relationship];
    }
    return [];
  }, [cycle?.id, readinessQuery.data, relationship]);

  const localFormTemplatesReady = useMemo(() => {
    if (formTemplateRelationships.length === 0) {
      return true;
    }
    return formTemplateRelationships.every((key) =>
      Boolean(formTemplateByRelationship[key]),
    );
  }, [formTemplateRelationships, formTemplateByRelationship]);

  const assertFormTemplatesSelected = () => {
    if (localFormTemplatesReady) {
      return;
    }
    const missing = formTemplateRelationships.filter(
      (key) => !formTemplateByRelationship[key],
    );
    const labels = missing
      .map((key) => evaluationRelationshipLabels[key] ?? key)
      .join("، ");
    throw new Error(
      `برای ${labels} فرم ارزیابی انتخاب نشده است. از بخش «اختصاص فرم» یک فرم انتخاب کنید.`,
    );
  };

  const persistCycle = async (): Promise<EvaluationCycle> => {
    const input = {
      ...toCycleInput(values),
      formTemplateByRelationship:
        Object.keys(formTemplateByRelationship).length > 0
          ? formTemplateByRelationship
          : undefined,
    };
    if (cycle?.id) {
      return updateEvaluationCycle(companyId, cycle.id, input);
    }
    return createEvaluationCycle(companyId, input);
  };

  const persistAssignments = async (cycleId: string) => {
    await syncEvaluationParticipants(companyId, cycleId, {
      relationship,
      departmentIds,
      topDownAllEvaluatedByUnitManager:
        relationship === "TOP_DOWN"
          ? topDownAllEvaluatedByUnitManager
          : undefined,
      bottomUpAllEvaluateUnitManager:
        relationship === "BOTTOM_UP"
          ? bottomUpAllEvaluateUnitManager
          : undefined,
      assignments: rows.map((row) => ({
        evaluateeEmployeeId: row.evaluateeEmployeeId,
        source: row.source,
        evaluatorEmployeeId: row.evaluatorEmployeeId,
      })),
    });
  };

  const activateMutation = useMutation({
    mutationFn: async () => {
      assertFormTemplatesSelected();
      const saved = await persistCycle();
      await persistAssignments(saved.id);
      const readiness = await getEvaluationCycleReadiness(companyId, saved.id);
      if (!readiness.canActivate) {
        const problems: string[] = [];
        if (readiness.assignmentCount === 0) {
          problems.push("هیچ تخصیصی روی سرور ثبت نشد");
        }
        if (readiness.missingEvaluatorCount > 0) {
          problems.push("برای بعضی تخصیص‌ها ارزیاب مشخص نیست");
        }
        if (readiness.missingRelationshipCount > 0) {
          problems.push("نوع روش بعضی تخصیص‌ها نامشخص است");
        }
        for (const rel of readiness.requiredRelationships) {
          if (!readiness.templatesByRelationship[rel]?.ready) {
            problems.push(
              `فرم «${evaluationRelationshipLabels[rel] ?? rel}» در دوره ذخیره نشده یا معتبر نیست`,
            );
          }
        }
        if (readiness.cycleStatus !== "DRAFT") {
          problems.push("دوره دیگر پیش‌نویس نیست");
        }
        throw new Error(
          problems.length > 0
            ? problems.join("؛ ")
            : "دوره هنوز برای فعال‌سازی آماده نیست.",
        );
      }
      return activateEvaluationCycle(companyId, saved.id);
    },
    onSuccess: async (saved) => {
      toast.success("دوره فعال شد و ارزیابی آغاز می‌شود.");
      await queryClient.invalidateQueries({ queryKey: ["evaluation", companyId] });
      onCompleted(saved.id);
    },
    onError: (e) =>
      toast.error(
        getEvaluationErrorMessage(e, "فعال‌سازی دوره انجام نشد."),
      ),
  });

  const canCalculate =
    cycleFormValidForAssignmentPreview(values) && scopeReady;
  const canSave =
    cycleFormValid(values) && validRowCount > 0 && incompleteCount === 0;
  const busy = activateMutation.isPending || previewMutation.isPending;
  const showFormSelectionError =
    relationship !== "TOP_DOWN" &&
    !localFormTemplatesReady &&
    canSave;

  const localAssignmentReady =
    validRowCount > 0 && incompleteCount === 0 && cycleFormValid(values);

  const autoPreviewKey = useMemo(
    () =>
      JSON.stringify({
        relationship,
        departmentIds,
        employeeIds,
        bottomUpAllEvaluateUnitManager,
        topDownAllEvaluatedByUnitManager,
        seedEvaluatorEmployeeId,
        externalContact,
        startDate: values.startDate,
      }),
    [
      relationship,
      departmentIds,
      employeeIds,
      bottomUpAllEvaluateUnitManager,
      topDownAllEvaluatedByUnitManager,
      seedEvaluatorEmployeeId,
      externalContact,
      values.startDate,
    ],
  );

  useEffect(() => {
    if (skipAutoPreviewRef.current) {
      if (existingAssignmentsQuery.isLoading) {
        return;
      }
      skipAutoPreviewRef.current = false;
      if ((existingAssignmentsQuery.data?.length ?? 0) > 0) {
        return;
      }
    }
    if (!canCalculate) {
      return;
    }
    const timer = window.setTimeout(() => {
      silentPreviewRef.current = true;
      previewMutation.mutate();
    }, 800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounced scope preview
  }, [autoPreviewKey, canCalculate]);

  const requestActivate = () => {
    if (!localFormTemplatesReady) {
      try {
        assertFormTemplatesSelected();
      } catch (error) {
        toast.error(getEvaluationErrorMessage(error, "فرم ارزیابی انتخاب نشده."));
        return;
      }
    }
    const deadlineError = validateCyclePhaseDeadlines(values);
    if (deadlineError) {
      toast.error(deadlineError);
      return;
    }
    if (!cycleFormValid(values)) {
      toast.error(
        "نام دوره، هدف (تا ۵۰۰ کاراکتر) و همهٔ تاریخ‌ها را تکمیل کنید.",
      );
      return;
    }
    if (!canSave) {
      toast.error("تخصیص‌ها را کامل کنید.");
      return;
    }
    setIsActivateModalOpen(true);
  };

  const confirmActivate = () => {
    setIsActivateModalOpen(false);
    activateMutation.mutate();
  };

  const requestTopDownModeChange = (nextValue: boolean) => {
    if (nextValue === topDownAllEvaluatedByUnitManager) {
      return;
    }
    const hasManual = rows.some((row) => row.source === "MANUAL");
    if (hasManual && rows.length > 0) {
      setPendingTopDownMode(nextValue);
      setIsTopDownModeModalOpen(true);
      return;
    }
    setTopDownAllEvaluatedByUnitManager(nextValue);
    setRows([]);
  };

  const confirmTopDownModeChange = () => {
    if (pendingTopDownMode !== null) {
      setTopDownAllEvaluatedByUnitManager(pendingTopDownMode);
      setRows([]);
    }
    setPendingTopDownMode(null);
    setIsTopDownModeModalOpen(false);
  };

  return (
    <div className="space-y-6" dir="rtl">
     

      <div
        role="status"
        aria-live="polite"
        className="sr-only"
      >
        {previewAnnouncement}
      </div>

      {scopeReady && rows.length === 0 && previewMutation.isPending ? (
        <p
          className="rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-text-secondary"
          role="status"
        >
          در حال محاسبهٔ تخصیص‌ها بر اساس دامنهٔ انتخاب‌شده…
        </p>
      ) : null}

      {scopeReady &&
      rows.length === 0 &&
      !previewMutation.isPending &&
      canCalculate ? (
        <p className="rounded-xl border border-border bg-background px-4 py-3 text-sm text-text-secondary">
          دامنه آماده است؛ پیشنهاد تخصیص به‌زودی خودکار نمایش داده می‌شود.
        </p>
      ) : null}

      <Modal
        isOpen={isTopDownModeModalOpen}
        title="تغییر نحوهٔ تخصیص"
        description="برخی ارزیاب‌ها به‌صورت دستی تغییر کرده‌اند."
        onClose={() => {
          setIsTopDownModeModalOpen(false);
          setPendingTopDownMode(null);
        }}
        footer={
          <>
            <Button
              type="button"
              onClick={() => {
                setIsTopDownModeModalOpen(false);
                setPendingTopDownMode(null);
              }}
              className="min-h-11 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={confirmTopDownModeChange}
              className="min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
            >
              اعمال و بازتولید پیشنهادها
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          با تغییر حالت، تخصیص‌های پیشنهادی دوباره محاسبه می‌شوند و تغییرات
          دستی قبلی جایگزین می‌شوند. ادامه می‌دهید؟
        </p>
      </Modal>

      <Modal
        isOpen={isActivateModalOpen}
        title="فعال‌سازی دوره"
        description="پس از فعال‌سازی، شرکت‌کنندگان به ارزیابی دعوت می‌شوند."
        onClose={() => setIsActivateModalOpen(false)}
        closeDisabled={activateMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setIsActivateModalOpen(false)}
              disabled={activateMutation.isPending}
              className="min-h-11 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              بازگشت
            </Button>
            <Button
              type="button"
              onClick={confirmActivate}
              disabled={activateMutation.isPending}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
            >
              {activateMutation.isPending ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              تأیید فعال‌سازی
            </Button>
          </>
        }
      >
        <ul className="space-y-2 text-sm text-text-secondary">
          <li>
            · {toFarsiNumber(String(validRowCount))} تخصیص معتبر در فرم ذخیره
            می‌شود.
          </li>
          <li>· نام دوره: {values.name || "—"}</li>
          {!localFormTemplatesReady ? (
            <li className="text-danger">
              · برای روش‌های غیر از «بالا به پایین» انتخاب فرم الزامی است.
            </li>
          ) : null}
          {readinessQuery.data && !readinessQuery.data.canActivate ? (
            <li className="text-warning">
              · قبل از فعال‌سازی، موارد آمادگی در پایین صفحه را تکمیل کنید.
            </li>
          ) : null}
        </ul>
      </Modal>

      <div className="space-y-5">
          <section
            id="compose-cycle"
            className="scroll-mt-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
          >
            <h3 className="text-sm font-bold text-text-primary">مشخصات ارزیابی</h3>
            <div
              id="compose-cycle-fields"
              className="relative z-20 mt-4 space-y-3"
            >
              <label className="block text-xs font-semibold text-text-secondary">
                نام ارزیابی
                <Input
                  value={values.name}
                  onChange={(e) => {
                    const name = e.currentTarget?.value ?? "";
                    setValues((c) => ({ ...c, name }));
                  }}
                  className={fieldClassName}
                />
              </label>
              <label className="block text-xs font-semibold text-text-secondary">
                هدف ارزیابی
                <Textarea
                  value={values.purpose}
                  maxLength={CYCLE_PURPOSE_MAX_LENGTH}
                  onChange={(e) => {
                    const purpose = e.currentTarget.value;
                    setValues((c) => ({ ...c, purpose }));
                  }}
                  className={textareaFieldClassName}
                />
                <span className="mt-1 block text-[11px] font-normal text-text-secondary">
                  {toFarsiNumber(String(values.purpose.trim().length))} /{" "}
                  {toFarsiNumber(String(CYCLE_PURPOSE_MAX_LENGTH))} کاراکتر
                </span>
              </label>
            </div>
            <div
              id="compose-cycle-dates"
              className="relative z-0 mt-6 grid gap-3 border-t border-border pt-5 sm:grid-cols-2"
            >
              <p className="sm:col-span-2 text-xs font-semibold text-text-secondary">
                تاریخ‌های دوره و مهلت فازها
              </p>
              <label className="text-xs font-semibold text-text-secondary">
                شروع
                <PersianDatePicker
                  openOnFocus={false}
                  zIndex={200}
                  value={values.startDate}
                  onChange={(v) => setValues((c) => ({ ...c, startDate: v }))}
                  className={fieldClassName}
                />
              </label>
              <label className="text-xs font-semibold text-text-secondary">
                پایان
                <PersianDatePicker
                  openOnFocus={false}
                  zIndex={200}
                  value={values.endDate}
                  onChange={(v) => setValues((c) => ({ ...c, endDate: v }))}
                  className={fieldClassName}
                />
              </label>
              <label className="text-xs font-semibold text-text-secondary">
                مهلت اولیه
                <PersianDatePicker
                  openOnFocus={false}
                  zIndex={200}
                  includeTime
                  value={values.initialEndsAt}
                  onChange={(v) =>
                    setValues((c) => ({ ...c, initialEndsAt: v }))
                  }
                  className={fieldClassName}
                />
              </label>
              <label className="text-xs font-semibold text-text-secondary">
                مهلت حین دوره
                <PersianDatePicker
                  openOnFocus={false}
                  zIndex={200}
                  includeTime
                  value={values.duringEndsAt}
                  onChange={(v) =>
                    setValues((c) => ({ ...c, duringEndsAt: v }))
                  }
                  className={fieldClassName}
                />
              </label>
              <label className="sm:col-span-2 text-xs font-semibold text-text-secondary">
                مهلت نهایی
                <PersianDatePicker
                  openOnFocus={false}
                  zIndex={200}
                  includeTime
                  value={values.finalEndsAt}
                  onChange={(v) =>
                    setValues((c) => ({ ...c, finalEndsAt: v }))
                  }
                  className={fieldClassName}
                />
              </label>
            </div>
          </section>

          <section
            id="compose-scope"
            className="scroll-mt-4 space-y-5 rounded-2xl border border-border bg-surface p-4 sm:p-5"
          >
            <div>
            <h3 className="text-sm font-bold text-text-primary">روش ارزیابی</h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {relationshipOptions.map(({ value, title, hint, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={relationship === value}
                  onClick={() => {
                    setRelationship(value);
                    setDepartmentIds([]);
                    setEmployeeIds([]);
                    setSeedEvaluatorEmployeeId("");
                    setRows([]);
                    setTopDownAllEvaluatedByUnitManager(false);
                    setBottomUpAllEvaluateUnitManager(false);
                    if (value === "EXTERNAL_CUSTOMER") {
                      setDepartmentIds([]);
                    }
                  }}
                  className={`rounded-xl border p-3 text-right transition ${
                    relationship === value
                      ? "border-primary bg-primary-light/20"
                      : "border-border hover:border-primary/30"
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <Icon className="size-4 text-primary" aria-hidden="true" />
                    {title}
                  </span>
                  <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
                    {hint}
                  </span>
                </button>
              ))}
            </div>
            </div>
            <div>
            <h3 className="text-sm font-bold text-text-primary">دامنه در سازمان</h3>
            <p className="mt-1 text-xs text-text-secondary">
              واحدها را در درخت زیر تیک بزنید؛ اعضای همان واحد خودکار انتخاب
              می‌شوند.
            </p>
            <EvaluationParticipantScopePanel
              companyId={companyId}
              relationship={relationship}
              departments={departments}
              departmentsLoading={departmentsQuery.isLoading}
              departmentsError={departmentsQuery.error}
              departmentIds={departmentIds}
              onDepartmentIdsChange={(ids) => {
                setDepartmentIds(ids);
                setRows([]);
              }}
              employeeIds={employeeIds}
              onEmployeeIdsChange={(ids) => {
                setEmployeeIds(ids);
                setRows([]);
              }}
              seedEvaluatorEmployeeId={seedEvaluatorEmployeeId}
              onSeedEvaluatorEmployeeIdChange={setSeedEvaluatorEmployeeId}
              externalContact={externalContact}
              onExternalContactChange={(value) => {
                setExternalContact(value);
                setRows([]);
              }}
              excludeEvaluateeEmployeeIds={
                relationship === "TOP_DOWN"
                  ? companyAdmins.map((admin) => admin.id)
                  : []
              }
              bottomUpAllEvaluateUnitManager={bottomUpAllEvaluateUnitManager}
              onBottomUpAllEvaluateUnitManagerChange={(value) => {
                setBottomUpAllEvaluateUnitManager(value);
                setRows([]);
              }}
            />
            </div>
          </section>

          {formTemplateRelationships.length > 0 ? (
            <EvaluationCycleFormTemplatesSection
              companyId={companyId}
              requiredRelationships={formTemplateRelationships}
              formTemplateByRelationship={formTemplateByRelationship}
              onChange={(next) => {
                setFormTemplateByRelationship(next);
                if (cycle?.id) {
                  void updateEvaluationCycle(companyId, cycle.id, {
                    formTemplateByRelationship: next,
                  }).then(() => readinessQuery.refetch());
                }
              }}
              readiness={readinessQuery.data}
            />
          ) : null}

          <EvaluationComposeAssignmentsSection
            companyId={companyId}
            relationship={relationship}
            departments={departments}
            departmentIds={departmentIds}
            startDate={values.startDate}
            rows={rows}
            onRowsChange={setRows}
            scopeEmployees={scopeEmployees}
            companyAdmins={companyAdmins}
            fallbackReviewers={fallbackReviewers}
            employeeLabel={employeeLabel}
            scopeReady={scopeReady}
            bottomUpAllEvaluateUnitManager={bottomUpAllEvaluateUnitManager}
            onBottomUpAllEvaluateUnitManagerChange={(value) => {
              setBottomUpAllEvaluateUnitManager(value);
              setRows([]);
            }}
            topDownAllEvaluatedByUnitManager={topDownAllEvaluatedByUnitManager}
            onTopDownAllEvaluatedByUnitManagerChange={requestTopDownModeChange}
          />

          <EvaluationCycleReadinessPanel
            cycleId={cycle?.id}
            localAssignmentReady={localAssignmentReady}
            localValidCount={validRowCount}
            localIncompleteCount={incompleteCount}
            readiness={readinessQuery.data}
            readinessLoading={readinessQuery.isLoading}
            localFormTemplateRelationships={formTemplateRelationships}
            formTemplateByRelationship={formTemplateByRelationship}
            relationship={relationship}
            formSelectionError={showFormSelectionError}
            scopeReady={scopeReady}
            cycleFormPreviewReady={cycleFormValidForAssignmentPreview(values)}
            cycleFormActivationReady={cycleFormValid(values)}
          />
      </div>

     

      <footer className=" bottom-0 z-10 -mx-1   px-1 py-4 backdrop-blur-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
          <Button
            type="button"
            disabled={!canSave || busy}
            onClick={requestActivate}
            className="inline-flex min-h-11 min-w-[11rem] items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {activateMutation.isPending ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="size-4" aria-hidden="true" />
            )}
            فعال‌سازی دوره
          </Button>
        </div>
      </footer>
    </div>
  );
}

function employeeLabel(employee: EvaluationEmployee) {
  const name = `${employee.person.firstName} ${employee.person.lastName}`.trim();
  return employee.employeeCode
    ? `${name} (${toFarsiNumber(employee.employeeCode)})`
    : name;
}