import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Circle,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { hasEmployeeProfile } from "../auth/authEmployee";
import { useAuth } from "../auth/auth-context";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminGoalsAgreementBanner } from "../components/evaluation/CompanyAdminGoalsAgreementBanner";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { Textarea } from "../components/ui/Textarea";
import {
  approveEvaluationGoals,
  bootstrapEvaluationFinalForm,
  prepareEvaluationFinalForm,
  generateEvaluationFinalForm,
  getEvaluationAssignment,
  getEvaluationFinalForm,
  getEvaluationGoalsAgreementStatus,
  getEvaluationResult,
  issueEvaluationExternalAccess,
  getEvaluationAssignmentAiConversation,
  listEvaluationGoals,
  patchEvaluationFinalFormResponses,
  replaceEvaluationGoals,
  revokeEvaluationExternalAccess,
  submitEvaluationFinalForm,
  submitEvaluationGoalsForAgreement,
  suggestEvaluationGoals,
  type EvaluationExternalAccessGrant,
  type EvaluationFinalForm,
  type EvaluationFormQuestion,
  type EvaluationAssignment,
  type EvaluationGoal,
  type EvaluationGoalInput,
  type EvaluationGoalRatingScale,
  type EvaluationGoalsAgreementStatus,
  type EvaluationPublishedSnapshot,
  type EvaluationResult,
} from "../evaluation/api";
import { getEvaluationErrorMessage as getApiErrorMessage } from "../evaluation/evaluationErrorCopy";
import { AssignmentPhasePlaceholder } from "../components/evaluation/AssignmentPhasePlaceholder";
import { EvaluationAssignmentPhaseTabs } from "../components/evaluation/EvaluationAssignmentPhaseTabs";
import { EvaluationAssignmentRoleBanner } from "../components/evaluation/EvaluationAssignmentRoleBanner";
import { EvaluationAssignmentStatusBanner } from "../components/evaluation/EvaluationAssignmentStatusBanner";
import { EvaluationAiChatFullscreenHost } from "../components/ai/EvaluationAiChatFullscreenHost";
import {
  defaultTabForPhase,
  isPhaseAtLeast,
  parseAssignmentWorkspaceTab,
  type AssignmentWorkspaceTab,
} from "../components/evaluation/evaluationAssignmentWorkspace";
import { toFarsiNumber } from "../utils/TofarsiNumber";
import { formatAssignmentCloseReasonDetail } from "../evaluation/evaluationParticipationDisplay";
import {
  arePerformanceGoalsAgreed,
  isInitialPhaseEditable,
  isInitialPhaseReadOnlyArchive,
} from "../evaluation/evaluationAssignmentInitialPhase";
import {
  EVALUATEE_GOALS_APPROVE_ONLY_HINT,
  goalApproveButtonLabel,
  PERFORMANCE_GOALS_APPROVE_LABEL,
  goalsWorkflowStatusLabel,
  resolveActiveApproveRole,
  resolveOwnApprovalAt,
} from "../evaluation/evaluationGoalAgreementDisplay";
import { EvaluationAssignmentInitialAiSection } from "../evaluation/EvaluationAssignmentInitialAiSection";
import {
  isDuringPhaseAiChatOpen,
  isFinalPhaseAiChatOpen,
} from "../evaluation/evaluationAssignmentDuringPhase";
import { EvaluationAssignmentEndAiSection } from "../evaluation/EvaluationAssignmentEndAiSection";
import {
  resolveFinalChatPosterRole,
  usesGoalDerivedFinalChat,
} from "../evaluation/evaluationFinalFormPolicy";
import { EvaluationAssignmentSharedAiChat } from "../evaluation/EvaluationAssignmentSharedAiChat";
import { evaluationAiConversationKey } from "../evaluation/evaluationAiChatKeys";
import { EvaluationQuestionView } from "../components/evaluation/EvaluationSelfAssessmentQuestions";
import { GoalDraftEditor } from "../components/evaluation/GoalDraftEditor";

const fieldClassName =
  "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const textAreaClassName =
  "mt-1 min-h-24 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const AI_SUGGEST_GOAL_COUNT_MIN = 2;
const AI_SUGGEST_GOAL_COUNT_MAX = 20;

function parsePositiveIntegerInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  if (!Number.isSafeInteger(value)) {
    return null;
  }
  return value;
}

function aiSuggestGoalCountError(count: number | null): string | null {
  if (count === null) {
    return "تعداد هدف باید عدد صحیح و بدون اعشار باشد.";
  }
  if (count < AI_SUGGEST_GOAL_COUNT_MIN || count > AI_SUGGEST_GOAL_COUNT_MAX) {
    return `تعداد هدف بین ${toFarsiNumber(String(AI_SUGGEST_GOAL_COUNT_MIN))} تا ${toFarsiNumber(String(AI_SUGGEST_GOAL_COUNT_MAX))} است.`;
  }
  return null;
}

const defaultRatingScale: EvaluationGoalRatingScale = {
  levels: [
    {
      score: 1,
      label: "بسیار کمتر از حد انتظار",
      description:
        "تحقق معیار موفقیت این هدف به‌طور محسوس پایین‌تر از حد انتظار بوده است.",
    },
    {
      score: 2,
      label: "کمتر از حد انتظار",
      description:
        "بخشی از معیار موفقیت محقق شده اما در کل کمتر از حد انتظار است.",
    },
    {
      score: 3,
      label: "در حد انتظار",
      description: "معیار موفقیت این هدف در حد توافق‌شده محقق شده است.",
    },
    {
      score: 4,
      label: "فراتر از حد انتظار",
      description:
        "معیار موفقیت به‌طور پایدار فراتر از حد انتظار محقق شده است.",
    },
    {
      score: 5,
      label: "بسیار فراتر از حد انتظار",
      description:
        "نتایج این هدف به‌طور برجسته و مستمر بسیار فراتر از حد انتظار بوده است.",
    },
  ],
};

