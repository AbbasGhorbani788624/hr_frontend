import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Circle,
  LoaderCircle,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { hasEmployeeProfile } from "../auth/authEmployee";
import { useAuth } from "../auth/auth-context";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Modal } from "../components/ui/Modal";
import { Select } from "../components/ui/Select";
import { Textarea } from "../components/ui/Textarea";
import {
  approveEvaluationGoals,
  bootstrapEvaluationFinalForm,
  prepareEvaluationFinalForm,
  generateEvaluationFinalForm,
  getEvaluationAnalysis,
  getEvaluationAssignment,
  getEvaluationFinalForm,
  getEvaluationGoalsAgreementStatus,
  getEvaluationResult,
  issueEvaluationExternalAccess,
  getEvaluationAssignmentAiConversation,
  listEvaluationGoals,
  patchEvaluationFinalFormResponses,
  publishEvaluationResult,
  replaceEvaluationGoals,
  runEvaluationAnalysis,
  revokeEvaluationExternalAccess,
  submitEvaluationFinalForm,
  submitEvaluationGoalsForAgreement,
  suggestEvaluationGoals,
  type EvaluationAnalysis,
  type EvaluationExternalAccessGrant,
  type EvaluationFinalForm,
  type EvaluationFormQuestion,
  type EvaluationAssignment,
  type EvaluationGoal,
  type EvaluationGoalInput,
  type EvaluationGoalRatingScale,
  type EvaluationGoalsAgreementStatus,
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
import { EvaluationAssignmentInitialAiSection } from "../evaluation/EvaluationAssignmentInitialAiSection";
import {
  isDuringPhaseAiChatOpen,
  isFinalPhaseAiChatOpen,
} from "../evaluation/evaluationAssignmentDuringPhase";
import { EvaluationAssignmentEndAiSection } from "../evaluation/EvaluationAssignmentEndAiSection";
import { EvaluationAssignmentSharedAiChat } from "../evaluation/EvaluationAssignmentSharedAiChat";
import { evaluationAiConversationKey } from "../evaluation/evaluationAiChatKeys";
import { EvaluationQuestionView } from "../components/evaluation/EvaluationSelfAssessmentQuestions";

type GoalDraft = EvaluationGoalInput & {
  clientKey: string;
};

const fieldClassName =
  "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const textAreaClassName =
  "mt-1 min-h-24 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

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

function toGoalDraft(goal: EvaluationGoal): GoalDraft {
  return {
    id: goal.id,
    clientKey: goal.id,
    title: goal.title,
    successCriteria: goal.successCriteria,
    ratingScale: goal.ratingScale,
  };
}

function newGoal(): GoalDraft {
  return {
    clientKey: newGoalKey(),
    title: "",
    successCriteria: "",
    ratingScale: {
      levels: defaultRatingScale.levels.map((level) => ({ ...level })),
    },
  };
}

function toGoalInputs(goals: GoalDraft[]): EvaluationGoalInput[] {
  return goals.map((draft) => ({
    ...(draft.id ? { id: draft.id } : {}),
    title: draft.title.trim(),
    successCriteria: draft.successCriteria.trim(),
    ratingScale: {
      levels: draft.ratingScale.levels.map((level) => ({
        ...level,
        label: level.label.trim(),
        description: level.description.trim(),
      })),
    },
  }));
}

function validateGoalInputs(goals: EvaluationGoalInput[]) {
  if (goals.length === 0) {
    return "حداقل یک هدف لازم است.";
  }
  if (goals.length > 12) {
    return "حداکثر ۱۲ هدف می‌توان ثبت کرد.";
  }

  for (const [index, goal] of goals.entries()) {
    if (!goal.title || !goal.successCriteria) {
      return `عنوان و معیار موفقیت هدف ${toFarsiNumber(String(index + 1))} الزامی است.`;
    }
    const levels = goal.ratingScale.levels;
    if (
      levels.length !== 5 ||
      levels.some(
        (level) =>
          !Number.isInteger(level.score) ||
          level.score < 1 ||
          level.score > 5 ||
          !level.label ||
          !level.description,
      ) ||
      new Set(levels.map((level) => level.score)).size !== 5
    ) {
      return `مقیاس هدف ${toFarsiNumber(String(index + 1))} باید پنج سطح کامل و یکتا داشته باشد.`;
    }
  }
  return null;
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
  const companyId = user?.employee?.companyId ?? "";
  const employeeId = user?.employee?.id ?? "";
  const queryClient = useQueryClient();
  const [userPrompt, setUserPrompt] = useState("");
  const [goalCount, setGoalCount] = useState(4);
  const [goalsAreDirty, setGoalsAreDirty] = useState(false);
  const [finalPrompt, setFinalPrompt] = useState("");
  const [finalResponses, setFinalResponses] = useState<Record<string, unknown>>(
    {},
  );
  const [isFinalSubmitConfirmationOpen, setIsFinalSubmitConfirmationOpen] =
    useState(false);
  const [isPublishConfirmationOpen, setIsPublishConfirmationOpen] =
    useState(false);
  const [externalLinkResult, setExternalLinkResult] =
    useState<EvaluationExternalAccessGrant | null>(null);
  const [isSuggestConfirmationOpen, setIsSuggestConfirmationOpen] =
    useState(false);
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
  const analysisKey = [
    "evaluation",
    companyId,
    "assignments",
    assignmentId,
    "analysis",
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
  const analysisQuery = useQuery({
    queryKey: analysisKey,
    enabled:
      Boolean(assignmentQuery.data) &&
      (hasAnyRole(["COMPANY_ADMIN"]) ||
        assignmentQuery.data?.evaluatorEmployeeId === employeeId),
    queryFn: () => getEvaluationAnalysis(companyId, assignmentId),
  });
  const resultQuery = useQuery({
    queryKey: resultKey,
    enabled:
      Boolean(assignmentQuery.data) &&
      (hasAnyRole(["COMPANY_ADMIN"]) ||
        assignmentQuery.data?.evaluatorEmployeeId === employeeId ||
        assignmentQuery.data?.evaluateeEmployeeId === employeeId),
    queryFn: () => getEvaluationResult(companyId, assignmentId),
  });

  const suggestMutation = useMutation({
    mutationFn: () =>
      suggestEvaluationGoals(companyId, assignmentId, {
        userPrompt: userPrompt.trim() || undefined,
        goalCount,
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
                evaluatorGoalsApprovedAt: null,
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
        `${toFarsiNumber(String(result.goals.length))} هدف پیشنهاد شد؛ می‌توانید آن‌ها را ویرایش و سپس برای توافق ارسال کنید.`,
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

  const approveMutation = useMutation({
    mutationFn: () => approveEvaluationGoals(companyId, assignmentId),
    onSuccess: async (status) => {
      queryClient.setQueryData<EvaluationGoalsAgreementStatus>(
        agreementKey,
        status,
      );
      toast.success(
        status.locked
          ? "توافق دوطرفه انجام شد و اهداف قفل شدند."
          : "تأیید شما ثبت شد؛ منتظر تأیید طرف مقابل بمانید.",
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
      await queryClient.invalidateQueries({ queryKey: assignmentKey });
      const relationship = assignmentQuery.data?.relationship;
      if (relationship && relationship !== "TOP_DOWN") {
        try {
          await runEvaluationAnalysis(companyId, assignmentId, false);
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: analysisKey }),
            queryClient.invalidateQueries({ queryKey: resultKey }),
          ]);
          toast.success("فرم ارسال شد و تحلیل هوش مصنوعی اجرا شد.");
        } catch (error) {
          toast.error(
            getApiErrorMessage(
              error,
              "فرم ارسال شد اما اجرای تحلیل ناموفق بود؛ از بخش تحلیل دوباره تلاش کنید.",
            ),
          );
        }
      } else {
        toast.success("فرم نهایی ارسال شد.");
      }
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "ارسال فرم نهایی انجام نشد.")),
  });

  const runAnalysisMutation = useMutation({
    mutationFn: (forceRetry: boolean) =>
      runEvaluationAnalysis(companyId, assignmentId, forceRetry),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: analysisKey }),
        queryClient.invalidateQueries({ queryKey: resultKey }),
      ]);
      toast.success("تحلیل ارزیابی اجرا شد.");
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "اجرای تحلیل ارزیابی انجام نشد.")),
  });

  const publishResultMutation = useMutation({
    mutationFn: () => publishEvaluationResult(companyId, assignmentId),
    onSuccess: async (result) => {
      queryClient.setQueryData<EvaluationResult>(resultKey, result);
      setIsPublishConfirmationOpen(false);
      await queryClient.invalidateQueries({ queryKey: resultKey });
      toast.success("نتیجه ارزیابی منتشر شد.");
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "انتشار نتیجه ارزیابی انجام نشد.")),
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
    const useTopDownEndChat =
      assignment.relationship === "TOP_DOWN" &&
      Boolean(assignment.evaluatorEmployeeId);
    const initialPhaseArchive =
      isInitialPhaseReadOnlyArchive(assignment) ||
      assignment.status === "CLOSED";
    const urlTab = parseAssignmentWorkspaceTab(searchParams.get("tab"));
    const workspaceTab: AssignmentWorkspaceTab = initialPhaseArchive
      ? "INITIAL"
      : (urlTab ?? defaultTabForPhase(assignment.currentPhase));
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

  if (!hasEmployeeProfile(user)) {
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
          فضای اهداف و توافق فقط برای ارزیاب یا ارزیابی‌شوندهٔ همان تخصیص در
          دسترس است.
        </p>
      </main>
    );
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
  const agreement = agreementQuery.data;
  const initialPhaseEditable = isInitialPhaseEditable(assignment);
  const isAssignmentClosed = assignment.status === "CLOSED";
  const initialPhaseArchive =
    isInitialPhaseReadOnlyArchive(assignment) || isAssignmentClosed;
  const isInitialActive = initialPhaseEditable;
  const hasInternalEvaluator = Boolean(assignment.evaluatorEmployeeId);
  const useTopDownEndChat =
    assignment.relationship === "TOP_DOWN" && hasInternalEvaluator;
  const isLocked = (agreement?.goalCounts.LOCKED ?? 0) > 0;
  const goalsAgreedForAiHub = arePerformanceGoalsAgreed(agreement);
  const isPending =
    Boolean(agreement?.goalsSubmittedForAgreementAt) ||
    (agreement?.goalCounts.PENDING_AGREEMENT ?? 0) > 0;
  const hasDraftGoals = goals.some((goal) => goal.status === "DRAFT");
  const canEditGoals =
    isEvaluator &&
    hasInternalEvaluator &&
    isInitialActive &&
    hasDraftGoals &&
    !isPending &&
    !isLocked;
  const canSuggest =
    isEvaluator &&
    hasInternalEvaluator &&
    assignment.relationship !== "EXTERNAL_CUSTOMER" &&
    Boolean(agreement) &&
    isInitialActive &&
    !isPending &&
    !isLocked;
  const ownApprovalAt = isEvaluatee
    ? agreement?.evaluateeGoalsApprovedAt
    : isEvaluator
      ? agreement?.evaluatorGoalsApprovedAt
      : null;
  const canApprove =
    (isEvaluatee || isEvaluator) &&
    isPending &&
    !isLocked &&
    !ownApprovalAt &&
    initialPhaseEditable;
  const isGoalsLoading = goalsQuery.isLoading || agreementQuery.isLoading;
  const isWorkspaceBusy =
    sendGoalsForAgreementMutation.isPending ||
    suggestMutation.isPending ||
    approveMutation.isPending;
  const stage = isLocked ? "locked" : isPending ? "pending" : "draft";
  const goalsVersion = goals
    .map((goal) => `${goal.id}:${goal.updatedAt}:${goal.status}`)
    .join("|");

  const urlTab = parseAssignmentWorkspaceTab(searchParams.get("tab"));
  const workspaceTab: AssignmentWorkspaceTab = initialPhaseArchive
    ? "INITIAL"
    : (urlTab ?? defaultTabForPhase(assignment.currentPhase));

  const setWorkspaceTab = (tab: AssignmentWorkspaceTab) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", tab);
    setSearchParams(next, { replace: true });
  };

  const isCompanyAdmin = hasAnyRole(["COMPANY_ADMIN"]);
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
                    پیشنهاد اهداف با هوش مصنوعی
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-text-secondary">
                    پیشنهادها بر اساس زمینهٔ سازمانی ثبت‌شده برای تخصیص تولید
                    می‌شوند؛ ارزیاب می‌تواند آن‌ها را بازبینی و ویرایش کند.
                  </p>
                </div>
              </div>
              <label className="mt-4 block text-xs font-semibold text-text-secondary">
                راهنمای اختیاری برای AI
                <Textarea
                  value={userPrompt}
                  maxLength={4000}
                  onChange={(event) => setUserPrompt(event.currentTarget.value)}
                  className={textAreaClassName}
                  placeholder="زمینه یا اولویت خاصی را برای پیشنهاد هدف‌ها بنویسید."
                />
              </label>
              <div className="mt-3 flex flex-wrap items-end gap-3">
                <label className="w-40 text-xs font-semibold text-text-secondary">
                  تعداد هدف پیشنهادی
                  <Select
                    value={goalCount}
                    onChange={(event) =>
                      setGoalCount(Number(event.currentTarget.value))
                    }
                    className={fieldClassName}
                  >
                    {[2, 3, 4, 5, 6].map((count) => (
                      <option key={count} value={count}>
                        {toFarsiNumber(String(count))}
                      </option>
                    ))}
                  </Select>
                </label>
                <Button
                  type="button"
                  onClick={() => {
                    if (goals.length > 0 || goalsAreDirty) {
                      setIsSuggestConfirmationOpen(true);
                    } else {
                      suggestMutation.mutate();
                    }
                  }}
                  disabled={isWorkspaceBusy}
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

          {isPending && agreement ? (
            <AgreementStatusPanel status={agreement} />
          ) : null}

          {canEditGoals ? (
            <GoalDraftEditor
              key={goalsVersion}
              goals={goals}
              isBusy={isWorkspaceBusy}
              onDirtyChange={setGoalsAreDirty}
              onSendForAgreement={(drafts) =>
                sendGoalsForAgreementMutation.mutate(drafts)
              }
              isSendingForAgreement={sendGoalsForAgreementMutation.isPending}
            />
          ) : goals.length > 0 ? (
            <GoalReadonlyList
              goals={goals}
              title={
                isLocked
                  ? "اهداف توافق‌شده و قفل‌شده"
                  : isPending
                    ? "اهداف در انتظار توافق"
                    : "اهداف تخصیص"
              }
            />
          ) : !canSuggest ? (
            <section className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
              <h2 className="font-bold text-text-primary">
                هنوز هدفی برای این تخصیص ثبت نشده است
              </h2>
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                {isInitialActive
                  ? "پیشنهاد و ویرایش اهداف در دسترس ارزیاب داخلی این تخصیص است."
                  : "جریان هدف‌گذاری فقط در فاز اولیهٔ فعال انجام می‌شود."}
              </p>
            </section>
          ) : null}

          {canApprove ? (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary-light/10 p-4">
              <div>
                <h2 className="font-bold text-text-primary">تأیید اهداف</h2>
                <p className="mt-1 text-xs leading-5 text-text-secondary">
                  با تأیید هر دو طرف، همهٔ اهداف قفل می‌شوند.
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
                تأیید
              </Button>
            </section>
          ) : null}

          {ownApprovalAt && !initialPhaseArchive ? (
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
        <p className="text-sm font-semibold text-primary">ارزیابی</p>
        <h1 className="mt-1 text-xl font-bold text-text-primary">
          فضای کار تخصیص
        </h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          {assignment.cycle?.name ?? "دورهٔ ارزیابی"} ·{" "}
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
        {workspaceTab === "INITIAL" && !initialPhaseArchive ? (
          <AgreementStepper stage={stage} />
        ) : null}
      </header>
      <EvaluationAssignmentRoleBanner
        isEvaluator={isEvaluator}
        isEvaluatee={isEvaluatee}
        isCompanyAdmin={isCompanyAdmin}
        evaluateeName={evaluateeDisplayName}
        evaluatorName={evaluatorDisplayName}
      />
      {isAssignmentClosed || !initialPhaseArchive ? (
        <EvaluationAssignmentStatusBanner assignment={assignment} />
      ) : null}
      {!initialPhaseArchive ? (
        <EvaluationAssignmentPhaseTabs
          active={workspaceTab}
          currentPhase={assignment.currentPhase}
          onSelect={setWorkspaceTab}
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
                پس از بسته‌شدن، ثبت اهداف یا اقدام جدید در این تخصیص ممکن نیست.
              </p>
            </section>
          ) : initialPhaseArchive ? (
            <section
              className="rounded-2xl border border-danger/25 bg-danger/5 p-4 text-sm leading-6 text-text-primary"
              role="status"
            >
              <p className="font-semibold text-danger">
                مهلت مرحله آغاز دوره به پایان رسیده است.
              </p>
              <p className="mt-2 text-text-secondary">
                فقط مشاهدهٔ سوابق اهداف و وضعیت توافق ممکن است؛ خودارزیابی،
                گفت‌وگو با دستیار و تغییر اطلاعات در این مرحله غیرفعال است.
                در صورت تکمیل‌نشدن توافق اهداف، سیستم این ارزیابی را به‌صورت
                خودکار می‌بندد.
              </p>
            </section>
          ) : null}
          {assignment.relationship === "EXTERNAL_CUSTOMER" && !initialPhaseArchive ? (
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

          {!isEvaluator && !isEvaluatee ? (
            <GoalError message="شما ارزیاب یا ارزیابی‌شوندهٔ این تخصیص نیستید." />
          ) : null}

          {!isAssignmentClosed ? goalsWorkspace : null}

          {!initialPhaseArchive ? (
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
            />
          ) : null}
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
                  posterRole={isEvaluator ? "EVALUATOR" : null}
                  posterName={isEvaluator ? evaluatorDisplayName : null}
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
              {useTopDownEndChat ? (
                <TopDownEvaluationResultSection
                  isEvaluatee={isEvaluatee}
                  isEvaluator={isEvaluator}
                  formSubmitted={finalFormQuery.data?.status === "SUBMITTED"}
                  result={resultQuery.data}
                  resultLoading={resultQuery.isLoading}
                />
              ) : (
                <AnalysisResultSection
                  canAnalyze={isEvaluator}
                  isEvaluatee={isEvaluatee}
                  analysis={analysisQuery.data}
                  analysisLoading={analysisQuery.isLoading}
                  analysisError={analysisQuery.error}
                  result={resultQuery.data}
                  resultLoading={resultQuery.isLoading}
                  resultError={resultQuery.error}
                  onRun={() => runAnalysisMutation.mutate(false)}
                  onRetry={(forceRetry) =>
                    runAnalysisMutation.mutate(forceRetry)
                  }
                  isRunning={runAnalysisMutation.isPending}
                  onPublish={() => setIsPublishConfirmationOpen(true)}
                  isPublishing={publishResultMutation.isPending}
                  isPublishConfirmationOpen={isPublishConfirmationOpen}
                  onPublishConfirmationClose={() =>
                    setIsPublishConfirmationOpen(false)
                  }
                  onPublishConfirmed={() => publishResultMutation.mutate()}
                />
              )}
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
              disabled={suggestMutation.isPending}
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

function GoalDraftEditor({
  goals,
  isBusy,
  onDirtyChange,
  onSendForAgreement,
  isSendingForAgreement,
}: {
  goals: EvaluationGoal[];
  isBusy: boolean;
  onDirtyChange: (dirty: boolean) => void;
  onSendForAgreement: (goals: EvaluationGoalInput[]) => void;
  isSendingForAgreement: boolean;
}) {
  const [drafts, setDrafts] = useState<GoalDraft[]>(() =>
    goals.map(toGoalDraft),
  );
  const inputs = useMemo(() => toGoalInputs(drafts), [drafts]);
  const validationMessage = useMemo(() => validateGoalInputs(inputs), [inputs]);
  const changeDrafts = (update: (current: GoalDraft[]) => GoalDraft[]) => {
    setDrafts(update);
    onDirtyChange(true);
  };

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-text-primary">
            بازبینی و ویرایش اهداف
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            عنوان، معیار موفقیت و برچسب/توضیح هر سطح مقیاس را می‌توانید
            ویرایش کنید.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            if (drafts.length >= 12) {
              toast.error("حداکثر ۱۲ هدف قابل ثبت است.");
              return;
            }
            changeDrafts((current) => [...current, newGoal()]);
          }}
          disabled={drafts.length >= 12 || isBusy}
          className="h-9 rounded-lg border border-border px-3 text-xs font-semibold text-text-primary disabled:opacity-40"
        >
          <Plus className="size-4" aria-hidden="true" />
          افزودن هدف
        </Button>
      </div>

      {drafts.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm text-text-secondary">
          حداقل یک هدف به فهرست اضافه کنید.
        </p>
      ) : (
        <ol className="mt-4 space-y-4">
          {drafts.map((goal, index) => (
            <li
              key={goal.clientKey}
              className="rounded-xl border border-border p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-bold text-text-primary">
                  هدف {toFarsiNumber(String(index + 1))}
                </h3>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    aria-label="انتقال هدف به بالا"
                    disabled={index === 0 || isBusy}
                    onClick={() =>
                      changeDrafts((current) => moveGoal(current, index, -1))
                    }
                    className="size-8 rounded-lg border border-border text-text-secondary disabled:opacity-40"
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    aria-label="انتقال هدف به پایین"
                    disabled={index === drafts.length - 1 || isBusy}
                    onClick={() =>
                      changeDrafts((current) => moveGoal(current, index, 1))
                    }
                    className="size-8 rounded-lg border border-border text-text-secondary disabled:opacity-40"
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    aria-label="حذف هدف"
                    disabled={isBusy}
                    onClick={() =>
                      changeDrafts((current) =>
                        current.filter(
                          (item) => item.clientKey !== goal.clientKey,
                        ),
                      )
                    }
                    className="size-8 rounded-lg border border-danger/30 text-danger hover:bg-danger/5 disabled:opacity-40"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
              <label className="mt-3 block text-xs font-semibold text-text-secondary">
                عنوان هدف
                <Input
                  value={goal.title}
                  maxLength={300}
                  disabled={isBusy}
                  onChange={(event) => {
                    const title = event.currentTarget.value;
                    changeDrafts((current) =>
                      updateGoal(current, goal.clientKey, (item) => ({
                        ...item,
                        title,
                      })),
                    );
                  }}
                  className={fieldClassName}
                />
              </label>
              <label className="mt-3 block text-xs font-semibold text-text-secondary">
                معیار موفقیت
                <Textarea
                  value={goal.successCriteria}
                  maxLength={5000}
                  disabled={isBusy}
                  onChange={(event) => {
                    const successCriteria = event.currentTarget.value;
                    changeDrafts((current) =>
                      updateGoal(current, goal.clientKey, (item) => ({
                        ...item,
                        successCriteria,
                      })),
                    );
                  }}
                  className={textAreaClassName}
                />
              </label>
              <fieldset className="mt-4 rounded-xl bg-background p-3">
                <legend className="px-1 text-xs font-semibold text-text-secondary">
                  مقیاس پنج‌سطحی
                </legend>
                <div className="space-y-2">
                  {goal.ratingScale.levels.map((level) => (
                    <div
                      key={level.score}
                      className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center"
                    >
                      <span className="shrink-0 text-sm font-bold text-primary whitespace-nowrap">
                        سطح {toFarsiNumber(String(level.score))}
                      </span>
                      <Input
                        value={level.label}
                        maxLength={120}
                        disabled={isBusy}
                        aria-label={`برچسب سطح ${level.score}`}
                        onChange={(event) => {
                          const label = event.currentTarget.value;
                          changeDrafts((current) =>
                            updateGoal(current, goal.clientKey, (item) => ({
                              ...item,
                              ratingScale: {
                                ...item.ratingScale,
                                levels: item.ratingScale.levels.map((row) =>
                                  row.score === level.score
                                    ? { ...row, label }
                                    : row,
                                ),
                              },
                            })),
                          );
                        }}
                        className={`${fieldClassName} sm:max-w-[11rem]`}
                      />
                      <Input
                        value={level.description}
                        maxLength={2000}
                        disabled={isBusy}
                        aria-label={`توضیح سطح ${level.score}`}
                        onChange={(event) => {
                          const description = event.currentTarget.value;
                          changeDrafts((current) =>
                            updateGoal(current, goal.clientKey, (item) => ({
                              ...item,
                              ratingScale: {
                                ...item.ratingScale,
                                levels: item.ratingScale.levels.map((row) =>
                                  row.score === level.score
                                    ? { ...row, description }
                                    : row,
                                ),
                              },
                            })),
                          );
                        }}
                        className={`${fieldClassName} min-w-0 flex-1`}
                      />
                    </div>
                  ))}
                </div>
              </fieldset>
            </li>
          ))}
        </ol>
      )}

      {validationMessage ? (
        <p className="mt-4 text-xs leading-5 text-danger" role="status">
          {validationMessage}
        </p>
      ) : null}
      <div className="mt-5 flex justify-end border-t border-border pt-4">
        <Button
          type="button"
          onClick={() => onSendForAgreement(inputs)}
          disabled={
            isBusy || isSendingForAgreement || Boolean(validationMessage)
          }
          className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSendingForAgreement ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="size-4" aria-hidden="true" />
          )}
          {isSendingForAgreement ? "در حال ارسال..." : "ارسال برای توافق"}
        </Button>
      </div>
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
      label: "ارزیابی‌شونده",
      value: status.evaluateeGoalsApprovedAt,
    },
    {
      label: "ارزیاب",
      value: status.evaluatorGoalsApprovedAt,
    },
  ];
  return (
    <section className="rounded-2xl border border-primary/20 bg-primary-light/10 p-4">
      <h2 className="font-bold text-text-primary">وضعیت توافق اهداف</h2>
      <p className="mt-1 text-xs text-text-secondary">
        ارسال برای توافق:{" "}
        {formatApprovalDate(status.goalsSubmittedForAgreementAt) ?? "—"}
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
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
    { id: "pending", label: "منتظر طرف مقابل" },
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

function TopDownEvaluationResultSection({
  isEvaluatee,
  isEvaluator,
  formSubmitted,
  result,
  resultLoading,
}: {
  isEvaluatee: boolean;
  isEvaluator: boolean;
  formSubmitted: boolean;
  result: EvaluationResult | null | undefined;
  resultLoading: boolean;
}) {
  const visiblePublished =
    result?.status === "PUBLISHED" ? result.publishedSnapshot : null;

  if (isEvaluator && !formSubmitted && !visiblePublished) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <h2 className="font-bold text-text-primary">نتیجه برای ارزیابی‌شونده</h2>
        <p className="mt-2 text-xs leading-6 text-text-secondary">
          پس از تکمیل و ارسال فرم در گفتگو، تحلیل هوش مصنوعی در همان نخ نمایش
          داده می‌شود و همان محتوا به‌صورت خودکار در کارتابل ارزیابی‌شونده
          منتشر می‌شود؛ نیازی به «اجرای تحلیل» یا «انتشار نتیجه» جداگانه نیست.
        </p>
      </section>
    );
  }

  if (isEvaluatee && !visiblePublished) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <h2 className="font-bold text-text-primary">نتیجهٔ ارزیابی من</h2>
        {resultLoading ? (
          <p className="mt-4 text-sm text-text-secondary" role="status">
            در حال دریافت نتیجه...
          </p>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-border p-6 text-center">
            <p className="text-sm font-semibold text-text-primary">
              {formSubmitted
                ? "تحلیل نهایی در حال آماده‌سازی است"
                : "نتیجه هنوز آماده نشده است"}
            </p>
            <p className="mt-2 text-xs leading-5 text-text-secondary">
              پس از ارسال فرم توسط ارزیاب، نتیجهٔ رسمی اینجا نمایش داده می‌شود.
            </p>
          </div>
        )}
      </section>
    );
  }

  if (!visiblePublished) {
    if (resultLoading) {
      return (
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <GoalLoading label="در حال آماده‌سازی تحلیل نهایی..." />
        </section>
      );
    }
    return null;
  }

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-text-primary">
          {isEvaluatee ? "نتیجهٔ ارزیابی من" : "نتیجه منتشرشده برای ارزیابی‌شونده"}
        </h2>
        <span className="inline-flex h-9 items-center rounded-lg bg-success/10 px-3 text-xs font-bold text-success">
          منتشرشده
        </span>
      </div>
      {isEvaluator ? (
        <p className="mt-2 text-xs leading-6 text-text-secondary">
          همان تحلیلی که پس از ارسال فرم در گفتگو دیدید، برای ارزیابی‌شونده در
          کارتابلش نمایش داده می‌شود.
        </p>
      ) : null}
      <PublishedEvaluationResult snapshot={visiblePublished} />
    </section>
  );
}

