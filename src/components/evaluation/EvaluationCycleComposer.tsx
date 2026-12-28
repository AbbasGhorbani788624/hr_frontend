import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Store,
  Users,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { EvaluationComposeAssignmentsSection } from "./EvaluationComposeAssignmentsSection";
import { EvaluationTopDownDelegatedEvaluatorPanel } from "./EvaluationTopDownDelegatedEvaluatorPanel";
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
import {
  setTopDownScopeIncludeDescendants,
  syncTopDownDepartmentScopes,
  type TopDownDepartmentScope,
} from "../../evaluation/topDownDepartmentScope";
import { formatPersianDateRange } from "../../utils/persianDate";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  assignmentsToComposeSnapshots,
  countValidComposeRows,
  emptyRelationshipComposeSnapshot,
  normalizeEnabledRelationships,
  type ComposeRow,
  type RelationshipComposeSnapshot,
  type TopDownAssignmentMode,
} from "../../evaluation/evaluationCycleMultiRelationshipCompose";
import {
  EvaluationCycleWizardStepper,
  type WizardStepId,
} from "./EvaluationCycleWizardStepper";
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
  const [wizardStep, setWizardStep] = useState<WizardStepId>(1);
  const [maxReachableStep, setMaxReachableStep] = useState<WizardStepId>(1);
  const [stepErrors, setStepErrors] = useState<
    Partial<Record<WizardStepId, boolean>>
  >({});
  const [step1ErrorMessage, setStep1ErrorMessage] = useState<string | null>(
    null,
  );
  const [isScopeResetModalOpen, setIsScopeResetModalOpen] = useState(false);
  const pendingScopeResetRef = useRef<(() => void) | null>(null);
  const [values, setValues] = useState<CycleFormValues>(
    cycle ? cycleToFormValues(cycle) : emptyCycleFormValues(),
  );
  const [enabledRelationships, setEnabledRelationships] = useState<
    EvaluationRelationship[]
  >(() => normalizeEnabledRelationships(cycle?.enabledRelationships));
  const [activeRelationship, setActiveRelationship] =
    useState<EvaluationRelationship>(
      () => normalizeEnabledRelationships(cycle?.enabledRelationships)[0],
    );
  const relationship = activeRelationship;
  const composeSnapshotsRef = useRef<
    Partial<Record<EvaluationRelationship, RelationshipComposeSnapshot>>
  >({});
  const [departmentIds, setDepartmentIds] = useState<string[]>([]);
  const [topDownDepartmentScopes, setTopDownDepartmentScopes] = useState<
    TopDownDepartmentScope[]
  >([]);
  const [employeeIds, setEmployeeIds] = useState<string[]>([]);
  const [rows, setRows] = useState<ComposeRow[]>([]);
  const [bottomUpAllEvaluateUnitManager, setBottomUpAllEvaluateUnitManager] =
    useState(false);
  const [topDownAllEvaluatedByUnitManager, setTopDownAllEvaluatedByUnitManager] =
    useState(false);
  const [topDownAssignmentMode, setTopDownAssignmentMode] =
    useState<TopDownAssignmentMode>("HIERARCHY");
  const [topDownDelegatedEvaluatorEmployeeId, setTopDownDelegatedEvaluatorEmployeeId] =
    useState("");
  const [
    topDownDelegatedEvaluatorDisplayName,
    setTopDownDelegatedEvaluatorDisplayName,
  ] = useState("");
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
  const scrollRestoreYRef = useRef<number | null>(null);
  const rowsLengthRef = useRef(0);
  rowsLengthRef.current = rows.length;

  const applyScopeChange = (mutate: () => void) => {
    if (rows.length === 0) {
      mutate();
      return;
    }
    pendingScopeResetRef.current = () => {
      mutate();
      setRows([]);
    };
    setIsScopeResetModalOpen(true);
  };

  const confirmScopeReset = () => {
    pendingScopeResetRef.current?.();
    pendingScopeResetRef.current = null;
    setIsScopeResetModalOpen(false);
  };

  const updateTopDownDepartmentSelection = (ids: string[]) => {
    applyScopeChange(() => {
      setDepartmentIds(ids);
      setTopDownDepartmentScopes((current) =>
        syncTopDownDepartmentScopes(ids, current, false),
      );
    });
  };

  const setRelationshipMethodEnabled = (
    rel: EvaluationRelationship,
    enable: boolean,
  ) => {
    if (enable) {
      setEnabledRelationships((current) => {
        if (current.includes(rel)) return current;
        const next = [...current, rel];
        composeSnapshotsRef.current[rel] =
          composeSnapshotsRef.current[rel] ??
          emptyRelationshipComposeSnapshot();
        return next;
      });
      if (!enabledRelationships.includes(rel)) {
        switchActiveRelationship(rel);
      }
      return;
    }
    toggleEnabledRelationship(rel);
  };

  const captureComposeSnapshot = (): RelationshipComposeSnapshot => ({
    departmentIds,
    topDownDepartmentScopes,
    employeeIds,
    rows,
    bottomUpAllEvaluateUnitManager,
    topDownAllEvaluatedByUnitManager,
    topDownAssignmentMode,
    topDownDelegatedEvaluatorEmployeeId,
    topDownDelegatedEvaluatorDisplayName,
    seedEvaluatorEmployeeId,
    externalContact,
  });

  const applyComposeSnapshot = (snap: RelationshipComposeSnapshot) => {
    setDepartmentIds(snap.departmentIds);
    setTopDownDepartmentScopes(
      snap.topDownDepartmentScopes?.length > 0
        ? snap.topDownDepartmentScopes.map((scope) => ({ ...scope }))
        : syncTopDownDepartmentScopes(snap.departmentIds, [], false),
    );
    setEmployeeIds(snap.employeeIds);
    setRows(snap.rows);
    setBottomUpAllEvaluateUnitManager(snap.bottomUpAllEvaluateUnitManager);
    setTopDownAllEvaluatedByUnitManager(snap.topDownAllEvaluatedByUnitManager);
    setTopDownAssignmentMode(snap.topDownAssignmentMode ?? "HIERARCHY");
    setTopDownDelegatedEvaluatorEmployeeId(
      snap.topDownDelegatedEvaluatorEmployeeId ?? "",
    );
    setTopDownDelegatedEvaluatorDisplayName(
      snap.topDownDelegatedEvaluatorDisplayName ?? "",
    );
    setSeedEvaluatorEmployeeId(snap.seedEvaluatorEmployeeId);
    setExternalContact(snap.externalContact);
  };

  const switchActiveRelationship = (next: EvaluationRelationship) => {
    if (next === activeRelationship) {
      return;
    }
    scrollRestoreYRef.current = window.scrollY;
    composeSnapshotsRef.current[activeRelationship] = captureComposeSnapshot();
    const snap =
      composeSnapshotsRef.current[next] ?? emptyRelationshipComposeSnapshot();
    applyComposeSnapshot(snap);
    setActiveRelationship(next);
  };

  const toggleEnabledRelationship = (rel: EvaluationRelationship) => {
    setEnabledRelationships((current) => {
      const has = current.includes(rel);
      if (has && current.length <= 1) {
        toast.message("حداقل یک روش ارزیابی باید فعال بماند.");
        return current;
      }
      const next = has
        ? current.filter((item) => item !== rel)
        : [...current, rel];
      if (has && activeRelationship === rel) {
        scrollRestoreYRef.current = window.scrollY;
        const fallback = next[0] ?? "TOP_DOWN";
        composeSnapshotsRef.current[rel] = captureComposeSnapshot();
        const snap =
          composeSnapshotsRef.current[fallback] ??
          emptyRelationshipComposeSnapshot();
        applyComposeSnapshot(snap);
        setActiveRelationship(fallback);
      }
      if (!has) {
        composeSnapshotsRef.current[rel] =
          composeSnapshotsRef.current[rel] ??
          emptyRelationshipComposeSnapshot();
      }
      return next;
    });
  };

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
    const byRelationship = assignmentsToComposeSnapshots(
      existingAssignmentsQuery.data,
    );
    composeSnapshotsRef.current = {
      ...composeSnapshotsRef.current,
      ...byRelationship,
    };
    const relsFromAssignments = Object.keys(
      byRelationship,
    ) as EvaluationRelationship[];
    if (relsFromAssignments.length) {
      setEnabledRelationships((current) => {
        const merged = normalizeEnabledRelationships([
          ...current,
          ...relsFromAssignments,
        ]);
        return merged;
      });
    }
    const active =
      activeRelationship in byRelationship
        ? activeRelationship
        : relsFromAssignments[0];
    if (active && byRelationship[active]) {
      applyComposeSnapshot(byRelationship[active]!);
      setActiveRelationship(active);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate once per assignment fetch
  }, [cycle?.id, existingAssignmentsQuery.data]);

  useEffect(() => {
    if (!cycle?.enabledRelationships?.length) {
      return;
    }
    setEnabledRelationships(normalizeEnabledRelationships(cycle.enabledRelationships));
  }, [cycle?.id, cycle?.enabledRelationships]);

  useEffect(() => {
    if (wizardStep !== 3 && wizardStep !== 4) {
      return;
    }
    if (
      enabledRelationships.length > 0 &&
      !enabledRelationships.includes(activeRelationship)
    ) {
      switchActiveRelationship(enabledRelationships[0]!);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync active tab with enabled set
  }, [wizardStep, enabledRelationships]);

  useEffect(() => {
    setFormTemplateByRelationship(cycle?.formTemplateByRelationship ?? {});
  }, [cycle?.id, cycle?.formTemplateByRelationship]);

  useLayoutEffect(() => {
    if (scrollRestoreYRef.current === null) {
      return;
    }
    const y = scrollRestoreYRef.current;
    scrollRestoreYRef.current = null;
    window.scrollTo({ top: y, left: 0, behavior: "instant" });
  }, [activeRelationship]);

  const readinessQuery = useQuery({
    queryKey: ["evaluation", companyId, "cycles", cycle?.id, "readiness"],
    enabled: Boolean(cycle?.id),
    queryFn: () => getEvaluationCycleReadiness(companyId, cycle!.id),
  });

  const topDownUsesDelegated =
    relationship === "TOP_DOWN" && topDownAssignmentMode === "UNIT_DELEGATED";

  const scopeReady = isScopeReady(
    relationship,
    departmentIds,
    employeeIds,
    salesDepartmentId,
    seedEvaluatorEmployeeId,
    topDownAssignmentMode,
    topDownDelegatedEvaluatorEmployeeId,
  );

  const scopeEmployeesQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "compose-scope-employees",
      relationship,
      departmentIds,
      employeeIds,
      topDownAssignmentMode,
      topDownDepartmentScopes,
    ],
    enabled: Boolean(companyId) && scopeReady,
    queryFn: () =>
      loadEmployeesInTopDownScope(
        companyId,
        topDownDepartmentScopes,
        departments,
        employeeIds,
      ).then((map) => [...map.values()]),
  });

  const scopeEmployees = scopeEmployeesQuery.data ?? [];

  const previewMutation = useMutation({
    mutationFn: async () => {
      const bottomUpUseExplicitEmployees =
        relationship === "BOTTOM_UP" && employeeIds.length > 0;
      const selection = {
        relationship,
        departmentIds: bottomUpUseExplicitEmployees ? [] : departmentIds,
        employeeIds:
          relationship === "TOP_DOWN" && topDownUsesDelegated ? [] : employeeIds,
        topDownDepartmentScopes:
          relationship === "TOP_DOWN" && topDownDepartmentScopes.length > 0
            ? topDownDepartmentScopes
            : undefined,
        bottomUpAllEvaluateUnitManager:
          relationship === "BOTTOM_UP" ? bottomUpAllEvaluateUnitManager : undefined,
        topDownAllEvaluatedByUnitManager:
          relationship === "TOP_DOWN" && topDownAssignmentMode === "HIERARCHY"
            ? topDownAllEvaluatedByUnitManager
            : undefined,
        topDownDelegatedEvaluatorEmployeeId:
          relationship === "TOP_DOWN" && topDownUsesDelegated
            ? topDownDelegatedEvaluatorEmployeeId
            : undefined,
      };
      const preview = cycle?.id
        ? await previewEvaluationParticipants(companyId, cycle.id, selection)
        : await previewEvaluationParticipantsDraft(companyId, {
            ...selection,
            startDate: values.startDate,
          });
      const employeeById = await loadEmployeesInTopDownScope(
        companyId,
        topDownDepartmentScopes,
        departments,
        employeeIds,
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
    },
    onError: (e) =>
      toast.error(getEvaluationErrorMessage(e, "محاسبهٔ تخصیص‌ها ناموفق بود")),
  });

  const { incomplete: incompleteCount, valid: validRowCount } = useMemo(
    () => countValidComposeRows(rows, relationship),
    [rows, relationship],
  );

  const assignmentReadiness = useMemo(() => {
    const snapshotForRelationship = (
      rel: EvaluationRelationship,
    ): RelationshipComposeSnapshot => {
      if (rel === activeRelationship) {
        return captureComposeSnapshot();
      }
      return (
        composeSnapshotsRef.current[rel] ?? emptyRelationshipComposeSnapshot()
      );
    };
    const byRelationship: Partial<
      Record<
        EvaluationRelationship,
        { valid: number; incomplete: number; ready: boolean }
      >
    > = {};
    let totalValid = 0;
    let allReady = enabledRelationships.length > 0;
    const pendingRelationships: EvaluationRelationship[] = [];
    for (const rel of enabledRelationships) {
      const { valid, incomplete } = countValidComposeRows(
        snapshotForRelationship(rel).rows,
        rel,
      );
      const ready = valid > 0 && incomplete === 0;
      byRelationship[rel] = { valid, incomplete, ready };
      totalValid += valid;
      if (!ready) {
        allReady = false;
        pendingRelationships.push(rel);
      }
    }
    return { byRelationship, allReady, totalValid, pendingRelationships };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- captureComposeSnapshot uses live compose state
  }, [
    activeRelationship,
    enabledRelationships,
    rows,
    departmentIds,
    employeeIds,
    bottomUpAllEvaluateUnitManager,
    topDownAllEvaluatedByUnitManager,
    topDownAssignmentMode,
    topDownDelegatedEvaluatorEmployeeId,
    topDownDepartmentScopes,
    seedEvaluatorEmployeeId,
    externalContact,
  ]);

  const localValidCountAllMethods = assignmentReadiness.totalValid;

  const formTemplateRelationships = useMemo(() => {
    if (cycle?.id && readinessQuery.data?.requiredRelationships?.length) {
      return readinessQuery.data.requiredRelationships ?? [];
    }
    return enabledRelationships.filter((rel) => rel !== "TOP_DOWN");
  }, [cycle?.id, readinessQuery.data, enabledRelationships]);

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
      enabledRelationships,
    };
    if (cycle?.id) {
      return updateEvaluationCycle(companyId, cycle.id, input);
    }
    return createEvaluationCycle(companyId, input);
  };

  const persistAssignments = async (cycleId: string) => {
    composeSnapshotsRef.current[activeRelationship] = captureComposeSnapshot();
  for (const rel of enabledRelationships) {
      const snap =
        composeSnapshotsRef.current[rel] ?? emptyRelationshipComposeSnapshot();
      const validRows = snap.rows.filter(
        (row) =>
          row.evaluatorEmployeeId &&
          row.evaluatorEmployeeId !== row.evaluateeEmployeeId,
      );
      if (validRows.length === 0) {
        continue;
      }
      await syncEvaluationParticipants(companyId, cycleId, {
        relationship: rel,
        departmentIds: snap.departmentIds,
        topDownAllEvaluatedByUnitManager:
          rel === "TOP_DOWN" ? snap.topDownAllEvaluatedByUnitManager : undefined,
        bottomUpAllEvaluateUnitManager:
          rel === "BOTTOM_UP" ? snap.bottomUpAllEvaluateUnitManager : undefined,
        assignments: validRows.map((row) => ({
          evaluateeEmployeeId: row.evaluateeEmployeeId,
          source: row.source,
          evaluatorEmployeeId: row.evaluatorEmployeeId,
        })),
      });
    }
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
        for (const rel of readiness.missingEnabledAssignmentRelationships ??
          []) {
          problems.push(
            `برای روش «${evaluationRelationshipLabels[rel] ?? rel}» هنوز تخصیصی ثبت نشده است`,
          );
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
    cycleFormValid(values) && assignmentReadiness.allReady;
  const busy = activateMutation.isPending || previewMutation.isPending;
  const showFormSelectionError =
    wizardStep === 4 && !localFormTemplatesReady;

  const localAssignmentReady =
    assignmentReadiness.allReady && cycleFormValid(values);

  const autoPreviewKey = useMemo(
    () =>
      JSON.stringify({
        relationship,
        departmentIds,
        employeeIds,
        bottomUpAllEvaluateUnitManager,
        topDownAllEvaluatedByUnitManager,
        topDownAssignmentMode,
        topDownDelegatedEvaluatorEmployeeId,
        topDownDepartmentScopes,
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
      topDownAssignmentMode,
      topDownDelegatedEvaluatorEmployeeId,
      topDownDepartmentScopes,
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
        "نام دوره مدیریت عملکرد، هدف دوره مدیریت عملکرد (تا ۵۰۰ کاراکتر) و همهٔ تاریخ‌ها را تکمیل کنید.",
      );
      return;
    }
    if (!canSave) {
      if (assignmentReadiness.pendingRelationships.length > 0) {
        const labels = assignmentReadiness.pendingRelationships
          .map((rel) => evaluationRelationshipLabels[rel] ?? rel)
          .join("، ");
        toast.error(
          `برای هر روش فعال باید تخصیص معتبر داشته باشید. هنوز کامل نشده: ${labels}`,
        );
      } else {
        toast.error("تخصیص‌ها را کامل کنید.");
      }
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

  const getSnapshotForRelationship = (
    rel: EvaluationRelationship,
  ): RelationshipComposeSnapshot => {
    if (rel === activeRelationship) {
      return captureComposeSnapshot();
    }
    return (
      composeSnapshotsRef.current[rel] ?? emptyRelationshipComposeSnapshot()
    );
  };

  const scopeReadyForRelationship = (rel: EvaluationRelationship) => {
    const snap = getSnapshotForRelationship(rel);
    return isScopeReady(
      rel,
      snap.departmentIds,
      snap.employeeIds,
      salesDepartmentId,
      snap.seedEvaluatorEmployeeId,
      snap.topDownAssignmentMode,
      snap.topDownDelegatedEvaluatorEmployeeId,
    );
  };

  const step1Complete =
    cycleFormValid(values) && validateCyclePhaseDeadlines(values) === null;
  const step2Complete = enabledRelationships.length > 0;
  const step3Complete = enabledRelationships.every(scopeReadyForRelationship);
  const step4Complete = canSave;

  const stepCompleteMap: Record<WizardStepId, boolean> = {
    1: step1Complete,
    2: step2Complete,
    3: step3Complete,
    4: step4Complete,
  };

  const validateStep = (step: WizardStepId): boolean => {
    if (step === 1) {
      if (!values.name.trim()) {
        setStep1ErrorMessage("نام دوره را وارد کنید.");
        setStepErrors((e) => ({ ...e, 1: true }));
        return false;
      }
      if (!cycleFormValid(values)) {
        setStep1ErrorMessage(
          "هدف دوره (تا ۵۰۰ کاراکتر) و همهٔ تاریخ‌های دوره و مهلت فازها را تکمیل کنید.",
        );
        setStepErrors((e) => ({ ...e, 1: true }));
        return false;
      }
      const deadlineError = validateCyclePhaseDeadlines(values);
      if (deadlineError) {
        setStep1ErrorMessage(deadlineError);
        setStepErrors((e) => ({ ...e, 1: true }));
        return false;
      }
      setStep1ErrorMessage(null);
      setStepErrors((e) => ({ ...e, 1: false }));
      return true;
    }
    if (step === 2) {
      if (enabledRelationships.length === 0) {
        toast.error("حداقل یک روش ارزیابی را انتخاب کنید.");
        setStepErrors((e) => ({ ...e, 2: true }));
        return false;
      }
      setStepErrors((e) => ({ ...e, 2: false }));
      return true;
    }
    if (step === 3) {
      composeSnapshotsRef.current[activeRelationship] = captureComposeSnapshot();
      const pending = enabledRelationships.filter(
        (rel) => !scopeReadyForRelationship(rel),
      );
      if (pending.length > 0) {
        const labels = pending
          .map((rel) => evaluationRelationshipLabels[rel] ?? rel)
          .join("، ");
        toast.error(
          `برای این روش‌ها محدوده را تکمیل کنید: ${labels}`,
        );
        setStepErrors((e) => ({ ...e, 3: true }));
        const firstPending = pending[0];
        if (firstPending) {
          switchActiveRelationship(firstPending);
        }
        return false;
      }
      setStepErrors((e) => ({ ...e, 3: false }));
      return true;
    }
    return true;
  };

  const goToWizardStep = (next: WizardStepId) => {
    if (next === 3 && enabledRelationships[0]) {
      const target =
        enabledRelationships.find((rel) => rel === activeRelationship) ??
        enabledRelationships[0];
      switchActiveRelationship(target);
    }
    if (next === 4) {
      composeSnapshotsRef.current[activeRelationship] = captureComposeSnapshot();
      if (enabledRelationships[0]) {
        switchActiveRelationship(
          enabledRelationships.find((rel) => rel === activeRelationship) ??
            enabledRelationships[0],
        );
      }
    }
    setWizardStep(next);
    setMaxReachableStep((current) =>
      next > current ? next : current,
    );
  };

  const handleWizardNext = () => {
    if (!validateStep(wizardStep)) {
      return;
    }
    if (wizardStep < 4) {
      goToWizardStep((wizardStep + 1) as WizardStepId);
    }
  };

  const handleWizardPrev = () => {
    if (wizardStep > 1) {
      goToWizardStep((wizardStep - 1) as WizardStepId);
    }
  };

  const handleStepperSelect = (target: WizardStepId) => {
    if (target === wizardStep) {
      return;
    }
    if (target < wizardStep) {
      goToWizardStep(target);
      return;
    }
    for (let s = wizardStep; s < target; s++) {
      if (!validateStep(s as WizardStepId)) {
        return;
      }
    }
    goToWizardStep(target);
  };

  const scopeMethodIndex = Math.max(
    0,
    enabledRelationships.indexOf(activeRelationship),
  );

  const goToAdjacentScopeMethod = (delta: number) => {
    const nextIndex = scopeMethodIndex + delta;
    if (nextIndex < 0 || nextIndex >= enabledRelationships.length) {
      return;
    }
    switchActiveRelationship(enabledRelationships[nextIndex]!);
  };

  const wizardTitle = cycle?.id
    ? "ویرایش پیش‌نویس دوره"
    : "ایجاد دوره مدیریت عملکرد";

  return (
    <div className="space-y-4" dir="rtl">
      <header className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-text-primary">{wizardTitle}</h2>
          {cycle?.id ? (
            <p className="mt-1 text-xs text-text-secondary">
              وضعیت: پیش‌نویس — پس از فعال‌سازی قابل ویرایش نیست.
            </p>
          ) : (
            <p className="mt-1 text-xs text-text-secondary">
              پس از تکمیل مراحل، دوره را فعال کنید.
            </p>
          )}
        </div>
        <Button
          type="button"
          onClick={onCancel}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-border px-3 text-xs font-semibold text-text-secondary hover:bg-background"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          بازگشت به فهرست
        </Button>
      </header>

      <EvaluationCycleWizardStepper
        currentStep={wizardStep}
        stepComplete={stepCompleteMap}
        stepError={stepErrors}
        maxReachableStep={maxReachableStep}
        onStepSelect={handleStepperSelect}
      />

      <div role="status" aria-live="polite" className="sr-only">
        {previewAnnouncement}
      </div>

      {wizardStep >= 3 &&
      scopeReady &&
      rows.length === 0 &&
      previewMutation.isPending ? (
        <p
          className="rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-sm text-text-secondary"
          role="status"
        >
          در حال محاسبهٔ تخصیص‌ها بر اساس دامنهٔ انتخاب‌شده…
        </p>
      ) : null}

      {wizardStep >= 3 &&
      scopeReady &&
      rows.length === 0 &&
      !previewMutation.isPending &&
      canCalculate ? (
        <p className="rounded-xl border border-border bg-background px-4 py-3 text-sm text-text-secondary">
          دامنه آماده است؛ پیشنهاد تخصیص به‌زودی خودکار نمایش داده می‌شود.
        </p>
      ) : null}

      <Modal
        isOpen={isScopeResetModalOpen}
        title="تغییر محدوده"
        description="تخصیص‌های پیشنهادی این روش بازتولید می‌شوند."
        onClose={() => {
          setIsScopeResetModalOpen(false);
          pendingScopeResetRef.current = null;
        }}
        footer={
          <>
            <Button
              type="button"
              onClick={() => {
                setIsScopeResetModalOpen(false);
                pendingScopeResetRef.current = null;
              }}
              className="min-h-11 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={confirmScopeReset}
              className="min-h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
            >
              ادامه و بازتولید تخصیص
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          با تغییر واحدها یا افراد، ردیف‌های تخصیص فعلی برای این روش حذف و
          پیشنهادها دوباره محاسبه می‌شوند. ادامه می‌دهید؟
        </p>
      </Modal>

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
          <li>· نام دوره مدیریت عملکرد: {values.name || "—"}</li>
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
        {wizardStep === 1 ? (
          <section
            id="compose-cycle"
            className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
          >
            <h3 className="text-sm font-bold text-text-primary">مشخصات دوره مدیریت عملکرد</h3>
            {step1ErrorMessage ? (
              <p className="mt-2 rounded-lg bg-danger/10 px-3 py-2 text-xs font-semibold text-danger" role="alert">
                {step1ErrorMessage}
              </p>
            ) : null}
            <div
              id="compose-cycle-fields"
              className="relative z-20 mt-4 space-y-3"
            >
              <label className="block text-xs font-semibold text-text-secondary">
                نام دوره مدیریت عملکرد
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
                هدف دوره مدیریت عملکرد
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
        ) : null}

        {wizardStep === 2 ? (
          <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <h3 className="text-sm font-bold text-text-primary">روش‌های ارزیابی</h3>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              حداقل یک روش را فعال کنید. تنظیم محدوده در مرحلهٔ بعد انجام می‌شود.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {relationshipOptions.map(({ value, title, hint, icon: Icon }) => {
                const enabled = enabledRelationships.includes(value);
                return (
                  <div
                    key={value}
                    className={`rounded-xl border p-3 text-right transition ${
                      enabled
                        ? "border-primary/50 bg-primary-light/10"
                        : "border-border bg-background"
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        className="mt-1 size-4 shrink-0 rounded border-border"
                        checked={enabled}
                        onChange={(e) =>
                          setRelationshipMethodEnabled(
                            value,
                            e.currentTarget.checked,
                          )
                        }
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-bold text-text-primary">
                          <Icon className="size-4 text-primary" aria-hidden="true" />
                          {title}
                        </span>
                        <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
                          {hint}
                        </span>
                      </span>
                    </label>
                  </div>
                );
              })}
            </div>
            {enabledRelationships.length > 0 ? (
              <p className="mt-4 text-xs text-text-secondary">
                <span className="font-semibold text-text-primary">انتخاب‌شده: </span>
                {enabledRelationships
                  .map((rel) => evaluationRelationshipLabels[rel] ?? rel)
                  .join("، ")}
              </p>
            ) : (
              <p className="mt-4 text-xs font-semibold text-warning" role="status">
                هنوز روشی انتخاب نشده است.
              </p>
            )}
          </section>
        ) : null}

        {wizardStep === 3 ? (
          <section
            id="compose-scope"
            className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <p className="text-[11px] font-medium text-text-secondary">
                  روش {toFarsiNumber(String(scopeMethodIndex + 1))} از{" "}
                  {toFarsiNumber(String(enabledRelationships.length))}
                </p>
                <h3 className="text-sm font-bold text-text-primary">
                  {evaluationRelationshipLabels[relationship] ?? relationship}
                </h3>
              </div>
              {enabledRelationships.length > 1 ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    disabled={scopeMethodIndex === 0}
                    onClick={() => goToAdjacentScopeMethod(-1)}
                    className="h-9 rounded-lg border border-border px-3 text-xs font-semibold text-text-secondary disabled:opacity-40"
                  >
                    روش قبلی
                  </Button>
                  <Button
                    type="button"
                    disabled={scopeMethodIndex >= enabledRelationships.length - 1}
                    onClick={() => goToAdjacentScopeMethod(1)}
                    className="h-9 rounded-lg border border-border px-3 text-xs font-semibold text-text-secondary disabled:opacity-40"
                  >
                    روش بعدی
                  </Button>
                </div>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {enabledRelationships.map((rel) => {
                const ready = scopeReadyForRelationship(rel);
                return (
                  <button
                    key={rel}
                    type="button"
                    onClick={() => switchActiveRelationship(rel)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      activeRelationship === rel
                        ? "bg-primary text-white"
                        : ready
                          ? "border border-success/40 bg-success/5 text-success"
                          : "bg-background text-text-secondary hover:bg-primary-light/20"
                    }`}
                  >
                    {evaluationRelationshipLabels[rel] ?? rel}
                    {ready ? " ✓" : ""}
                  </button>
                );
              })}
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary">دامنه در سازمان</h3>
              {relationship === "TOP_DOWN" ? (
                <fieldset className="mt-2 mb-3 space-y-2 rounded-lg border border-border bg-background/40 p-2.5">
                  <legend className="px-1 text-[11px] font-bold text-text-primary">
                    نحوه تعیین ارزیاب (ارزیابی توسط مدیر)
                  </legend>
                  <label className="flex cursor-pointer items-start gap-2 text-xs">
                    <input
                      type="radio"
                      name="top-down-scope-mode"
                      className="mt-0.5 size-4"
                      checked={topDownAssignmentMode === "HIERARCHY"}
                      onChange={() => {
                        if (topDownAssignmentMode === "HIERARCHY") return;
                        applyScopeChange(() => {
                          setTopDownAssignmentMode("HIERARCHY");
                          setTopDownDepartmentScopes((current) =>
                            syncTopDownDepartmentScopes(
                              departmentIds,
                              current,
                              false,
                            ),
                          );
                        });
                      }}
                    />
                    <span>
                      <span className="font-semibold text-text-primary">
                        بر اساس ساختار سازمانی
                      </span>
                      <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
                        دامنه را از درخت انتخاب کنید؛ ارزیاب هر فرد از خط مدیریت
                        یا مدیر واحد پیشنهاد می‌شود.
                      </span>
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-2 text-xs">
                    <input
                      type="radio"
                      name="top-down-scope-mode"
                      className="mt-0.5 size-4"
                      checked={topDownAssignmentMode === "UNIT_DELEGATED"}
                      onChange={() => {
                        if (topDownAssignmentMode === "UNIT_DELEGATED") return;
                        applyScopeChange(() => {
                          setTopDownAssignmentMode("UNIT_DELEGATED");
                          setEmployeeIds([]);
                          setTopDownAllEvaluatedByUnitManager(false);
                          setTopDownDepartmentScopes((current) =>
                            syncTopDownDepartmentScopes(
                              departmentIds,
                              current,
                              false,
                            ),
                          );
                        });
                      }}
                    />
                    <span>
                      <span className="font-semibold text-text-primary">
                        ارزیاب ثابت برای واحدهای انتخابی
                      </span>
                      <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
                        یک ارزیاب و چند واحد را مشخص کنید؛ همه کارکنان آن واحدها
                        توسط همان نفر ارزیابی می‌شوند.
                      </span>
                    </span>
                  </label>
                </fieldset>
              ) : null}
              {topDownUsesDelegated ? (
                <EvaluationTopDownDelegatedEvaluatorPanel
                  companyId={companyId}
                  departments={departments}
                  departmentScopes={topDownDepartmentScopes}
                  onDepartmentScopesChange={(scopes) => {
                    applyScopeChange(() => {
                      setTopDownDepartmentScopes(scopes);
                      setDepartmentIds(
                        scopes.map((scope) => scope.departmentId),
                      );
                    });
                  }}
                  evaluatorEmployeeId={topDownDelegatedEvaluatorEmployeeId}
                  evaluatorDisplayName={topDownDelegatedEvaluatorDisplayName}
                  onEvaluatorChange={(id, name) => {
                    applyScopeChange(() => {
                      setTopDownDelegatedEvaluatorEmployeeId(id);
                      setTopDownDelegatedEvaluatorDisplayName(name);
                    });
                  }}
                  employeeLabel={employeeLabel}
                />
              ) : (
                <>
              <p className="mt-1 mb-2 text-[11px] leading-5 text-text-secondary">
                درخت سازمان را مثل قبل باز کنید و انتخاب کنید؛ با جستجوی بالا به
                واحد یا فرد در همان درخت اسکرول می‌شود.
              </p>
              <EvaluationParticipantScopePanel
                companyId={companyId}
                relationship={relationship}
                departments={departments}
                departmentsLoading={departmentsQuery.isLoading}
                departmentsError={departmentsQuery.error}
                departmentIds={departmentIds}
                onDepartmentIdsChange={
                  relationship === "TOP_DOWN"
                    ? updateTopDownDepartmentSelection
                    : (ids) => {
                        applyScopeChange(() => {
                          setDepartmentIds(ids);
                        });
                      }
                }
                topDownDepartmentScopes={topDownDepartmentScopes}
                onTopDownDepartmentIncludeDescendantsChange={(
                  departmentId,
                  includeDescendants,
                ) => {
                  applyScopeChange(() => {
                    setTopDownDepartmentScopes((current) =>
                      setTopDownScopeIncludeDescendants(
                        current,
                        departmentId,
                        includeDescendants,
                      ),
                    );
                  });
                }}
                employeeIds={employeeIds}
                onEmployeeIdsChange={(ids) => {
                  applyScopeChange(() => {
                    setEmployeeIds(ids);
                  });
                }}
                seedEvaluatorEmployeeId={seedEvaluatorEmployeeId}
                onSeedEvaluatorEmployeeIdChange={setSeedEvaluatorEmployeeId}
                externalContact={externalContact}
                onExternalContactChange={(value) => {
                  applyScopeChange(() => {
                    setExternalContact(value);
                  });
                }}
                excludeEvaluateeEmployeeIds={
                  relationship === "TOP_DOWN"
                    ? companyAdmins.map((admin) => admin.id)
                    : []
                }
                effectivePeopleCount={
                  scopeReady ? scopeEmployees.length : null
                }
                effectivePeopleLoading={
                  scopeReady && scopeEmployeesQuery.isLoading
                }
                validAssignmentCount={
                  scopeReady && rows.length > 0 ? validRowCount : null
                }
                assignmentPreviewLoading={
                  scopeReady && previewMutation.isPending
                }
                employeeLabel={employeeLabel}
              />
                </>
              )}
              {!scopeReady ? (
                <p className="mt-3 text-xs font-semibold text-warning" role="status">
                  برای این روش حداقل یک واحد یا فرد انتخاب کنید.
                </p>
              ) : null}
            </div>
          </section>
        ) : null}

        {wizardStep === 4 ? (
          <div className="space-y-5">
            <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <h3 className="text-sm font-bold text-text-primary">خلاصه دوره</h3>
              <dl className="mt-4 grid gap-x-4 gap-y-5 text-xs sm:grid-cols-2">
                <div className="space-y-1.5">
                  <dt className="text-text-secondary">نام</dt>
                  <dd className="font-semibold text-text-primary">
                    {values.name.trim() || "—"}
                  </dd>
                </div>
                <div className="space-y-1.5">
                  <dt className="text-text-secondary">بازه</dt>
                  <dd className="font-semibold text-text-primary">
                    {values.startDate && values.endDate
                      ? formatPersianDateRange(values.startDate, values.endDate)
                      : "—"}
                  </dd>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <dt className="text-text-secondary">روش‌ها</dt>
                  <dd className="font-semibold text-text-primary">
                    {enabledRelationships
                      .map((rel) => evaluationRelationshipLabels[rel] ?? rel)
                      .join("، ") || "—"}
                  </dd>
                </div>
                <div className="space-y-1.5">
                  <dt className="text-text-secondary">تخصیص معتبر</dt>
                  <dd className="font-semibold text-text-primary">
                    {toFarsiNumber(String(localValidCountAllMethods))}
                  </dd>
                </div>
              </dl>
            </section>

            {enabledRelationships.length > 1 ? (
              <div className="flex flex-wrap gap-2">
                {enabledRelationships.map((rel) => (
                  <button
                    key={rel}
                    type="button"
                    onClick={() => switchActiveRelationship(rel)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      activeRelationship === rel
                        ? "bg-primary text-white"
                        : "bg-background text-text-secondary hover:bg-primary-light/20"
                    }`}
                  >
                    {evaluationRelationshipLabels[rel] ?? rel}
                  </button>
                ))}
              </div>
            ) : null}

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
            onRowsChange={(updater) =>
              setRows((current) => updater(current))
            }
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
            topDownAssignmentMode={topDownAssignmentMode}
          />

          <EvaluationCycleReadinessPanel
            cycleId={cycle?.id}
            localAssignmentReady={localAssignmentReady}
            localValidCount={localValidCountAllMethods}
            enabledRelationships={enabledRelationships}
            pendingAssignmentRelationships={
              assignmentReadiness.pendingRelationships
            }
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
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <Button
          type="button"
          onClick={handleWizardPrev}
          disabled={wizardStep === 1}
          className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border px-4 text-sm font-semibold text-text-secondary disabled:opacity-40"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
          مرحله قبل
        </Button>
        {wizardStep === 4 && !canSave ? (
          <p className="order-last w-full text-center text-xs text-text-secondary sm:order-none sm:w-auto" role="status">
            برای فعال‌سازی، تخصیص‌ها و قالب‌ها را تکمیل کنید.
          </p>
        ) : null}
        {wizardStep < 4 ? (
          <Button
            type="button"
            onClick={handleWizardNext}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-primary px-5 text-sm font-semibold text-white"
          >
            ادامه
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
        ) : (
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
        )}
      </div>
    </div>
  );
}

function employeeLabel(employee: EvaluationEmployee) {
  const name = `${employee.person.firstName} ${employee.person.lastName}`.trim();
  return employee.employeeCode
    ? `${name} (${toFarsiNumber(employee.employeeCode)})`
    : name;
}