function newGoalKey() {
  return `goal-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatApprovalDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function phaseLabel(phase: string | null | undefined) {
  if (phase === "INITIAL") return "اولیه";
  if (phase === "DURING") return "حین دوره";
  if (phase === "FINAL") return "پایان دوره";
  return "—";
}

function relationshipLabel(value: string | null) {
  const labels: Record<string, string> = {
    TOP_DOWN: "ارزیابی توسط مدیر",
    BOTTOM_UP: "ارزیابی توسط کارکنان",
    PEER: "همکار",
    INTERNAL_CUSTOMER: "مشتری داخلی",
    EXTERNAL_CUSTOMER: "مشتری خارجی",
  };
  return value ? (labels[value] ?? value) : "مشخص‌نشده";
}

export function EvaluationAssignmentPage() {
  const { assignmentId = "" } = useParams();
  const { user, hasAnyRole } = useAuth();
  const { companyId: tenantCompanyId } = useCompany();
  const companyId = user?.employee?.companyId ?? tenantCompanyId ?? "";
  const employeeId = user?.employee?.id ?? "";
  const isCompanyAdminRole = hasAnyRole(["COMPANY_ADMIN"]);
  const queryClient = useQueryClient();
  const [userPrompt, setUserPrompt] = useState("");
  const [goalCountInput, setGoalCountInput] = useState("4");
  const parsedAiGoalCount = useMemo(
    () => parsePositiveIntegerInput(goalCountInput),
    [goalCountInput],
  );
  const aiGoalCountError = useMemo(
    () => aiSuggestGoalCountError(parsedAiGoalCount),
    [parsedAiGoalCount],
  );
  const [goalsAreDirty, setGoalsAreDirty] = useState(false);
  const [finalPrompt, setFinalPrompt] = useState("");
  const [finalResponses, setFinalResponses] = useState<Record<string, unknown>>(
    {},
  );
  const [isFinalSubmitConfirmationOpen, setIsFinalSubmitConfirmationOpen] =
    useState(false);
  const [externalLinkResult, setExternalLinkResult] =
    useState<EvaluationExternalAccessGrant | null>(null);
  const [isSuggestConfirmationOpen, setIsSuggestConfirmationOpen] =
    useState(false);
  const [evaluateeApprovalNote, setEvaluateeApprovalNote] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();

  const assignmentKey = ["evaluation", companyId, "assignments", assignmentId];
  const goalsKey = [
    "evaluation",
    companyId,
    "assignments",
    assignmentId,
    "goals",
  ];
  const agreementKey = [
    "evaluation",
    companyId,
    "assignments",
    assignmentId,
    "goals-agreement",
  ];
  const finalFormKey = [
    "evaluation",
    companyId,
    "assignments",
    assignmentId,
    "final-form",
  ];
  const resultKey = [
    "evaluation",
    companyId,
    "assignments",
    assignmentId,
    "result",
  ];

  const assignmentQuery = useQuery({
    queryKey: assignmentKey,
    enabled: Boolean(companyId && assignmentId),
    queryFn: () => getEvaluationAssignment(companyId, assignmentId),
  });
  const goalsQuery = useQuery({
    queryKey: goalsKey,
    enabled: Boolean(assignmentQuery.data),
    queryFn: () => listEvaluationGoals(companyId, assignmentId),
  });
  const agreementQuery = useQuery({
    queryKey: agreementKey,
    enabled: Boolean(assignmentQuery.data),
    queryFn: () => getEvaluationGoalsAgreementStatus(companyId, assignmentId),
  });
  const goalsAgreedForSelfAssessment = arePerformanceGoalsAgreed(
    agreementQuery.data,
  );
  const workspaceTabHint = parseAssignmentWorkspaceTab(searchParams.get("tab"));
  const duringAiConversationQuery = useQuery({
    queryKey: evaluationAiConversationKey(companyId, assignmentId),
    enabled:
      Boolean(companyId && assignmentId) &&
      assignmentQuery.data?.currentPhase === "DURING",
    queryFn: () =>
      getEvaluationAssignmentAiConversation(companyId, assignmentId),
  });
  const initialAiConversationQuery = useQuery({
    queryKey: [
      ...evaluationAiConversationKey(companyId, assignmentId),
      "initial-tab",
    ],
    enabled:
      Boolean(companyId && assignmentId && assignmentQuery.data) &&
      (workspaceTabHint ??
        defaultTabForPhase(assignmentQuery.data.currentPhase)) === "INITIAL" &&
      arePerformanceGoalsAgreed(agreementQuery.data),
    queryFn: () =>
      getEvaluationAssignmentAiConversation(companyId, assignmentId),
  });
  const endTabSelected =
    parseAssignmentWorkspaceTab(searchParams.get("tab")) === "END" ||
    (!searchParams.get("tab") &&
      assignmentQuery.data?.currentPhase === "FINAL");
  const finalFormQuery = useQuery({
    queryKey: finalFormKey,
    enabled:
      Boolean(companyId && assignmentId && assignmentQuery.data) &&
      endTabSelected &&
      isPhaseAtLeast(assignmentQuery.data.currentPhase, "FINAL"),
    queryFn: () => getEvaluationFinalForm(companyId, assignmentId),
  });
  const resultQuery = useQuery({
    queryKey: resultKey,
    enabled: Boolean(
      companyId &&
        assignmentId &&
        employeeId &&
        assignmentQuery.data &&
        (() => {
          const assignment = assignmentQuery.data;
          const awaitingAi =
            finalFormQuery.data?.status === "SUBMITTED" ||
            assignment.status === "COMPLETED" ||
            assignment.status === "CLOSED";
          if (!awaitingAi) {
            return false;
          }
          if (assignment.evaluateeEmployeeId === employeeId) {
            return true;
          }
          return assignment.evaluatorEmployeeId === employeeId;
        })(),
    ),
    queryFn: () => getEvaluationResult(companyId, assignmentId),
    retry: false,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data?.status === "PUBLISHED") {
        return false;
      }
      const assignment = assignmentQuery.data;
      const awaitingAi =
        finalFormQuery.data?.status === "SUBMITTED" ||
        assignment?.status === "COMPLETED" ||
        assignment?.status === "CLOSED";
      if (!awaitingAi || !assignment || !employeeId) {
        return false;
      }
      const isParty =
        assignment.evaluateeEmployeeId === employeeId ||
        assignment.evaluatorEmployeeId === employeeId;
      return isParty ? 4000 : false;
    },
  });

  const suggestMutation = useMutation({
    mutationFn: () =>
      suggestEvaluationGoals(companyId, assignmentId, {
        userPrompt: userPrompt.trim() || undefined,
        goalCount: parsedAiGoalCount ?? AI_SUGGEST_GOAL_COUNT_MIN,
      }),
    onSuccess: async (result) => {
      queryClient.setQueryData<EvaluationGoal[]>(goalsKey, result.goals);
      queryClient.setQueryData<EvaluationGoalsAgreementStatus>(
        agreementKey,
        (current) =>
          current
            ? {
                ...current,
                hasAiSuggestion: true,
                goalsSubmittedForAgreementAt: null,
                evaluateeGoalsApprovedAt: null,
                evaluateeGoalsApprovalNote: null,
                evaluatorGoalsApprovedAt: null,
                companyAdminGoalsApprovedAt: null,
                goalCounts: {
                  ...current.goalCounts,
                  DRAFT: result.goals.length,
                  PENDING_AGREEMENT: 0,
                },
              }
            : current,
      );
      setGoalsAreDirty(false);
      setUserPrompt("");
      setIsSuggestConfirmationOpen(false);
      toast.success(
        `${toFarsiNumber(String(result.goals.length))} هدف پیشنهاد شد؛ پس از بازبینی، با «اهداف عملکردی مورد تأیید است» ارسال و تأیید کنید.`,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: agreementKey }),
        queryClient.invalidateQueries({ queryKey: assignmentKey }),
      ]);
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "پیشنهاد اهداف با هوش مصنوعی انجام نشد."),
      ),
  });

  const sendGoalsForAgreementMutation = useMutation({
    mutationFn: async (goals: EvaluationGoalInput[]) => {
      await replaceEvaluationGoals(companyId, assignmentId, goals);
      return submitEvaluationGoalsForAgreement(companyId, assignmentId);
    },
    onSuccess: async (result) => {
      queryClient.setQueryData<EvaluationGoal[]>(goalsKey, result.goals);
      setGoalsAreDirty(false);
      toast.success("اهداف برای توافق ارسال شدند.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: agreementKey }),
        queryClient.invalidateQueries({ queryKey: assignmentKey }),
      ]);
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "ارسال اهداف برای توافق انجام نشد."),
      ),
  });

  const adminConfirmGoalsMutation = useMutation({
    mutationFn: async (goals: EvaluationGoalInput[]) => {
      await replaceEvaluationGoals(companyId, assignmentId, goals);
      return approveEvaluationGoals(companyId, assignmentId);
    },
    onSuccess: async (status) => {
      queryClient.setQueryData<EvaluationGoalsAgreementStatus>(
        agreementKey,
        status,
      );
      setGoalsAreDirty(false);
      toast.success(
        status.locked
          ? "اهداف تأیید شدند و قفل شدند."
          : "تأیید مدیر ثبت شد؛ فقط تأیید ارزیابی‌شونده برای قفل اهداف باقی مانده است.",
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: goalsKey }),
        queryClient.invalidateQueries({ queryKey: agreementKey }),
        queryClient.invalidateQueries({ queryKey: assignmentKey }),
        queryClient.invalidateQueries({
          queryKey: ["profile", "person", "performance"],
        }),
      ]);
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "ثبت تأیید اهداف عملکردی انجام نشد."),
      ),
  });

  const evaluatorConfirmGoalsMutation = useMutation({
    mutationFn: async (goals: EvaluationGoalInput[]) => {
      await replaceEvaluationGoals(companyId, assignmentId, goals);
      return submitEvaluationGoalsForAgreement(companyId, assignmentId);
    },
    onSuccess: async (result) => {
      queryClient.setQueryData<EvaluationGoal[]>(goalsKey, result.goals);
      setGoalsAreDirty(false);
      toast.success(
        "اهداف ارسال شد و تأیید ارزیاب ثبت شد؛ مدیر شرکت بازبینی و تأیید می‌کند؛ سپس نوبت ارزیابی‌شونده است.",
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: agreementKey }),
        queryClient.invalidateQueries({ queryKey: assignmentKey }),
        queryClient.invalidateQueries({
          queryKey: ["profile", "person", "performance"],
        }),
      ]);
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(
          error,
          "ارسال و تأیید اهداف عملکردی انجام نشد.",
        ),
      ),
  });

  const approveMutation = useMutation({
    mutationFn: (note?: string) =>
      approveEvaluationGoals(
        companyId,
        assignmentId,
        note?.trim() ? { note: note.trim() } : undefined,
      ),
    onSuccess: async (status) => {
      setEvaluateeApprovalNote("");
      queryClient.setQueryData<EvaluationGoalsAgreementStatus>(
        agreementKey,
        status,
      );
      toast.success(
        status.locked
          ? "توافق سه‌طرفه تکمیل شد و اهداف قفل شدند."
          : "تأیید شما ثبت شد؛ منتظر تأیید سایر طرف‌ها بمانید.",
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: goalsKey }),
        queryClient.invalidateQueries({ queryKey: assignmentKey }),
        queryClient.invalidateQueries({
          queryKey: ["profile", "person", "performance"],
        }),
      ]);
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "ثبت تأیید اهداف انجام نشد.")),
  });

  const issueExternalAccessMutation = useMutation({
    mutationFn: () =>
      issueEvaluationExternalAccess(companyId, assignmentId, {
        revokeExisting: true,
      }),
    onSuccess: (result) => {
      setExternalLinkResult(result);
      toast.success("لینک دسترسی خارجی صادر شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "صدور لینک ارزیاب خارجی انجام نشد."),
      ),
  });

  const revokeExternalAccessMutation = useMutation({
    mutationFn: () => revokeEvaluationExternalAccess(companyId, assignmentId),
    onSuccess: (result) => {
      setExternalLinkResult(null);
      toast.success(
        result.revokedCount > 0
          ? "دسترسی ارزیاب خارجی لغو شد."
          : "دسترسی فعالی برای لغو وجود نداشت.",
      );
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "لغو دسترسی ارزیاب خارجی انجام نشد."),
      ),
  });

  const generateFinalFormMutation = useMutation({
    mutationFn: () =>
      generateEvaluationFinalForm(companyId, assignmentId, {
        userPrompt: finalPrompt.trim() || undefined,
      }),
    onSuccess: (form) => {
      queryClient.setQueryData<EvaluationFinalForm>(finalFormKey, form);
      setFinalResponses(form.responses ?? {});
      setFinalPrompt("");
      toast.success("فرم نهایی آماده شد.");
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "تولید فرم نهایی انجام نشد.")),
  });

  const prepareFinalFormMutation = useMutation({
    mutationFn: () => prepareEvaluationFinalForm(companyId, assignmentId),
    onSuccess: async (form) => {
      queryClient.setQueryData<EvaluationFinalForm>(finalFormKey, form);
      await queryClient.invalidateQueries({ queryKey: finalFormKey });
      toast.success("فرم نهایی از قالب دوره آماده شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "آماده‌سازی فرم نهایی انجام نشد."),
      ),
  });

  const bootstrapFinalFormMutation = useMutation({
    mutationFn: () => bootstrapEvaluationFinalForm(companyId, assignmentId),
    onSuccess: async (payload) => {
      await queryClient.invalidateQueries({ queryKey: finalFormKey });
      if (payload?.skipped && payload?.reason === "MISSING_FINAL_SNAPSHOT") {
        toast.error(
          "قالب فرم این روش در دوره تنظیم یا منتشر نشده است؛ از تنظیمات دوره قالب را انتخاب کنید.",
        );
        return;
      }
      toast.success("فرم نهایی بررسی یا آماده‌سازی شد.");
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "آماده‌سازی فرم نهایی انجام نشد.")),
  });

  const saveFinalFormMutation = useMutation({
    mutationFn: (responses: Record<string, unknown>) =>
      patchEvaluationFinalFormResponses(companyId, assignmentId, responses),
    onSuccess: (form) => {
      queryClient.setQueryData<EvaluationFinalForm>(finalFormKey, form);
      setFinalResponses(form.responses ?? {});
      toast.success("پیش‌نویس فرم نهایی ذخیره شد.");
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "ذخیرهٔ فرم نهایی انجام نشد.")),
  });

  const submitFinalFormMutation = useMutation({
    mutationFn: (responses: Record<string, unknown>) =>
      submitEvaluationFinalForm(companyId, assignmentId, responses),
    onSuccess: async (form) => {
      queryClient.setQueryData<EvaluationFinalForm>(finalFormKey, form);
      setFinalResponses(form.responses ?? {});
      setIsFinalSubmitConfirmationOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: assignmentKey }),
        queryClient.invalidateQueries({ queryKey: resultKey }),
      ]);
      toast.success(
        "فرم ارسال شد. تحلیل هوش مصنوعی آغاز شد؛ نتیجه در همین صفحه و کارتابل ارزیابی‌شونده نمایش داده می‌شود.",
      );
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "ارسال فرم نهایی انجام نشد.")),
  });

  useEffect(() => {
    const phase = assignmentQuery.data?.currentPhase;
    if (!searchParams.get("tab") && phase) {
      const next = new URLSearchParams(searchParams);
      next.set("tab", defaultTabForPhase(phase));
      setSearchParams(next, { replace: true });
    }
  }, [assignmentQuery.data?.currentPhase, searchParams, setSearchParams]);

  useEffect(() => {
    const assignment = assignmentQuery.data;
    if (!assignment || !employeeId) {
      return;
    }

    const isEvaluatorOnAssignment =
      assignment.evaluatorEmployeeId === employeeId;
    const useTopDownEndChat = usesGoalDerivedFinalChat(assignment);
    const lockToInitialTabOnly =
      isInitialPhaseReadOnlyArchive(assignment) &&
      assignment.status !== "CLOSED";
    const urlTab = parseAssignmentWorkspaceTab(searchParams.get("tab"));
    const workspaceTab: AssignmentWorkspaceTab = lockToInitialTabOnly
      ? "INITIAL"
      : (urlTab ??
          defaultTabForPhase(
            assignment.status === "CLOSED"
              ? (assignment.failedPhase ?? assignment.currentPhase)
              : assignment.currentPhase,
          ));
    const finalPhaseAiOpen = isFinalPhaseAiChatOpen(assignment);

    if (
      workspaceTab !== "END" ||
      useTopDownEndChat ||
      !isEvaluatorOnAssignment ||
      !finalPhaseAiOpen ||
      finalFormQuery.isLoading ||
      finalFormQuery.data ||
      prepareFinalFormMutation.isPending
    ) {
      return;
    }
    prepareFinalFormMutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- auto-prepare template form once
  }, [
    assignmentQuery.data,
    employeeId,
    searchParams,
    finalFormQuery.isLoading,
    finalFormQuery.data,
    prepareFinalFormMutation.isPending,
  ]);

  if (!hasEmployeeProfile(user) && !isCompanyAdminRole) {
    return (
      <main
        className="mx-auto max-w-3xl rounded-2xl border border-warning/30 bg-surface p-6"
        dir="rtl"
        role="alert"
      >
        <h1 className="font-bold text-text-primary">
          پروندهٔ کارمندی یافت نشد
        </h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          فضای اهداف و توافق برای ارزیاب، ارزیابی‌شونده یا مدیر شرکت در دسترس
          است.
        </p>
      </main>
    );
  }

  if (!companyId) {
    return <GoalError message="شناسهٔ شرکت برای این جلسه مشخص نیست." />;
  }

  if (!assignmentId) {
    return <GoalError message="شناسهٔ تخصیص معتبر نیست." />;
  }
  if (assignmentQuery.isLoading) {
    return <GoalLoading label="در حال دریافت تخصیص ارزیابی..." />;
  }
  if (assignmentQuery.error) {
    return (
      <GoalError
        message={getApiErrorMessage(
          assignmentQuery.error,
          "دریافت تخصیص ارزیابی انجام نشد.",
        )}
      />
    );
  }
  if (!assignmentQuery.data) {
    return <GoalError message="تخصیص ارزیابی یافت نشد." />;
  }

  const assignment = assignmentQuery.data;
  const isEvaluator = Boolean(
    employeeId && assignment.evaluatorEmployeeId === employeeId,
  );
  const isEvaluatee = Boolean(
    employeeId && assignment.evaluateeEmployeeId === employeeId,
  );
  const goals = goalsQuery.data ?? [];
  const lockedGoalsForChat = goals.filter((goal) => goal.status === "LOCKED");
  const agreement = agreementQuery.data;
  const initialPhaseEditable = isInitialPhaseEditable(assignment);
  const isAssignmentClosed = assignment.status === "CLOSED";
  const initialPhaseExpiredReadOnly =
    isInitialPhaseReadOnlyArchive(assignment) && !isAssignmentClosed;
  const lockToInitialTabOnly = initialPhaseExpiredReadOnly;
  const isInitialActive = initialPhaseEditable;
  const hasInternalEvaluator = Boolean(assignment.evaluatorEmployeeId);
  const useTopDownEndChat = usesGoalDerivedFinalChat(assignment);
  const finalChatPosterRole = resolveFinalChatPosterRole(assignment, {
    isEvaluatee,
    isEvaluator,
  });
  const isLocked = (agreement?.goalCounts.LOCKED ?? 0) > 0;
  const goalsAgreedForAiHub = goalsAgreedForSelfAssessment;
  const isPending =
    Boolean(agreement?.goalsSubmittedForAgreementAt) ||
    (agreement?.goalCounts.PENDING_AGREEMENT ?? 0) > 0;
  const hasDraftGoals = goals.some((goal) => goal.status === "DRAFT");
  const goalsWorkflowEligible =
    hasInternalEvaluator &&
    assignment.relationship !== "EXTERNAL_CUSTOMER" &&
    isInitialActive &&
    !isLocked;
  const canEditGoalsAsEvaluator =
    isEvaluator && goalsWorkflowEligible && hasDraftGoals && !isPending;
  const canEditGoalsAsAdmin =
    isCompanyAdminRole &&
    goalsWorkflowEligible &&
    goals.length > 0 &&
    isPending &&
    !agreement?.companyAdminGoalsApprovedAt;
  const canEditGoals = canEditGoalsAsEvaluator || canEditGoalsAsAdmin;
  const canSuggest =
    isEvaluator &&
    hasInternalEvaluator &&
    assignment.relationship !== "EXTERNAL_CUSTOMER" &&
    Boolean(agreement) &&
    isInitialActive &&
    !isPending &&
    !isLocked;
  const evaluatorAndAdminApproved = Boolean(
    agreement?.evaluatorGoalsApprovedAt && agreement?.companyAdminGoalsApprovedAt,
  );
  const canApproveAsEvaluator =
    isEvaluator &&
    isPending &&
    !isLocked &&
    !agreement?.evaluatorGoalsApprovedAt &&
    initialPhaseEditable;
  const canApproveAsAdmin =
    isCompanyAdminRole &&
    isPending &&
    !isLocked &&
    !agreement?.companyAdminGoalsApprovedAt &&
    initialPhaseEditable;
  const canApproveAsEvaluatee =
    isEvaluatee &&
    isPending &&
    !isLocked &&
    !agreement?.evaluateeGoalsApprovedAt &&
    evaluatorAndAdminApproved &&
    initialPhaseEditable;
  const canApprove =
    canApproveAsEvaluator || canApproveAsAdmin || canApproveAsEvaluatee;
  const approveHint = canApproveAsAdmin
    ? "پس از تأیید شما، فقط ارزیابی‌شونده برای تأیید نهایی باقی می‌ماند (تأیید ارزیاب نیازی به تکرار ندارد)."
    : canApproveAsEvaluator
      ? "پس از تأیید شما و مدیر شرکت، ارزیابی‌شونده می‌تواند اهداف را تأیید کند."
      : canApproveAsEvaluatee
        ? "با تأیید نهایی شما، در صورت تکمیل سایر تأییدها اهداف قفل می‌شوند."
        : isEvaluatee && isPending && !evaluatorAndAdminApproved
          ? EVALUATEE_GOALS_APPROVE_ONLY_HINT
          : isEvaluatee && isPending && evaluatorAndAdminApproved
            ? "ارزیاب و مدیر شرکت تأیید کرده‌اند؛ اکنون می‌توانید تأیید نهایی کنید."
            : "";
  const ownApprovalAt = resolveOwnApprovalAt(agreement, {
    isEvaluator,
    isEvaluatee,
    isCompanyAdmin: isCompanyAdminRole,
  });
  const activeApproveRole = resolveActiveApproveRole({
    canApproveAsEvaluator,
    canApproveAsAdmin,
    canApproveAsEvaluatee,
  });
  const isGoalsLoading = goalsQuery.isLoading || agreementQuery.isLoading;
  const isWorkspaceBusy =
    sendGoalsForAgreementMutation.isPending ||
    adminConfirmGoalsMutation.isPending ||
    evaluatorConfirmGoalsMutation.isPending ||
    suggestMutation.isPending ||
    approveMutation.isPending;
  const canAccessGoalsWorkspace =
    isEvaluator ||
    isEvaluatee ||
    (isCompanyAdminRole &&
      hasInternalEvaluator &&
      assignment.relationship !== "EXTERNAL_CUSTOMER");
  const stage = isLocked ? "locked" : isPending ? "pending" : "draft";
  const goalsVersion = goals
    .map((goal) => `${goal.id}:${goal.updatedAt}:${goal.status}`)
    .join("|");

  const urlTab = parseAssignmentWorkspaceTab(searchParams.get("tab"));
  const workspaceTab: AssignmentWorkspaceTab = lockToInitialTabOnly
    ? "INITIAL"
    : (urlTab ??
        defaultTabForPhase(
          isAssignmentClosed
            ? (assignment.failedPhase ?? assignment.currentPhase)
            : assignment.currentPhase,
        ));

  const setWorkspaceTab = (tab: AssignmentWorkspaceTab) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", tab);
    setSearchParams(next, { replace: true });
  };

  const isCompanyAdmin = isCompanyAdminRole;
  const showCompanyAdminGoalsBanner =
    isCompanyAdmin &&
    !isEvaluator &&
    !isEvaluatee &&
    canAccessGoalsWorkspace;
  const companyAdminInitialFromEvaluationHub =
    isCompanyAdminRole &&
    workspaceTab === "INITIAL" &&
    hasInternalEvaluator &&
    assignment.relationship !== "EXTERNAL_CUSTOMER";
  const evaluateeDisplayName = assignment.evaluatee?.name ?? "—";
  const evaluatorDisplayName =
    assignment.evaluatorEmployee?.name ??
    assignment.evaluatorExternal?.displayName ??
    "—";

  const duringPhaseAiOpen = isDuringPhaseAiChatOpen(assignment);
  const duringAiParticipants = duringAiConversationQuery.data?.participants;
  let duringPosterRole: "EVALUATEE" | "EVALUATOR" | null = null;
  let duringPosterName: string | null = null;
  if (isEvaluatee) {
    duringPosterRole = "EVALUATEE";
    duringPosterName = duringAiParticipants?.evaluatee?.name ?? evaluateeDisplayName;
  } else if (isEvaluator) {
    duringPosterRole = "EVALUATOR";
    duringPosterName = duringAiParticipants?.evaluator?.name ?? evaluatorDisplayName;
  }
  const duringCanPostAi =
    duringPhaseAiOpen && Boolean(duringPosterRole);
  const finalPhaseAiOpen = isFinalPhaseAiChatOpen(assignment);

  const duringAiComposerDisabledReason = duringPhaseAiOpen
    ? undefined
    : "مهلت فاز حین دوره به پایان رسیده است؛ می‌توانید تاریخچهٔ گفتگو را مرور کنید.";

  const initialAiParticipants = initialAiConversationQuery.data?.participants;
  let initialPosterRole: "EVALUATEE" | "EVALUATOR" | null = null;
  let initialPosterName: string | null = null;
  if (isEvaluatee) {
    initialPosterRole = "EVALUATEE";
    initialPosterName =
      initialAiParticipants?.evaluatee?.name ?? evaluateeDisplayName;
  } else if (isEvaluator) {
    initialPosterRole = "EVALUATOR";
    initialPosterName =
      initialAiParticipants?.evaluator?.name ?? evaluatorDisplayName;
  }

  const goalsWorkspace = (
    <>
      {agreementQuery.error ? (
        <GoalError
          message={getApiErrorMessage(
            agreementQuery.error,
            "دریافت وضعیت توافق اهداف انجام نشد.",
          )}
        />
      ) : null}

      {isGoalsLoading ? (
        <GoalLoading label="در حال دریافت اهداف و وضعیت توافق..." />
      ) : goalsQuery.error ? (
        <GoalError
          message={getApiErrorMessage(
            goalsQuery.error,
            "دریافت اهداف انجام نشد.",
          )}
        />
      ) : (
        <>
          {assignment.relationship === "EXTERNAL_CUSTOMER" ? (
            <div className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm leading-6 text-text-secondary">
              جریان هدف‌گذاری این فاز برای ارزیاب خارجی پشتیبانی نمی‌شود.
            </div>
          ) : null}
          {isEvaluator && !hasInternalEvaluator ? (
            <div className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm leading-6 text-text-secondary">
              برای شروع هدف‌گذاری، این تخصیص باید ارزیاب داخلی داشته باشد.
            </div>
          ) : null}
          {canSuggest ? (
            <section className="rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/5 to-surface p-4 shadow-sm sm:p-5">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                  <Sparkles className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-bold text-text-primary">
اهداف عملکردی فرد                  </h2>
                  <p className="mt-1 text-xs leading-5 text-text-secondary">
                    پیشنهادها بر اساس زمینهٔ سازمانی ثبت‌شده برای تخصیص تولید
                    می‌شوند؛ ارزیاب می‌تواند آن‌ها را بازبینی و ویرایش کند.
                  </p>
                </div>
              </div>
              <label className="mt-4 block text-xs font-semibold text-text-secondary">
متن توضیحات چالش ها و ضعف های فرد                <Textarea
                  value={userPrompt}
                  maxLength={4000}
                  onChange={(event) => setUserPrompt(event.currentTarget.value)}
                  className={textAreaClassName}
                  placeholder="زمینه یا اولویت خاصی را برای پیشنهاد هدف‌ها بنویسید."
                />
              </label>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="w-40">
                  <label className="block text-xs font-semibold text-text-secondary">
                    تعداد هدف پیشنهادی
                    <Input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      value={goalCountInput}
                      onChange={(event) => {
                        const next = event.currentTarget.value;
                        if (next === "") {
                          setGoalCountInput("");
                          return;
                        }
                        const digitsOnly = next.replace(/[^\d]/g, "");
                        setGoalCountInput(digitsOnly);
                      }}
                      onBlur={() => {
                        if (goalCountInput.trim() === "") {
                          setGoalCountInput(String(AI_SUGGEST_GOAL_COUNT_MIN));
                        }
                      }}
                      aria-invalid={Boolean(aiGoalCountError)}
                      className={fieldClassName}
                    />
                  </label>
                  <p className="mt-1 text-[11px] leading-4 text-text-secondary">
                    {toFarsiNumber(String(AI_SUGGEST_GOAL_COUNT_MIN))} تا{" "}
                    {toFarsiNumber(String(AI_SUGGEST_GOAL_COUNT_MAX))} · فقط
                    عدد صحیح
                  </p>
                  {aiGoalCountError ? (
                    <p className="mt-1 text-[11px] text-danger" role="status">
                      {aiGoalCountError}
                    </p>
                  ) : null}
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    if (goals.length > 0 || goalsAreDirty) {
                      setIsSuggestConfirmationOpen(true);
                    } else {
                      suggestMutation.mutate();
                    }
                  }}
                  disabled={isWorkspaceBusy || Boolean(aiGoalCountError)}
                  className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
                >
                  {suggestMutation.isPending ? (
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Sparkles className="size-4" aria-hidden="true" />
                  )}
                  {suggestMutation.isPending
                    ? "در حال تولید..."
                    : goals.length
                      ? "تولید دوبارهٔ پیشنهادها"
                      : "پیشنهاد اهداف"}
                </Button>
              </div>
            </section>
          ) : null}

          {agreement &&
          (isPending ||
            isLocked ||
            agreement.goalsSubmittedForAgreementAt) ? (
            <AgreementStatusPanel status={agreement} />
          ) : null}

          {canEditGoals ? (
            <GoalDraftEditor
              key={goalsVersion}
              goals={goals}
              isBusy={isWorkspaceBusy}
              onDirtyChange={setGoalsAreDirty}
              onSendForAgreement={(drafts) => {
                if (canEditGoalsAsEvaluator) {
                  evaluatorConfirmGoalsMutation.mutate(drafts);
                } else if (canEditGoalsAsAdmin) {
                  adminConfirmGoalsMutation.mutate(drafts);
                } else {
                  sendGoalsForAgreementMutation.mutate(drafts);
                }
              }}
              isSendingForAgreement={
                canEditGoalsAsEvaluator
                  ? evaluatorConfirmGoalsMutation.isPending
                  : canEditGoalsAsAdmin
                    ? adminConfirmGoalsMutation.isPending
                    : sendGoalsForAgreementMutation.isPending
              }
              sendForAgreementLabel={
                canEditGoalsAsEvaluator || canEditGoalsAsAdmin
                  ? PERFORMANCE_GOALS_APPROVE_LABEL
                  : undefined
              }
              sendForAgreementPendingLabel={
                canEditGoalsAsEvaluator || canEditGoalsAsAdmin
                  ? "در حال ثبت تأیید..."
                  : undefined
              }
            />
          ) : goals.length > 0 ? (
            <GoalReadonlyList
              goals={goals}
              title={
               "سند توافقنامه مدیریت عملکرد"
              }
            />
          ) : !canSuggest ? (
            <section className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
              <h2 className="font-bold text-text-primary">
                هنوز هدفی برای این تخصیص ثبت نشده است
              </h2>
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                {isInitialActive
                  ? isCompanyAdminRole
                    ? agreement?.hasAiSuggestion
                      ? agreement?.companyAdminGoalsApprovedAt
                        ? "تأیید شما ثبت شده است؛ دیگر امکان ویرایش اهداف برای مدیر شرکت وجود ندارد."
                        : isPending
                          ? "پس از تأیید ارزیاب، می‌توانید اهداف را ویرایش کنید و با یک دکمه تأیید کنید؛ ارزیاب نیازی به تأیید مجدد ندارد."
                          : "تا زمانی که ارزیاب اهداف را ارسال نکند، تأیید مدیر شرکت ممکن نیست."
                      : "تا زمانی که ارزیاب پیشنهاد هوشمند اهداف را ثبت نکند، ویرایش و تأیید در دسترس نیست."
                    : "پیشنهاد و ویرایش اهداف در دسترس ارزیاب داخلی این تخصیص است؛ پس از ارسال برای توافق، تأیید ارزیاب، مدیر شرکت و ارزیابی‌شونده لازم است."
                  : initialPhaseExpiredReadOnly
                    ? "مهلت مرحله آغاز دوره تمام شده است. اگر اهداف قبلاً قفل شده باشند، در همین صفحه نمایش داده می‌شوند."
                    : "جریان هدف‌گذاری فقط در فاز اولیهٔ فعال انجام می‌شود."}
              </p>
            </section>
          ) : null}

          {goals.length > 0 ? (
            <EvaluateeGoalsApprovalNoteBlock
              note={agreement?.evaluateeGoalsApprovalNote}
              editable={
                canApproveAsEvaluatee &&
                !(
                  canEditGoals &&
                  (canApproveAsEvaluator || canApproveAsAdmin)
                )
              }
              value={evaluateeApprovalNote}
              onChange={setEvaluateeApprovalNote}
            />
          ) : null}

          {approveHint && !canApprove ? (
            <section
              className={`rounded-2xl border bg-surface p-4 text-xs leading-6 text-text-secondary ${
                isEvaluatee && isPending
                  ? "border-primary/20 bg-primary-light/5"
                  : "border-border"
              }`}
              role="status"
            >
              {isEvaluatee && isPending ? (
                <p className="mb-1 text-[11px] font-bold text-primary">
                  نقش شما: ارزیابی‌شونده
                </p>
              ) : null}
              {approveHint}
            </section>
          ) : null}

          {canApproveAsEvaluatee &&
          !(
            canEditGoals &&
            (canApproveAsEvaluator || canApproveAsAdmin)
          ) ? (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-success/30 bg-success/5 p-4">
              <div>
                <h2 className="font-bold text-text-primary">تأیید نهایی شما</h2>
                <p className="mt-1 text-xs leading-5 text-text-secondary">
                  {EVALUATEE_GOALS_APPROVE_ONLY_HINT}
                </p>
              </div>
              <Button
                type="button"
                onClick={() => approveMutation.mutate(evaluateeApprovalNote)}
                disabled={approveMutation.isPending}
                className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
              >
                {approveMutation.isPending ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Check className="size-4" aria-hidden="true" />
                )}
                {goalApproveButtonLabel("EVALUATEE")}
              </Button>
            </section>
          ) : null}

          {(canApproveAsEvaluator || canApproveAsAdmin) &&
          !(
            canEditGoals &&
            (canApproveAsEvaluator || canApproveAsAdmin)
          ) ? (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary-light/10 p-4">
              <div>
                <h2 className="font-bold text-text-primary">تأیید اهداف</h2>
                <p className="mt-1 text-xs leading-5 text-text-secondary">
                  {approveHint ||
                    "با تکمیل تأیید ارزیاب و مدیر شرکت، نوبت ارزیابی‌شونده برای تأیید نهایی می‌شود."}
                </p>
              </div>
              <Button
                type="button"
                onClick={() => approveMutation.mutate()}
                disabled={approveMutation.isPending}
                className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
              >
                {approveMutation.isPending ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Check className="size-4" aria-hidden="true" />
                )}
                {activeApproveRole
                  ? goalApproveButtonLabel(activeApproveRole)
                  : PERFORMANCE_GOALS_APPROVE_LABEL}
              </Button>
            </section>
          ) : null}

          {ownApprovalAt && !initialPhaseExpiredReadOnly ? (
            <p
              className="rounded-xl border border-success/20 bg-success/5 p-3 text-sm text-success"
              role="status"
            >
              تأیید شما در {formatApprovalDate(ownApprovalAt)} ثبت شده است.
            </p>
          ) : null}
        </>
      )}
    </>
  );

  return (
    <main className="mx-auto max-w-6xl space-y-5 pb-8" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">مدیریت عملکرد</p>
        <h1 className="mt-1 text-xl font-bold text-text-primary">
          فضای کار تخصیص
        </h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          {assignment.cycle?.name ?? "دوره مدیریت عملکرد"} ·{" "}
          {relationshipLabel(assignment.relationship)}
        </p>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-xl bg-background p-3">
            <dt className="text-xs text-text-secondary">ارزیابی‌شونده</dt>
            <dd className="mt-1 font-semibold text-text-primary">
              {assignment.evaluatee?.name ?? "—"}
            </dd>
          </div>
          <div className="rounded-xl bg-background p-3">
            <dt className="text-xs text-text-secondary">ارزیاب</dt>
            <dd className="mt-1 font-semibold text-text-primary">
              {assignment.evaluatorEmployee?.name ??
                assignment.evaluatorExternal?.displayName ??
                "—"}
            </dd>
          </div>
          <div className="rounded-xl bg-background p-3">
            <dt className="text-xs text-text-secondary">
              {isAssignmentClosed ? "وضعیت ارزیابی" : "فاز جاری"}
            </dt>
            <dd className="mt-1 font-semibold text-text-primary">
              {isAssignmentClosed
                ? "بسته‌شده"
                : phaseLabel(assignment.currentPhase)}
            </dd>
          </div>
        </dl>
        {workspaceTab === "INITIAL" && !initialPhaseExpiredReadOnly ? (
          <AgreementStepper stage={stage} />
        ) : null}
      </header>
      <EvaluationAssignmentRoleBanner
        isEvaluator={isEvaluator}
        isEvaluatee={isEvaluatee}
        isCompanyAdmin={isCompanyAdmin}
        evaluateeName={evaluateeDisplayName}
        evaluatorName={evaluatorDisplayName}
        cycleId={assignment.cycleId}
        backTo={
          companyAdminInitialFromEvaluationHub ? "/evaluation" : undefined
        }
        backLabel={
          companyAdminInitialFromEvaluationHub
            ? "بازگشت به مدیریت عملکرد"
            : undefined
        }
        backState={
          companyAdminInitialFromEvaluationHub && assignment.cycleId
            ? { selectCycleId: assignment.cycleId }
            : undefined
        }
      />
      {isAssignmentClosed || !initialPhaseExpiredReadOnly ? (
        <EvaluationAssignmentStatusBanner assignment={assignment} />
      ) : null}
      {!lockToInitialTabOnly ? (
        <EvaluationAssignmentPhaseTabs
          active={workspaceTab}
          currentPhase={assignment.currentPhase}
          onSelect={setWorkspaceTab}
          enableAllPhases={isAssignmentClosed}
        />
      ) : null}
      {workspaceTab === "INITIAL" ? (
        <div
          className="space-y-5"
          role="tabpanel"
          id="assignment-tab-INITIAL"
          aria-labelledby="assignment-tab-INITIAL"
        >
          {isAssignmentClosed ? (
            <section
              className="rounded-2xl border border-danger/30 bg-danger/10 p-4 text-sm leading-6"
              role="alert"
            >
              <p className="font-bold text-danger">این ارزیابی بسته شده است.</p>
              {formatAssignmentCloseReasonDetail(
                assignment.closeReason,
                assignment.closeReasonDetail,
              ) ? (
                <p className="mt-2 text-text-primary">
                  علت:{" "}
                  {formatAssignmentCloseReasonDetail(
                    assignment.closeReason,
                    assignment.closeReasonDetail,
                  )}
                </p>
              ) : null}
              {assignment.failedPhase ? (
                <p className="mt-1 text-text-secondary">
                  مرحلهٔ انجام‌نشده: {phaseLabel(assignment.failedPhase)}
                </p>
              ) : null}
              <p className="mt-2 text-xs text-text-secondary">
                ثبت اهداف یا اقدام جدید ممکن نیست؛ با تب‌های «آغاز دوره»، «حین
                دوره» و «پایان دوره» سوابق اهداف و گفتگو را مرور کنید.
              </p>
            </section>
          ) : initialPhaseExpiredReadOnly ? (
            <section
              className="rounded-2xl border border-danger/25 bg-danger/5 p-4 text-sm leading-6 text-text-primary"
              role="status"
            >
              <p className="font-semibold text-danger">
                مهلت مرحله آغاز دوره به پایان رسیده است.
              </p>
              <p className="mt-2 text-text-secondary">
                می‌توانید اهداف قفل‌شده، وضعیت توافق و تاریخچهٔ گفتگو را
                ببینید؛ ثبت یا ویرایش هدف، خودارزیابی جدید و ارسال پیام در چت
                ممکن نیست. در صورت تکمیل‌نشدن توافق اهداف یا خودارزیابی
                الزامی، سیستم این ارزیابی را به‌صورت خودکار می‌بندد.
              </p>
            </section>
          ) : null}
          {assignment.relationship === "EXTERNAL_CUSTOMER" &&
          !initialPhaseExpiredReadOnly ? (
            <section className="rounded-2xl border border-primary/20 bg-surface p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold text-text-primary">
                    دسترسی ارزیاب خارجی
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-text-secondary">
                    لینک یک‌بارمصرف برای تکمیل فرم نهایی توسط مخاطب خارجی صادر
                    شود.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => issueExternalAccessMutation.mutate()}
                    disabled={
                      issueExternalAccessMutation.isPending ||
                      revokeExternalAccessMutation.isPending
                    }
                    className="h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    صدور لینک جدید
                  </Button>
                  <Button
                    type="button"
                    onClick={() => revokeExternalAccessMutation.mutate()}
                    disabled={
                      revokeExternalAccessMutation.isPending ||
                      issueExternalAccessMutation.isPending
                    }
                    className="h-9 rounded-lg border border-danger/30 px-3 text-xs font-semibold text-danger disabled:opacity-50"
                  >
                    لغو دسترسی‌ها
                  </Button>
                </div>
              </div>
              {externalLinkResult ? (
                <div className="mt-4 rounded-xl border border-border bg-background p-3">
                  <p className="text-xs font-semibold text-text-secondary">
                    لینک دسترسی مهمان
                  </p>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <Input
                      readOnly
                      value={`${window.location.origin}/evaluation/external/${encodeURIComponent(assignment.id)}?token=${encodeURIComponent(externalLinkResult.token)}`}
                      className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-xs text-text-primary"
                      dir="ltr"
                    />
                    <Button
                      type="button"
                      onClick={async () => {
                        const link = `${window.location.origin}/evaluation/external/${encodeURIComponent(assignment.id)}?token=${encodeURIComponent(externalLinkResult.token)}`;
                        try {
                          await navigator.clipboard.writeText(link);
                          toast.success("لینک کپی شد.");
                        } catch {
                          toast.error(
                            "کپی لینک ممکن نیست؛ متن را به‌صورت دستی کپی کنید.",
                          );
                        }
                      }}
                      className="h-10 rounded-xl border border-primary/30 px-4 text-xs font-semibold text-primary"
                    >
                      کپی لینک
                    </Button>
                  </div>
                  <p className="mt-2 text-xs text-text-secondary">
                    انقضا:{" "}
                    {formatApprovalDate(externalLinkResult.expiresAt) ?? "—"}
                  </p>
                </div>
              ) : null}
            </section>
          ) : null}

          {!canAccessGoalsWorkspace ? (
            <GoalError message="دسترسی به اهداف این تخصیص برای شما فعال نیست." />
          ) : null}

          {showCompanyAdminGoalsBanner ? (
            <CompanyAdminGoalsAgreementBanner />
          ) : null}

          {canAccessGoalsWorkspace ? goalsWorkspace : null}

          <EvaluationAssignmentInitialAiSection
            companyId={companyId}
            assignmentId={assignmentId}
            closesAt={
              assignment.phases?.find((phase) => phase.phase === "INITIAL")
                ?.closesAt ?? null
            }
            initialPhaseOpen={isInitialActive}
            goalsAgreed={goalsAgreedForAiHub}
            goalsAgreementLoading={isGoalsLoading}
            isEvaluatee={isEvaluatee}
            isEvaluator={isEvaluator}
            posterRole={initialPosterRole}
            posterName={initialPosterName}
            allowClosedHistory={isAssignmentClosed}
            initialPhaseExpiredArchive={initialPhaseExpiredReadOnly}
            lockedGoals={lockedGoalsForChat}
          />
        </div>
      ) : null}
      {workspaceTab === "DURING" ? (
        <div className="space-y-5" role="tabpanel" id="assignment-tab-DURING">
          {!isPhaseAtLeast(assignment.currentPhase, "DURING") ? (
            <AssignmentPhasePlaceholder
              title="فاز حین دوره هنوز فعال نشده"
              description="پس از پیشرفت تخصیص به فاز «حین دوره»، گفتگوی مشترک با دستیار در این تب در دسترس می‌شود."
            />
          ) : (
            <DuringPhaseSection
              companyId={companyId}
              assignmentId={assignmentId}
              closesAt={
                assignment.phases?.find((phase) => phase.phase === "DURING")
                  ?.closesAt ?? null
              }
              duringPhaseOpen={duringPhaseAiOpen}
              canPostAi={duringCanPostAi}
              posterRole={duringPosterRole}
              posterName={duringPosterName}
              composerDisabledReason={duringAiComposerDisabledReason}
              lockedGoals={lockedGoalsForChat}
            />
          )}
        </div>
      ) : null}
      {workspaceTab === "END" ? (
        <div className="space-y-5" role="tabpanel" id="assignment-tab-END">
          {!isPhaseAtLeast(assignment.currentPhase, "FINAL") ? (
            <AssignmentPhasePlaceholder
              title="فاز پایان دوره هنوز شروع نشده"
              description="پس از ورود به فاز پایان دوره: ارزیابی توسط مدیر با گفتگو و فرم هوشمند؛ سایر روش‌ها با فرم قالب دوره و تحلیل AI."
            />
          ) : (
            <>
              {Boolean(
                assignment.evaluatorExternalContactId &&
                !assignment.evaluatorEmployeeId,
              ) ? (
                <FinalFormSection
                  isEvaluatee={isEvaluatee}
                  isEvaluator={isEvaluator}
                  isCompanyAdmin={isCompanyAdmin}
                  relationship={assignment.relationship}
                  hasExternalEvaluator
                  form={finalFormQuery.data}
                  isLoading={finalFormQuery.isLoading}
                  responses={{
                    ...(finalFormQuery.data?.responses ?? {}),
                    ...finalResponses,
                  }}
                  prompt={finalPrompt}
                  onPromptChange={setFinalPrompt}
                  onResponseChange={(questionId, value) =>
                    setFinalResponses((current) => ({
                      ...current,
                      [questionId]: value,
                    }))
                  }
                  onGenerate={() => generateFinalFormMutation.mutate()}
                  onBootstrap={() => bootstrapFinalFormMutation.mutate()}
                  onPrepare={() => prepareFinalFormMutation.mutate()}
                  onSave={() =>
                    saveFinalFormMutation.mutate({
                      ...(finalFormQuery.data?.responses ?? {}),
                      ...finalResponses,
                    })
                  }
                  onSubmit={() => setIsFinalSubmitConfirmationOpen(true)}
                  isSubmitConfirmationOpen={isFinalSubmitConfirmationOpen}
                  onSubmitConfirmationClose={() =>
                    setIsFinalSubmitConfirmationOpen(false)
                  }
                  onSubmitConfirmed={() =>
                    submitFinalFormMutation.mutate({
                      ...(finalFormQuery.data?.responses ?? {}),
                      ...finalResponses,
                    })
                  }
                  isGenerating={generateFinalFormMutation.isPending}
                  isBootstrapping={bootstrapFinalFormMutation.isPending}
                  isPreparing={prepareFinalFormMutation.isPending}
                  isSaving={saveFinalFormMutation.isPending}
                  isSubmitting={submitFinalFormMutation.isPending}
                />
              ) : useTopDownEndChat ? (
                <EvaluationAssignmentEndAiSection
                  companyId={companyId}
                  assignmentId={assignmentId}
                  closesAt={
                    assignment.phases?.find((phase) => phase.phase === "FINAL")
                      ?.closesAt ?? null
                  }
                  finalPhaseOpen={finalPhaseAiOpen}
                  isEvaluator={isEvaluator}
                  isEvaluatee={isEvaluatee}
                  evaluateeDisplayName={evaluateeDisplayName}
                  posterRole={finalChatPosterRole}
                  posterName={
                    finalChatPosterRole === "EVALUATOR"
                      ? evaluatorDisplayName
                      : finalChatPosterRole === "EVALUATEE"
                        ? evaluateeDisplayName
                        : null
                  }
                  finalForm={finalFormQuery.data}
                  finalFormLoading={finalFormQuery.isLoading}
                  resultInvalidateQueryKey={resultKey}
                />
              ) : (
                <FinalFormSection
                  isEvaluatee={isEvaluatee}
                  isEvaluator={isEvaluator}
                  isCompanyAdmin={isCompanyAdmin}
                  relationship={assignment.relationship}
                  hasExternalEvaluator={false}
                  form={finalFormQuery.data}
                  isLoading={
                    finalFormQuery.isLoading ||
                    prepareFinalFormMutation.isPending
                  }
                  responses={{
                    ...(finalFormQuery.data?.responses ?? {}),
                    ...finalResponses,
                  }}
                  prompt={finalPrompt}
                  onPromptChange={setFinalPrompt}
                  onResponseChange={(questionId, value) =>
                    setFinalResponses((current) => ({
                      ...current,
                      [questionId]: value,
                    }))
                  }
                  onGenerate={() => generateFinalFormMutation.mutate()}
                  onBootstrap={() => bootstrapFinalFormMutation.mutate()}
                  onPrepare={() => prepareFinalFormMutation.mutate()}
                  onSave={() =>
                    saveFinalFormMutation.mutate({
                      ...(finalFormQuery.data?.responses ?? {}),
                      ...finalResponses,
                    })
                  }
                  onSubmit={() => setIsFinalSubmitConfirmationOpen(true)}
                  isSubmitConfirmationOpen={isFinalSubmitConfirmationOpen}
                  onSubmitConfirmationClose={() =>
                    setIsFinalSubmitConfirmationOpen(false)
                  }
                  onSubmitConfirmed={() =>
                    submitFinalFormMutation.mutate({
                      ...(finalFormQuery.data?.responses ?? {}),
                      ...finalResponses,
                    })
                  }
                  isGenerating={generateFinalFormMutation.isPending}
                  isBootstrapping={bootstrapFinalFormMutation.isPending}
                  isPreparing={prepareFinalFormMutation.isPending}
                  isSaving={saveFinalFormMutation.isPending}
                  isSubmitting={submitFinalFormMutation.isPending}
                />
              )}
              {isEvaluatee ? (
                <EvaluateePublishedResultPanel
                  result={resultQuery.data}
                  resultLoading={resultQuery.isLoading}
                  awaitingAi={assignment.status === "COMPLETED"}
                />
              ) : null}
              {isEvaluator &&
              !useTopDownEndChat &&
              finalFormQuery.data?.status === "SUBMITTED" ? (
                <EvaluatorAiAnalysisPanel
                  relationship={assignment.relationship}
                  result={resultQuery.data}
                  resultLoading={resultQuery.isLoading}
                  isFetching={resultQuery.isFetching}
                />
              ) : null}
            </>
          )}
        </div>
      ) : null}{" "}
      <Modal
        isOpen={isSuggestConfirmationOpen}
        title="جایگزینی اهداف پیش‌نویس"
        description="پیشنهاد جدید، اهداف پیش‌نویس فعلی و ویرایش‌های ذخیره‌نشده را جایگزین می‌کند."
        onClose={() => setIsSuggestConfirmationOpen(false)}
        closeDisabled={suggestMutation.isPending}
        footer={
          <>
            <Button
              type="button"
              onClick={() => setIsSuggestConfirmationOpen(false)}
              disabled={suggestMutation.isPending}
              className="h-10 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={() => suggestMutation.mutate()}
              disabled={
                suggestMutation.isPending || Boolean(aiGoalCountError)
              }
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              ادامه و تولید
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          این کار اهداف پیش‌نویس قبلی را حذف می‌کند. پس از ارسال برای توافق،
          تولید دوباره امکان‌پذیر نیست.
        </p>
      </Modal>
    </main>
  );
}

function EvaluateeGoalsApprovalNoteBlock({
  note,
  editable,
  value,
  onChange,
}: {
  note?: string | null;
  editable: boolean;
  value: string;
  onChange: (next: string) => void;
}) {
  const savedNote = note?.trim() ?? "";
  if (!editable && !savedNote) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <h2 className="text-sm font-bold text-text-primary">
        توضیح ارزیابی‌شونده{" "}
        {editable ? (
          <span className="text-xs font-normal text-text-secondary">
            (اختیاری)
          </span>
        ) : null}
      </h2>
      {editable ? (
        <>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            در صورت تمایل می‌توانید توضیحی برای ارزیاب و مدیر شرکت بنویسید؛ پس
            از تأیید برای همه نمایش داده می‌شود.
          </p>
          <Textarea
            value={value}
            maxLength={2000}
            onChange={(event) => onChange(event.currentTarget.value)}
            className={`${textAreaClassName} mt-3`}
            placeholder="مثلاً: با اهداف موافقم؛ در طول دوره برای هدف سوم به هماهنگی بیشتری نیاز دارم."
          />
        </>
      ) : (
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
          {savedNote}
        </p>
      )}
    </section>
  );
}

function GoalReadonlyList({
  goals,
  title,
}: {
  goals: EvaluationGoal[];
  title: string;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <h2 className="font-bold text-text-primary">{title}</h2>
      <ol className="mt-4 space-y-3">
        {goals.map((goal, index) => (
          <li key={goal.id} className="rounded-xl border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-text-primary">
                {toFarsiNumber(String(index + 1))}. {goal.title}
              </h3>
              <span className="rounded-full bg-background px-2 py-1 text-xs text-text-secondary">
                {goalStatusLabel(goal.status)}
              </span>
            </div>
            <p className="mt-2 text-sm leading-6 text-text-secondary">
              {goal.successCriteria}
            </p>
            <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {goal.ratingScale.levels.map((level) => (
                <li
                  key={level.score}
                  className="rounded-lg bg-background p-3 text-xs"
                >
                  <p className="font-bold text-primary">
                    {toFarsiNumber(String(level.score))}. {level.label}
                  </p>
                  <p className="mt-1 leading-5 text-text-secondary">
                    {level.description}
                  </p>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
    </section>
  );
}

function AgreementStatusPanel({
  status,
}: {
  status: EvaluationGoalsAgreementStatus;
}) {
  const approvals = [
    {
      label: "ارزیاب",
      value: status.evaluatorGoalsApprovedAt,
    },
    {
      label: "مدیر شرکت",
      value: status.companyAdminGoalsApprovedAt ?? null,
    },
    {
      label: "ارزیابی‌شونده",
      value: status.evaluateeGoalsApprovedAt,
    },
  ];
  const workflowLabel = goalsWorkflowStatusLabel(status.goalsWorkflowStatus);

  return (
    <section className="rounded-2xl border border-primary/20 bg-primary-light/10 p-4">
      <h2 className="font-bold text-text-primary">وضعیت توافق سه‌طرفه</h2>
      <p className="mt-1 text-xs text-text-secondary">
        ارسال برای توافق:{" "}
        {formatApprovalDate(status.goalsSubmittedForAgreementAt) ?? "—"}
        {workflowLabel ? ` · ${workflowLabel}` : ""}
      </p>
      {status.evaluateeGoalsRejectedAt ? (
        <p className="mt-2 text-xs text-text-secondary">
          سوابق (دادهٔ قدیمی): رد توسط ارزیابی‌شونده در{" "}
          {formatApprovalDate(status.evaluateeGoalsRejectedAt) ?? "—"}
          {status.evaluateeGoalsRejectionReason
            ? ` · ${status.evaluateeGoalsRejectionReason}`
            : ""}
          . رد اهداف در جریان فعلی پشتیبانی نمی‌شود.
        </p>
      ) : null}
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {approvals.map((approval) => (
          <li
            key={approval.label}
            className="flex items-center gap-2 rounded-xl bg-surface p-3 text-sm"
          >
            {approval.value ? (
              <Check
                className="size-4 shrink-0 text-success"
                aria-hidden="true"
              />
            ) : (
              <Circle
                className="size-4 shrink-0 text-text-secondary"
                aria-hidden="true"
              />
            )}
            <span className="text-text-primary">
              {approval.label}:{" "}
              {approval.value
                ? `تأییدشده · ${formatApprovalDate(approval.value) ?? "—"}`
                : "در انتظار تأیید"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AgreementStepper({
  stage,
}: {
  stage: "draft" | "pending" | "locked";
}) {
  const steps = [
    { id: "draft", label: "پیش‌نویس" },
    { id: "pending", label: "منتظر تأیید سه‌طرفه" },
    { id: "locked", label: "قفل‌شده" },
  ] as const;
  const currentIndex = steps.findIndex((step) => step.id === stage);
  return (
    <ol className="mt-5 grid grid-cols-3 gap-2" aria-label="مراحل توافق اهداف">
      {steps.map((step, index) => {
        const complete = index < currentIndex;
        const current = index === currentIndex;
        return (
          <li
            key={step.id}
            className={`rounded-xl border px-3 py-2 text-center text-xs font-semibold ${
              current
                ? "border-primary/30 bg-primary-light/30 text-primary"
                : complete
                  ? "border-success/20 bg-success/5 text-success"
                  : "border-border bg-background text-text-secondary"
            }`}
            aria-current={current ? "step" : undefined}
          >
            {step.label}
          </li>
        );
      })}
    </ol>
  );
}

function normalizeStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) =>
        typeof item === "string"
          ? item.trim()
          : typeof item === "number"
            ? String(item)
            : "",
      )
      .filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    if (value.includes("\n")) {
      return value
        .split(/\n+/)
        .map((line) => line.replace(/^[-•*\d.)]+\s*/, "").trim())
        .filter(Boolean);
    }
    return [value.trim()];
  }
  return [];
}

function normalizePublishedSnapshot(
  snapshot: EvaluationPublishedSnapshot,
): EvaluationPublishedSnapshot {
  return {
    ...snapshot,
    title:
      typeof snapshot.title === "string" ? snapshot.title : "نتیجه ارزیابی دوره",
    executiveSummary:
      typeof snapshot.executiveSummary === "string"
        ? snapshot.executiveSummary
        : "",
    strengths: normalizeStringList(snapshot.strengths),
    developmentAreas: normalizeStringList(snapshot.developmentAreas),
    goalAlignmentNarrative:
      typeof snapshot.goalAlignmentNarrative === "string"
        ? snapshot.goalAlignmentNarrative
        : "",
    overallNarrative:
      typeof snapshot.overallNarrative === "string"
        ? snapshot.overallNarrative
        : "",
  };
}

function synthesisReportToPublishedSnapshot(
  report: Record<string, unknown> | undefined,
  relationship: string,
): EvaluationPublishedSnapshot | null {
  if (!report) {
    return null;
  }
  const executiveSummary =
    typeof report.executiveSummary === "string"
      ? report.executiveSummary
      : typeof report.summary === "string"
        ? report.summary
        : "";
  if (!executiveSummary.trim()) {
    return null;
  }
  return {
    version: 1,
    relationship,
    title:
      typeof report.title === "string" && report.title.trim()
        ? report.title
        : "نتیجه ارزیابی دوره",
    executiveSummary,
    strengths: normalizeStringList(report.strengths),
    developmentAreas: normalizeStringList(report.developmentAreas),
    goalAlignmentNarrative:
      typeof report.goalAlignmentNarrative === "string"
        ? report.goalAlignmentNarrative
        : "",
    overallNarrative:
      typeof report.overallNarrative === "string" ? report.overallNarrative : "",
    reviewHighlights:
      report.reviewHighlights &&
      typeof report.reviewHighlights === "object" &&
      !Array.isArray(report.reviewHighlights)
        ? (report.reviewHighlights as Record<string, unknown>)
        : {},
  };
}

function resolveVisibleEvaluationSnapshot(
  result: EvaluationResult | null | undefined,
  relationship: string,
): EvaluationPublishedSnapshot | null {
  if (result?.status === "PUBLISHED" && result.publishedSnapshot) {
    return normalizePublishedSnapshot(result.publishedSnapshot);
  }
  const fromDraft = synthesisReportToPublishedSnapshot(
    result?.draftSnapshot?.synthesis?.report as
      | Record<string, unknown>
      | undefined,
    relationship,
  );
  return fromDraft ? normalizePublishedSnapshot(fromDraft) : null;
}

function EvaluateePublishedResultPanel({
  result,
  resultLoading,
  awaitingAi,
}: {
  result: EvaluationResult | null | undefined;
  resultLoading: boolean;
  awaitingAi: boolean;
}) {
  const visiblePublished =
    result?.status === "PUBLISHED" ? result.publishedSnapshot : null;

  if (!awaitingAi && !visiblePublished && !resultLoading) {
    return null;
  }

  if (awaitingAi && !visiblePublished) {
    return (
      <section className="rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/5 to-surface p-4 shadow-sm sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            {resultLoading || !visiblePublished ? (
              <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="size-5" aria-hidden="true" />
            )}
          </span>
          <div>
            <h2 className="font-bold text-text-primary">نتیجهٔ ارزیابی من</h2>
            <p className="mt-1 text-sm leading-6 text-text-secondary" role="status">
              ارزیاب فرم را ارسال کرده است. تحلیل هوش مصنوعی در حال انجام است و
              پس از آماده شدن اینجا نمایش داده می‌شود.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (resultLoading && !visiblePublished) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <p className="text-sm text-text-secondary" role="status">
          در حال دریافت نتیجه...
        </p>
      </section>
    );
  }

  if (!visiblePublished) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <h2 className="font-bold text-text-primary">نتیجهٔ ارزیابی من</h2>
      <PublishedEvaluationResult snapshot={visiblePublished} />
    </section>
  );
}

function EvaluatorAiAnalysisPanel({
  relationship,
  result,
  resultLoading,
  isFetching,
}: {
  relationship: string;
  result: EvaluationResult | null | undefined;
  resultLoading: boolean;
  isFetching: boolean;
}) {
  const snapshot = resolveVisibleEvaluationSnapshot(result, relationship);
  const published = result?.status === "PUBLISHED";

  if (snapshot) {
    return (
      <section className="rounded-2xl border border-primary/30 bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-primary">تحلیل هوش مصنوعی</p>
            <h2 className="mt-1 font-bold text-text-primary">نتیجهٔ تحلیل دوره</h2>
            <p className="mt-1 text-xs text-text-secondary">
              {published
                ? "نتیجه منتشر شد و در کارتابل ارزیابی‌شونده نیز قابل مشاهده است."
                : "جمع‌بندی آماده است؛ در حال نهایی‌سازی انتشار..."}
            </p>
          </div>
          {isFetching && !resultLoading ? (
            <LoaderCircle
              className="size-5 animate-spin text-primary"
              aria-hidden="true"
            />
          ) : null}
        </div>
        <PublishedEvaluationResult snapshot={snapshot} />
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/5 to-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-bold text-text-primary">تحلیل هوش مصنوعی</h2>
          <p className="mt-1 text-sm leading-6 text-text-secondary" role="status">
            {resultLoading
              ? "در حال اتصال به سرویس تحلیل..."
              : "فرم ارسال شد. پاسخ‌ها به هوش مصنوعی فرستاده شده و گزارش جمع‌بندی به‌زودی اینجا نمایش داده می‌شود."}
          </p>
          <p className="mt-2 text-xs text-text-secondary">
            اگر تحلیل با خطا مواجه شود، نتیجه در کارتابل ارزیابی‌شونده منتشر
            نمی‌شود.
          </p>
        </div>
      </div>
    </section>
  );
}

function PublishedEvaluationResult({
  snapshot,
}: {
  snapshot: NonNullable<EvaluationResult["publishedSnapshot"]>;
}) {
  const normalized = normalizePublishedSnapshot(snapshot);
  const strengths = normalized.strengths;
  const developmentAreas = normalized.developmentAreas;

  return (
    <div className="mt-4 space-y-4">
      <header>
        <h3 className="text-base font-bold text-text-primary">
          {normalized.title || "نتیجه ارزیابی دوره"}
        </h3>
        {normalized.executiveSummary ? (
          <p className="mt-2 text-sm leading-7 text-text-secondary">
            {normalized.executiveSummary}
          </p>
        ) : null}
      </header>
      {strengths.length ? (
        <div className="rounded-xl border border-success/20 bg-success/5 p-4">
          <h4 className="text-sm font-bold text-success">نقاط قوت</h4>
          <ul className="mt-2 list-disc space-y-1 pr-5 text-sm leading-6 text-text-secondary">
            {strengths.map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {developmentAreas.length ? (
        <div className="rounded-xl border border-warning/20 bg-warning/5 p-4">
          <h4 className="text-sm font-bold text-warning">زمینه‌های توسعه</h4>
          <ul className="mt-2 list-disc space-y-1 pr-5 text-sm leading-6 text-text-secondary">
            {developmentAreas.map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {normalized.goalAlignmentNarrative ? (
        <div className="rounded-xl border border-border p-4">
          <h4 className="text-sm font-bold text-text-primary">
            هم‌راستایی با اهداف
          </h4>
          <p className="mt-2 text-sm leading-7 text-text-secondary">
            {normalized.goalAlignmentNarrative}
          </p>
        </div>
      ) : null}
      {normalized.overallNarrative ? (
        <div className="rounded-xl border border-border p-4">
          <h4 className="text-sm font-bold text-text-primary">جمع‌بندی</h4>
          <p className="mt-2 text-sm leading-7 text-text-secondary">
            {normalized.overallNarrative}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function DuringPhaseSection({
  companyId,
  assignmentId,
  closesAt,
  duringPhaseOpen,
  canPostAi,
  posterRole,
  posterName,
  composerDisabledReason,
  lockedGoals,
}: {
  companyId: string;
  assignmentId: string;
  closesAt: string | null;
  duringPhaseOpen: boolean;
  canPostAi: boolean;
  posterRole: "EVALUATEE" | "EVALUATOR" | null;
  posterName: string | null;
  composerDisabledReason?: string;
  lockedGoals: EvaluationGoal[];
}) {
  const [currentTime] = useState(() => Date.now());

  const isOverdue =
    Boolean(closesAt) &&
    !Number.isNaN(new Date(closesAt as string).getTime()) &&
    new Date(closesAt as string).getTime() < currentTime;

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-primary">فاز حین دوره</p>
          <h2 className="mt-1 font-bold text-text-primary">گفتگو با دستیار</h2>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            گفتگو آزاد نیست: هر طرف ابتدا یک هدف عملکردی و معیار آن را انتخاب
            می‌کند و سپس دربارهٔ همان معیار می‌نویسد؛ هر دو نفر و دستیار همهٔ
            پیام‌ها را می‌بینند.
          </p>
        </div>
        {closesAt ? (
          <div
            className={`rounded-xl px-3 py-2 text-xs ${
              isOverdue
                ? "bg-danger/10 font-bold text-danger"
                : "bg-background text-text-secondary"
            }`}
          >
            مهلت فاز: {formatApprovalDate(closesAt)}
            {isOverdue ? " — موعد گذشته است" : ""}
          </div>
        ) : null}
      </div>

      <div className="mt-5">
        {!duringPhaseOpen && !canPostAi ? (
          <p className="mb-3 rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs leading-5 text-danger">
            فاز حین دوره بسته است؛ ارسال پیام جدید ممکن نیست.
          </p>
        ) : null}
        <EvaluationAiChatFullscreenHost
          title="دستیار هوشمند"
          workspaceTitle="گفتگو با دستیار — فاز حین دوره"
          description="ارزیاب و ارزیابی‌شونده در یک نخ مشترک با دستیار گفتگو می‌کنند."
        >
          <EvaluationAssignmentSharedAiChat
            companyId={companyId}
            assignmentId={assignmentId}
            canPost={canPostAi}
            posterRole={posterRole}
            posterName={posterName}
            composerDisabledReason={composerDisabledReason}
            className="min-h-0 flex-1"
            layoutVariant="fullscreen"
            goalAnchoredChat={
              lockedGoals.length > 0 ? { goals: lockedGoals } : undefined
            }
          />
        </EvaluationAiChatFullscreenHost>
      </div>
    </section>
  );
}

function FinalFormSection({
  isEvaluatee,
  isEvaluator,
  isCompanyAdmin,
  relationship,
  hasExternalEvaluator,
  form,
  isLoading,
  responses,
  prompt,
  onPromptChange,
  onResponseChange,
  onGenerate,
  onBootstrap,
  onPrepare,
  onSave,
  onSubmit,
  isGenerating,
  isBootstrapping,
  isPreparing = false,
  isSaving,
  isSubmitting,
  isSubmitConfirmationOpen,
  onSubmitConfirmationClose,
  onSubmitConfirmed,
}: {
  isEvaluatee: boolean;
  isEvaluator: boolean;
  isCompanyAdmin: boolean;
  relationship: EvaluationAssignment["relationship"];
  hasExternalEvaluator: boolean;
  form: EvaluationFinalForm | null | undefined;
  isLoading: boolean;
  responses: Record<string, unknown>;
  prompt: string;
  onPromptChange: (value: string) => void;
  onResponseChange: (questionId: string, value: unknown) => void;
  onGenerate: () => void;
  onBootstrap: () => void;
  onPrepare?: () => void;
  onSave: () => void;
  onSubmit: () => void;
  isGenerating: boolean;
  isBootstrapping: boolean;
  isPreparing?: boolean;
  isSaving: boolean;
  isSubmitting: boolean;
  isSubmitConfirmationOpen: boolean;
  onSubmitConfirmationClose: () => void;
  onSubmitConfirmed: () => void;
}) {
  if (isLoading) {
    return <GoalLoading label="در حال بارگذاری فرم نهایی..." />;
  }

  const canSubmit = isEvaluator && !hasExternalEvaluator;
  const submitted = form?.status === "SUBMITTED";
  const questions = form?.formSchema?.questions ?? [];

  if (hasExternalEvaluator) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <h2 className="font-bold text-text-primary">فرم نهایی ارزیاب خارجی</h2>
        {submitted ? (
          <p className="mt-2 text-sm text-success">فرم نهایی ارسال شده است.</p>
        ) : (
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            فرم نهایی توسط ارزیاب خارجی از طریق لینک دعوت تکمیل می‌شود. حساب‌های
            داخلی این فاز را نمایش نمی‌دهند.
          </p>
        )}
        {isCompanyAdmin ? (
          <div className="mt-4 flex justify-end">
            <Button
              type="button"
              onClick={onBootstrap}
              disabled={isBootstrapping || !!form}
              className="h-10 rounded-xl border border-primary/30 px-4 text-sm font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isBootstrapping ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {form ? "فرم نهایی آماده است" : "Bootstrap فرم نهایی"}
            </Button>
          </div>
        ) : null}
      </section>
    );
  }

  if (!canSubmit) {
    if (!form) {
      return (
        <section className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center">
          <h2 className="font-bold text-text-primary">فرم نهایی ارزیاب</h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            فرم نهایی توسط ارزیاب دربارهٔ شما تکمیل و ارسال می‌شود. اگر تحلیل
            هوش مصنوعی موفق باشد، نتیجه در کارتابل شما نمایش داده می‌شود.
          </p>
        </section>
      );
    }
    return (
      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div>
          <h2 className="font-bold text-text-primary">
            {form.formSchema?.title ?? "فرم نهایی"} (مشاهده)
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            {submitted
              ? "فرم توسط ارزیاب ارسال شده است."
              : "فرم در حال تکمیل توسط ارزیاب است."}
          </p>
        </div>
        {questions.length ? (
          <ol className="mt-4 space-y-3">
            {questions.map((question, index) => (
              <EvaluationQuestionView
                key={question.id ?? `${index}`}
                question={question}
                index={index}
                responses={responses}
                submitted
                onResponseChange={onResponseChange}
              />
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm text-text-secondary">
            محتوای فرم هنوز در دسترس نیست.
          </p>
        )}
      </section>
    );
  }

  if (submitted) {
    return (
      <section className="rounded-2xl border border-success/30 bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-text-primary">
              {form.formSchema?.title ?? "فرم نهایی"}
            </h2>
            <p className="mt-1 text-xs text-success">
              ارسال‌شده
              {form.submittedAt
                ? ` · ${formatApprovalDate(form.submittedAt)}`
                : ""}
            </p>
          </div>
          <span className="rounded-full bg-success/10 px-3 py-2 text-xs font-bold text-success">
            قفل‌شده پس از ارسال
          </span>
        </div>
        {questions.length ? (
          <ol className="mt-4 space-y-3">
            {questions.map((question, index) => (
              <EvaluationQuestionView
                key={question.id ?? `${index}`}
                question={question}
                index={index}
                responses={responses}
                submitted
                onResponseChange={onResponseChange}
              />
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm text-text-secondary">
            پاسخ‌های فرم نهایی در دسترس نیست.
          </p>
        )}
      </section>
    );
  }

  if (!form) {
    if (relationship === "TOP_DOWN" && isEvaluator) {
      return (
        <section className="rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/5 to-surface p-4 shadow-sm sm:p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-bold text-text-primary">
                تولید فرم نهایی هوشمند
              </h2>
              <p className="mt-1 text-xs leading-5 text-text-secondary">
                فرم نهایی TOP_DOWN را شما دربارهٔ ارزیابی‌شونده تکمیل می‌کنید؛
                دستیار بر اساس اهداف، خودارزیابی و گفتگوی دوره آن را می‌سازد.
              </p>
            </div>
          </div>
          <label className="mt-4 block text-xs font-semibold text-text-secondary">
            یادداشت اختیاری
            <Textarea
              value={prompt}
              maxLength={4000}
              onChange={(event) => onPromptChange(event.currentTarget.value)}
              className={textAreaClassName}
              placeholder="موضوعی که باید در فرم نهایی برجسته شود."
            />
          </label>
          <div className="mt-3 flex justify-end">
            <Button
              type="button"
              onClick={onGenerate}
              disabled={isGenerating}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              {isGenerating ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Sparkles className="size-4" aria-hidden="true" />
              )}
              تولید فرم نهایی
            </Button>
          </div>
        </section>
      );
    }

    if (relationship !== "TOP_DOWN" && isEvaluator && onPrepare) {
      return (
        <section className="rounded-2xl border border-border bg-surface p-6 text-center sm:p-8">
          <h2 className="font-bold text-text-primary">فرم ارزیابی نهایی</h2>
          <p className="mt-2 text-sm leading-6 text-text-secondary">
            همان قالبی که هنگام ایجاد دوره برای این روش ارزیابی انتخاب شده
            است. پس از آماده‌سازی، فرم را پر کنید و ارسال کنید؛ پاسخ‌ها برای
            تحلیل هوش مصنوعی می‌روند (بدون گفتگوی چت).
          </p>
          <Button
            type="button"
            onClick={onPrepare}
            disabled={isPreparing}
            className="mt-4 h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {isPreparing ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : null}
            {isPreparing ? "در حال آماده‌سازی..." : "بارگذاری فرم دوره"}
          </Button>
        </section>
      );
    }

    return (
      <section className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center">
        <h2 className="font-bold text-text-primary">
          فرم نهایی هنوز آماده نشده است
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          {relationship !== "TOP_DOWN"
            ? "فرم از قالب دوره بارگذاری می‌شود؛ ارزیاب می‌تواند آن را آماده کند."
            : "ادمین یا bootstrapکنندهٔ تخصیص باید فرم نهایی را از snapshot آماده کند."}
        </p>
        {isCompanyAdmin ? (
          <Button
            type="button"
            onClick={onBootstrap}
            disabled={isBootstrapping}
            className="mt-4 h-10 rounded-xl border border-primary/30 px-4 text-sm font-semibold text-primary disabled:opacity-50"
          >
            {isBootstrapping ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : null}
            Bootstrap فرم نهایی
          </Button>
        ) : null}
      </section>
    );
  }

  const missingRequired = questions.some((question) => {
    if (!question.required) return false;
    const value = responses[question.id ?? ""];
    if (question.questionType === "TEXT") return !String(value ?? "").trim();
    if (question.questionType === "MULTIPLE_CHOICE") {
      return !Array.isArray(value) || value.length === 0;
    }
    return value === null || value === undefined || value === "";
  });

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div>
        <h2 className="font-bold text-text-primary">
          {form.formSchema?.title ?? "فرم نهایی"}
        </h2>
        <p className="mt-1 text-xs text-text-secondary">
          {relationship !== "TOP_DOWN"
            ? "فرم ثابت دوره؛ پس از ارسال، تحلیل AI اجرا می‌شود."
            : "پاسخ‌ها فقط تا قبل از ارسال قابل ویرایش هستند."}
        </p>
      </div>
      {questions.length ? (
        <ol className="mt-4 space-y-3">
          {questions.map((question, index) => (
            <EvaluationQuestionView
              key={question.id ?? `${index}`}
              question={question}
              index={index}
              responses={responses}
              onResponseChange={onResponseChange}
            />
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-danger">فرم نهایی بدون سؤال است.</p>
      )}
      <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        {relationship === "TOP_DOWN" ? (
          <Button
            type="button"
            onClick={onSave}
            disabled={isSaving || isSubmitting}
            className="h-10 rounded-xl border border-border px-4 text-sm font-semibold text-text-primary disabled:opacity-50"
          >
            {isSaving ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : null}
            ذخیرهٔ پیش‌نویس
          </Button>
        ) : null}
        <Button
          type="button"
          onClick={onSubmit}
          disabled={
            isSubmitting ||
            isSaving ||
            missingRequired ||
            questions.length === 0
          }
          className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="size-4" aria-hidden="true" />
          )}
          ارسال فرم نهایی
        </Button>
      </div>
      {missingRequired ? (
        <p className="mt-3 text-xs text-danger" role="status">
          پاسخ تمام سؤال‌های الزامی برای ارسال لازم است.
        </p>
      ) : null}
      <Modal
        isOpen={isSubmitConfirmationOpen}
        title="تأیید ارسال فرم نهایی"
        description="پس از ارسال، فرم نهایی دیگر قابل ویرایش نیست."
        onClose={onSubmitConfirmationClose}
        closeDisabled={isSubmitting}
        footer={
          <>
            <Button
              type="button"
              onClick={onSubmitConfirmationClose}
              disabled={isSubmitting}
              className="h-10 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={onSubmitConfirmed}
              disabled={isSubmitting}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              تأیید و ارسال
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          ارسال فرم نهایی را تأیید می‌کنید؟ پاسخ‌ها قفل می‌شوند.
        </p>
      </Modal>
    </section>
  );
}

function GoalError({ message }: { message: string }) {
  return (
    <section
      className="mx-auto max-w-4xl rounded-xl border border-danger/30 bg-danger/5 p-5 text-sm leading-6 text-danger"
      dir="rtl"
      role="alert"
    >
      {message}
    </section>
  );
}

function GoalLoading({ label }: { label: string }) {
  return (
    <div
      className="mx-auto flex min-h-48 max-w-4xl items-center justify-center gap-2 rounded-2xl border border-border bg-surface p-8 text-sm text-text-secondary"
      dir="rtl"
      role="status"
    >
      <LoaderCircle
        className="size-5 animate-spin text-primary"
        aria-hidden="true"
      />
      {label}
    </div>
  );
}

function goalStatusLabel(status: EvaluationGoal["status"]) {
  if (status === "LOCKED") return "قفل‌شده";
  if (status === "PENDING_AGREEMENT") return "در انتظار توافق";
  return "پیش‌نویس";
}