function AnalysisResultSection({
  canAnalyze,
  isEvaluatee,
  analysis,
  analysisLoading,
  analysisError,
  result,
  resultLoading,
  resultError,
  onRun,
  onRetry,
  isRunning,
  onPublish,
  isPublishing,
  isPublishConfirmationOpen,
  onPublishConfirmationClose,
  onPublishConfirmed,
}: {
  canAnalyze: boolean;
  isEvaluatee: boolean;
  analysis: EvaluationAnalysis | undefined;
  analysisLoading: boolean;
  analysisError: unknown;
  result: EvaluationResult | null | undefined;
  resultLoading: boolean;
  resultError: unknown;
  onRun: () => void;
  onRetry: (forceRetry: boolean) => void;
  isRunning: boolean;
  onPublish: () => void;
  isPublishing: boolean;
  isPublishConfirmationOpen: boolean;
  onPublishConfirmationClose: () => void;
  onPublishConfirmed: () => void;
}) {
  const agentLabels: Record<
    | "FAIRNESS_REVIEW"
    | "COMPLETENESS_REVIEW"
    | "REALISM_REVIEW"
    | "SYNTHESIS_REPORT",
    string
  > = {
    FAIRNESS_REVIEW: "عدالت‌محوری",
    COMPLETENESS_REVIEW: "کامل‌بودن",
    REALISM_REVIEW: "واقع‌گرایی",
    SYNTHESIS_REPORT: "جمع‌بندی",
  };
  const synthesisReport =
    result?.draftSnapshot?.synthesis?.report ??
    analysis?.reports.find((report) => report.agentKind === "SYNTHESIS_REPORT")
      ?.report;
  const publishedSnapshot = result?.publishedSnapshot;
  const visiblePublished =
    result?.status === "PUBLISHED" ? publishedSnapshot : null;

  if (isEvaluatee && !canAnalyze) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <h2 className="font-bold text-text-primary">نتیجهٔ ارزیابی من</h2>
        {resultLoading ? (
          <p className="mt-4 text-sm text-text-secondary" role="status">
            در حال دریافت نتیجه...
          </p>
        ) : visiblePublished ? (
          <PublishedEvaluationResult snapshot={visiblePublished} />
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-border p-6 text-center">
            <p className="text-sm font-semibold text-text-primary">
              نتیجهٔ ارزیابی هنوز منتشر نشده است
            </p>
            <p className="mt-2 text-xs leading-5 text-text-secondary">
              تا زمان انتشار رسمی توسط ادمین یا ارزیاب مجاز، محتوای نتیجه نمایش
              داده نمی‌شود.
            </p>
          </div>
        )}
        {resultError ? (
          <p className="mt-3 text-xs text-text-secondary">
            دسترسی به نتیجه بر اساس نقش شما در تخصیص و سیاست انتشار نتیجه تنظیم
            می‌شود.
          </p>
        ) : null}
      </section>
    );
  }

  if (!canAnalyze) return null;

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-bold text-text-primary">
            تحلیل و نتیجهٔ ارزیابی
          </h2>
         
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={onRun}
            disabled={isRunning}
            className="h-9 rounded-lg border border-primary/30 px-3 text-xs font-semibold text-primary disabled:opacity-50"
          >
            {isRunning ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Sparkles className="size-4" aria-hidden="true" />
            )}
            اجرای تحلیل
          </Button>
          {result?.status !== "PUBLISHED" ? (
            <Button
              type="button"
              onClick={onPublish}
              disabled={isPublishing || !synthesisReport}
              className="h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              انتشار نتیجه
            </Button>
          ) : (
            <span className="inline-flex h-9 items-center rounded-lg bg-success/10 px-3 text-xs font-bold text-success">
              منتشرشده
            </span>
          )}
        </div>
      </div>

      {analysisLoading ? (
        <GoalLoading label="در حال بارگذاری وضعیت agentها..." />
      ) : analysisError ? (
        <GoalError
          message={getApiErrorMessage(
            analysisError,
            "دریافت وضعیت تحلیل انجام نشد.",
          )}
        />
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(
            [
              "FAIRNESS_REVIEW",
              "COMPLETENESS_REVIEW",
              "REALISM_REVIEW",
              "SYNTHESIS_REPORT",
            ] as const
          ).map((kind) => {
            const status = analysis?.agents[kind];
            const report = analysis?.reports.find(
              (item) => item.agentKind === kind,
            );
            return (
              <article
                key={kind}
                className="rounded-xl border border-border p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-text-primary">
                    {agentLabels[kind]}
                  </h3>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      status?.status === "COMPLETED"
                        ? "bg-success/10 text-success"
                        : status?.status === "FAILED"
                          ? "bg-danger/10 text-danger"
                          : status?.status === "RUNNING"
                            ? "bg-primary/10 text-primary"
                            : "bg-background text-text-secondary"
                    }`}
                  >
                    {status?.status === "COMPLETED"
                      ? "پایان دوره"
                      : status?.status === "FAILED"
                        ? "ناموفق"
                        : status?.status === "RUNNING"
                          ? "در حال اجرا"
                          : "هنوز اجرا نشده"}
                  </span>
                </div>
                {status?.error ? (
                  <p className="mt-2 text-xs leading-5 text-danger">
                    {status.error}
                  </p>
                ) : null}
                {report?.report.summary ? (
                  <p className="mt-3 text-xs leading-6 text-text-secondary">
                    {report.report.summary}
                  </p>
                ) : kind === "SYNTHESIS_REPORT" &&
                  synthesisReport?.executiveSummary ? (
                  <p className="mt-3 text-xs leading-6 text-text-secondary">
                    {synthesisReport.executiveSummary}
                  </p>
                ) : null}
                {status?.status === "FAILED" ? (
                  <Button
                    type="button"
                    onClick={() => onRetry(true)}
                    disabled={isRunning}
                    className="mt-3 h-8 rounded-lg border border-danger/30 px-3 text-xs font-semibold text-danger disabled:opacity-50"
                  >
                    retry
                  </Button>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      {synthesisReport ? (
        <div className="mt-4 rounded-xl border border-primary/20 bg-primary-light/10 p-4">
          <h3 className="font-bold text-text-primary">پیش‌نمایش جمع‌بندی</h3>
          {synthesisReport.title ? (
            <p className="mt-2 text-sm font-semibold text-primary">
              {synthesisReport.title}
            </p>
          ) : null}
          {synthesisReport.executiveSummary ? (
            <p className="mt-2 text-sm leading-7 text-text-secondary">
              {synthesisReport.executiveSummary}
            </p>
          ) : null}
        </div>
      ) : null}

      {visiblePublished ? (
        <div className="mt-4">
          <PublishedEvaluationResult snapshot={visiblePublished} />
        </div>
      ) : null}

      <Modal
        isOpen={isPublishConfirmationOpen}
        title="انتشار نتیجه ارزیابی"
        description="پس از انتشار، ارزیابی‌شونده می‌تواند محتوای گزارش منتشرشده را مشاهده کند."
        onClose={onPublishConfirmationClose}
        closeDisabled={isPublishing}
        footer={
          <>
            <Button
              type="button"
              onClick={onPublishConfirmationClose}
              disabled={isPublishing}
              className="h-10 rounded-xl border border-border px-4 text-sm text-text-secondary"
            >
              انصراف
            </Button>
            <Button
              type="button"
              onClick={onPublishConfirmed}
              disabled={isPublishing}
              className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              تأیید و انتشار
            </Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-text-secondary">
          آیا گزارش جمع‌بندی آمادهٔ انتشار است؟
        </p>
      </Modal>
    </section>
  );
}

function PublishedEvaluationResult({
  snapshot,
}: {
  snapshot: NonNullable<EvaluationResult["publishedSnapshot"]>;
}) {
  return (
    <div className="mt-4 space-y-4">
      <header>
        <h3 className="text-base font-bold text-text-primary">
          {snapshot.title || "نتیجه ارزیابی دوره"}
        </h3>
        {snapshot.executiveSummary ? (
          <p className="mt-2 text-sm leading-7 text-text-secondary">
            {snapshot.executiveSummary}
          </p>
        ) : null}
      </header>
      {snapshot.strengths.length ? (
        <div className="rounded-xl border border-success/20 bg-success/5 p-4">
          <h4 className="text-sm font-bold text-success">نقاط قوت</h4>
          <ul className="mt-2 list-disc space-y-1 pr-5 text-sm leading-6 text-text-secondary">
            {snapshot.strengths.map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {snapshot.developmentAreas.length ? (
        <div className="rounded-xl border border-warning/20 bg-warning/5 p-4">
          <h4 className="text-sm font-bold text-warning">زمینه‌های توسعه</h4>
          <ul className="mt-2 list-disc space-y-1 pr-5 text-sm leading-6 text-text-secondary">
            {snapshot.developmentAreas.map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {snapshot.goalAlignmentNarrative ? (
        <div className="rounded-xl border border-border p-4">
          <h4 className="text-sm font-bold text-text-primary">
            هم‌راستایی با اهداف
          </h4>
          <p className="mt-2 text-sm leading-7 text-text-secondary">
            {snapshot.goalAlignmentNarrative}
          </p>
        </div>
      ) : null}
      {snapshot.overallNarrative ? (
        <div className="rounded-xl border border-border p-4">
          <h4 className="text-sm font-bold text-text-primary">جمع‌بندی</h4>
          <p className="mt-2 text-sm leading-7 text-text-secondary">
            {snapshot.overallNarrative}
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
}: {
  companyId: string;
  assignmentId: string;
  closesAt: string | null;
  duringPhaseOpen: boolean;
  canPostAi: boolean;
  posterRole: "EVALUATEE" | "EVALUATOR" | null;
  posterName: string | null;
  composerDisabledReason?: string;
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
            ارزیاب و ارزیابی‌شونده در یک نخ مشترک با دستیار گفتگو می‌کنند و
            پیام‌های یکدیگر و پاسخ هوش مصنوعی را می‌بینند.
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
            فرم نهایی توسط ارزیاب دربارهٔ شما تکمیل و ارسال می‌شود. پس از
            انتشار نتیجه، خلاصه در همین تب و در کارتابل شما نمایش داده می‌شود.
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

function updateGoal(
  goals: GoalDraft[],
  clientKey: string,
  update: (goal: GoalDraft) => GoalDraft,
) {
  return goals.map((goal) =>
    goal.clientKey === clientKey ? update(goal) : goal,
  );
}

function moveGoal(goals: GoalDraft[], index: number, direction: -1 | 1) {
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= goals.length) {
    return goals;
  }
  const nextGoals = [...goals];
  [nextGoals[index], nextGoals[nextIndex]] = [
    nextGoals[nextIndex],
    nextGoals[index],
  ];
  return nextGoals;
}

function goalStatusLabel(status: EvaluationGoal["status"]) {
  if (status === "LOCKED") return "قفل‌شده";
  if (status === "PENDING_AGREEMENT") return "در انتظار توافق";
  return "پیش‌نویس";
}
