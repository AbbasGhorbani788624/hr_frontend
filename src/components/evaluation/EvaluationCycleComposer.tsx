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
import {
  setTopDownScopeIncludeDescendants,
  syncTopDownDepartmentScopes,
  type TopDownDepartmentScope,
} from "../../evaluation/topDownDepartmentScope";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  ALL_EVALUATION_RELATIONSHIPS,
  assignmentsToComposeSnapshots,
  countValidComposeRows,
  emptyRelationshipComposeSnapshot,
  normalizeEnabledRelationships,
  type ComposeRow,
  type RelationshipComposeSnapshot,
  type TopDownAssignmentMode,
} from "../../evaluation/evaluationCycleMultiRelationshipCompose";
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

  const updateTopDownDepartmentSelection = (ids: string[]) => {
    setDepartmentIds(ids);
    setTopDownDepartmentScopes((current) =>
      syncTopDownDepartmentScopes(ids, current, false),
    );
    setRows([]);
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
    relationship !== "TOP_DOWN" &&
    !localFormTemplatesReady &&
    canSave;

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
          <section
            id="compose-cycle"
            className="scroll-mt-4 rounded-2xl border border-border bg-surface p-4 sm:p-5"
          >
            <h3 className="text-sm font-bold text-text-primary">مشخصات دوره مدیریت عملکرد</h3>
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

          <section
            id="compose-scope"
            className="scroll-mt-4 space-y-5 rounded-2xl border border-border bg-surface p-4 sm:p-5"
          >
            <div>
              <h3 className="text-sm font-bold text-text-primary">روش‌های ارزیابی</h3>
              <p className="mt-1 text-xs leading-5 text-text-secondary">
                می‌توانید چند روش را هم‌زمان فعال کنید. برای هر روش، تب زیر را باز
                کنید و دامنه و تخصیص‌های همان روش را جدا تنظیم کنید.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {relationshipOptions.map(({ value, title, hint, icon: Icon }) => {
                  const enabled = enabledRelationships.includes(value);
                  const isActiveTab = activeRelationship === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={enabled}
                      onClick={() => {
                        if (!enabled) {
                          toggleEnabledRelationship(value);
                          switchActiveRelationship(value);
                          return;
                        }
                        if (isActiveTab) {
                          toggleEnabledRelationship(value);
                          return;
                        }
                        switchActiveRelationship(value);
                      }}
                      className={`rounded-xl border p-3 text-right transition ${
                        enabled
                          ? isActiveTab
                            ? "border-primary bg-primary-light/25 ring-2 ring-primary/20"
                            : "border-primary/50 bg-primary-light/10"
                          : "border-border hover:border-primary/30"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2 text-sm font-bold">
                        <span className="flex items-center gap-2">
                          <Icon className="size-4 text-primary" aria-hidden="true" />
                          {title}
                        </span>
                        {enabled ? (
                          <Check
                            className="size-4 shrink-0 text-success"
                            aria-hidden="true"
                          />
                        ) : null}
                      </span>
                      <span className="mt-1 block text-[11px] leading-5 text-text-secondary">
                        {hint}
                      </span>
                    </button>
                  );
                })}
              </div>
              {enabledRelationships.length > 1 ? (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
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
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary">دامنه در سازمان</h3>
              {relationship === "TOP_DOWN" ? (
                <fieldset className="mt-2 mb-4 space-y-2 rounded-xl border border-border bg-background/50 p-3">
                  <legend className="px-1 text-xs font-bold text-text-primary">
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
                        setTopDownAssignmentMode("HIERARCHY");
                        setTopDownDepartmentScopes((current) =>
                          syncTopDownDepartmentScopes(
                            departmentIds,
                            current,
                            false,
                          ),
                        );
                        setRows([]);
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
                        setRows([]);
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
                  <p className="text-[11px] leading-5 text-text-secondary">
                    در هر لحظه فقط یکی از این دو روش برای «ارزیابی توسط مدیر»
                    فعال است؛ نمی‌توانید هم‌زمان هم ساختار سازمانی و هم ارزیاب
                    ثابت را برای همان پیش‌نمایش/ثبت تخصیص TOP_DOWN ترکیب کنید.
                  </p>
                </fieldset>
              ) : null}
              {topDownUsesDelegated ? (
                <EvaluationTopDownDelegatedEvaluatorPanel
                  companyId={companyId}
                  departments={departments}
                  departmentScopes={topDownDepartmentScopes}
                  onDepartmentScopesChange={(scopes) => {
                    setTopDownDepartmentScopes(scopes);
                    setDepartmentIds(scopes.map((scope) => scope.departmentId));
                    setRows([]);
                  }}
                  evaluatorEmployeeId={topDownDelegatedEvaluatorEmployeeId}
                  evaluatorDisplayName={topDownDelegatedEvaluatorDisplayName}
                  onEvaluatorChange={(id, name) => {
                    setTopDownDelegatedEvaluatorEmployeeId(id);
                    setTopDownDelegatedEvaluatorDisplayName(name);
                    setRows([]);
                  }}
                  employeeLabel={employeeLabel}
                />
              ) : (
                <>
              <p className="mt-1 mb-2 text-xs text-text-secondary">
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
                onDepartmentIdsChange={
                  relationship === "TOP_DOWN"
                    ? updateTopDownDepartmentSelection
                    : (ids) => {
                        setDepartmentIds(ids);
                        setRows([]);
                      }
                }
                topDownDepartmentScopes={topDownDepartmentScopes}
                onTopDownDepartmentIncludeDescendantsChange={(
                  departmentId,
                  includeDescendants,
                ) => {
                  setTopDownDepartmentScopes((current) =>
                    setTopDownScopeIncludeDescendants(
                      current,
                      departmentId,
                      includeDescendants,
                    ),
                  );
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
                </>
              )}
            </div>
          </section>

          {formTemplateRelationships.length > 0 &&
          activeRelationship !== "TOP_DOWN" ? (
            <EvaluationCycleFormTemplatesSection
              companyId={companyId}
              requiredRelationships={formTemplateRelationships.filter(
                (rel) => rel === activeRelationship,
              )}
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