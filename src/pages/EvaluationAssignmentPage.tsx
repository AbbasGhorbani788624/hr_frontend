import { useMemo, useState } from "react";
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
import { useParams } from "react-router";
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
  createEvaluationEvidence,
  createEvaluationInteraction,
  generateEvaluationFinalForm,
  generateEvaluationSelfAssessment,
  getEvaluationAnalysis,
  getEvaluationAssignment,
  getEvaluationFinalForm,
  getEvaluationGoalsAgreementStatus,
  getEvaluationResult,
  getEvaluationSelfAssessment,
  issueEvaluationExternalAccess,
  listEvaluationEvidence,
  listEvaluationInteractions,
  listEvaluationGoals,
  patchEvaluationSelfAssessmentResponses,
  patchEvaluationFinalFormResponses,
  publishEvaluationResult,
  replaceEvaluationGoals,
  runEvaluationAnalysis,
  revokeEvaluationExternalAccess,
  submitEvaluationFinalForm,
  submitEvaluationGoalsForAgreement,
  submitEvaluationSelfAssessment,
  suggestEvaluationGoals,
  updateEvaluationEvidence,
  type EvaluationEvidence,
  type EvaluationEvidenceCategory,
  type EvaluationAnalysis,
  type EvaluationExternalAccessGrant,
  type EvaluationFinalForm,
  type EvaluationFormQuestion,
  type EvaluationInteraction,
  type EvaluationAssignment,
  type EvaluationGoal,
  type EvaluationGoalInput,
  type EvaluationGoalRatingScale,
  type EvaluationGoalsAgreementStatus,
  type EvaluationSelfAssessment,
  type EvaluationResult,
} from "../evaluation/api";
import { getEvaluationErrorMessage as getApiErrorMessage } from "../evaluation/evaluationErrorCopy";
import { toFarsiNumber } from "../utils/TofarsiNumber";

type GoalDraft = EvaluationGoalInput & {
  clientKey: string;
};

const fieldClassName =
  "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const textAreaClassName =
  "mt-1 min-h-24 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

const defaultRatingScale: EvaluationGoalRatingScale = {
  levels: [
    { score: 1, label: "نیازمند بهبود", description: "عملکرد با معیارهای مورد انتظار فاصله دارد." },
    { score: 2, label: "در حال پیشرفت", description: "بخشی از معیارها محقق شده و به بهبود نیاز دارد." },
    { score: 3, label: "مورد انتظار", description: "معیارهای اصلی به‌طور قابل قبول محقق شده‌اند." },
    { score: 4, label: "بالاتر از انتظار", description: "نتایج به‌طور پایدار فراتر از معیارهای اصلی بوده‌اند." },
    { score: 5, label: "برجسته", description: "نتایج استثنایی و اثرگذار به‌طور مستمر ثبت شده‌اند." },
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
  if (phase === "FINAL") return "نهایی";
  return "—";
}

function relationshipLabel(value: string | null) {
  const labels: Record<string, string> = {
    TOP_DOWN: "از بالا به پایین",
    BOTTOM_UP: "از پایین به بالا",
    PEER: "همکار هم‌سطح",
    INTERNAL_CUSTOMER: "مشتری داخلی",
    EXTERNAL_CUSTOMER: "مشتری خارجی",
  };
  return value ? labels[value] ?? value : "مشخص‌نشده";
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
  const [selfAssessmentPrompt, setSelfAssessmentPrompt] = useState("");
  const [selfAssessmentResponses, setSelfAssessmentResponses] = useState<
    Record<string, unknown>
  >({});
  const [interactionRawContent, setInteractionRawContent] = useState("");
  const [duringTab, setDuringTab] = useState<"interactions" | "evidence">(
    "interactions",
  );
  const [finalPrompt, setFinalPrompt] = useState("");
  const [finalResponses, setFinalResponses] = useState<
    Record<string, unknown>
  >({});
  const [isFinalSubmitConfirmationOpen, setIsFinalSubmitConfirmationOpen] =
    useState(false);
  const [isPublishConfirmationOpen, setIsPublishConfirmationOpen] =
    useState(false);
  const [externalLinkResult, setExternalLinkResult] =
    useState<EvaluationExternalAccessGrant | null>(null);
  const [isSuggestConfirmationOpen, setIsSuggestConfirmationOpen] =
    useState(false);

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
  const selfAssessmentKey = [
    "evaluation",
    companyId,
    "assignments",
    assignmentId,
    "self-assessment",
  ];
  const interactionsKey = [
    "evaluation",
    companyId,
    "assignments",
    assignmentId,
    "interactions",
  ];
  const evidenceKey = [
    "evaluation",
    companyId,
    "assignments",
    assignmentId,
    "evidence",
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
    queryFn: () =>
      getEvaluationGoalsAgreementStatus(companyId, assignmentId),
  });
  const selfAssessmentQuery = useQuery({
    queryKey: selfAssessmentKey,
    enabled: Boolean(assignmentQuery.data),
    queryFn: () =>
      getEvaluationSelfAssessment(companyId, assignmentId),
  });
  const interactionsQuery = useQuery({
    queryKey: interactionsKey,
    enabled:
      Boolean(assignmentQuery.data) &&
      assignmentQuery.data?.currentPhase === "DURING",
    queryFn: () => listEvaluationInteractions(companyId, assignmentId),
  });
  const evidenceQuery = useQuery({
    queryKey: evidenceKey,
    enabled:
      Boolean(assignmentQuery.data) &&
      assignmentQuery.data?.currentPhase === "DURING",
    queryFn: () => listEvaluationEvidence(companyId, assignmentId),
  });
  const finalFormQuery = useQuery({
    queryKey: finalFormKey,
    enabled:
      Boolean(assignmentQuery.data) &&
      assignmentQuery.data?.currentPhase === "FINAL" &&
      Boolean(
        hasAnyRole(["COMPANY_ADMIN"]) ||
        (assignmentQuery.data.relationship === "TOP_DOWN"
          ? assignmentQuery.data.evaluateeEmployeeId === employeeId
          : !assignmentQuery.data.evaluatorExternalContactId &&
            assignmentQuery.data.evaluatorEmployeeId === employeeId),
      ),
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
      setGoalsAreDirty(false);
      setUserPrompt("");
      setIsSuggestConfirmationOpen(false);
      toast.success(
        `${toFarsiNumber(String(result.goals.length))} هدف برای بررسی پیشنهاد شد.`,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: agreementKey }),
        queryClient.invalidateQueries({ queryKey: assignmentKey }),
      ]);
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "پیشنهاد اهداف با هوش مصنوعی انجام نشد.")),
  });

  const saveMutation = useMutation({
    mutationFn: (goals: EvaluationGoalInput[]) =>
      replaceEvaluationGoals(companyId, assignmentId, goals),
    onSuccess: async (goals) => {
      queryClient.setQueryData<EvaluationGoal[]>(goalsKey, goals);
      setGoalsAreDirty(false);
      toast.success("اهداف ذخیره شدند.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: agreementKey }),
        queryClient.invalidateQueries({ queryKey: assignmentKey }),
      ]);
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "ذخیرهٔ اهداف انجام نشد.")),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      submitEvaluationGoalsForAgreement(companyId, assignmentId),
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
      toast.error(getApiErrorMessage(error, "ارسال اهداف برای توافق انجام نشد.")),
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
      ]);
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "ثبت تأیید اهداف انجام نشد.")),
  });

  const generateSelfAssessmentMutation = useMutation({
    mutationFn: () =>
      generateEvaluationSelfAssessment(companyId, assignmentId, {
        userPrompt: selfAssessmentPrompt.trim() || undefined,
      }),
    onSuccess: async (assessment) => {
      queryClient.setQueryData<EvaluationSelfAssessment>(
        selfAssessmentKey,
        assessment,
      );
      setSelfAssessmentResponses(assessment.responses ?? {});
      setSelfAssessmentPrompt("");
      toast.success("فرم خودارزیابی آماده شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "تولید فرم خودارزیابی انجام نشد."),
      ),
  });

  const saveSelfAssessmentMutation = useMutation({
    mutationFn: (responses: Record<string, unknown>) =>
      patchEvaluationSelfAssessmentResponses(
        companyId,
        assignmentId,
        responses,
      ),
    onSuccess: (assessment) => {
      queryClient.setQueryData<EvaluationSelfAssessment>(
        selfAssessmentKey,
        assessment,
      );
      setSelfAssessmentResponses(assessment.responses ?? {});
      toast.success("پیش‌نویس خودارزیابی ذخیره شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "ذخیرهٔ خودارزیابی انجام نشد."),
      ),
  });

  const submitSelfAssessmentMutation = useMutation({
    mutationFn: (responses: Record<string, unknown>) =>
      submitEvaluationSelfAssessment(companyId, assignmentId, responses),
    onSuccess: async (assessment) => {
      queryClient.setQueryData<EvaluationSelfAssessment>(
        selfAssessmentKey,
        assessment,
      );
      setSelfAssessmentResponses(assessment.responses ?? {});
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: assignmentKey }),
        queryClient.invalidateQueries({ queryKey: agreementKey }),
      ]);
      toast.success("خودارزیابی ارسال شد و تخصیص به فاز حین دوره منتقل شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "ارسال خودارزیابی انجام نشد."),
      ),
  });

  const createInteractionMutation = useMutation({
    mutationFn: (rawContent: string) =>
      createEvaluationInteraction(companyId, assignmentId, rawContent),
    onSuccess: async () => {
      setInteractionRawContent("");
      await queryClient.invalidateQueries({ queryKey: interactionsKey });
      toast.success("یادداشت ثبت و برای طرف مقابل رسمی شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "ثبت یادداشت حین دوره انجام نشد."),
      ),
  });

  const createEvidenceMutation = useMutation({
    mutationFn: (input: {
      title: string;
      description?: string;
      category: EvaluationEvidenceCategory;
      fileId?: string;
    }) => createEvaluationEvidence(companyId, assignmentId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: evidenceKey });
      toast.success("شاهد جدید ثبت شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "ثبت شاهد انجام نشد."),
      ),
  });

  const updateEvidenceMutation = useMutation({
    mutationFn: ({
      evidenceId,
      input,
    }: {
      evidenceId: string;
      input: {
        title?: string;
        description?: string | null;
        category?: EvaluationEvidenceCategory;
        fileId?: string | null;
      };
    }) =>
      updateEvaluationEvidence(
        companyId,
        assignmentId,
        evidenceId,
        input,
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: evidenceKey });
      toast.success("شاهد به‌روزرسانی شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "ویرایش شاهد انجام نشد."),
      ),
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
    mutationFn: () =>
      revokeEvaluationExternalAccess(companyId, assignmentId),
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
      toast.error(
        getApiErrorMessage(error, "تولید فرم نهایی انجام نشد."),
      ),
  });

  const bootstrapFinalFormMutation = useMutation({
    mutationFn: () =>
      bootstrapEvaluationFinalForm(companyId, assignmentId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: finalFormKey });
      toast.success("فرم نهایی بررسی یا آماده‌سازی شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "آماده‌سازی فرم نهایی انجام نشد."),
      ),
  });

  const saveFinalFormMutation = useMutation({
    mutationFn: (responses: Record<string, unknown>) =>
      patchEvaluationFinalFormResponses(
        companyId,
        assignmentId,
        responses,
      ),
    onSuccess: (form) => {
      queryClient.setQueryData<EvaluationFinalForm>(finalFormKey, form);
      setFinalResponses(form.responses ?? {});
      toast.success("پیش‌نویس فرم نهایی ذخیره شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "ذخیرهٔ فرم نهایی انجام نشد."),
      ),
  });

  const submitFinalFormMutation = useMutation({
    mutationFn: (responses: Record<string, unknown>) =>
      submitEvaluationFinalForm(companyId, assignmentId, responses),
    onSuccess: async (form) => {
      queryClient.setQueryData<EvaluationFinalForm>(finalFormKey, form);
      setFinalResponses(form.responses ?? {});
      setIsFinalSubmitConfirmationOpen(false);
      await queryClient.invalidateQueries({ queryKey: assignmentKey });
      toast.success("فرم نهایی ارسال شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "ارسال فرم نهایی انجام نشد."),
      ),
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
      toast.error(
        getApiErrorMessage(error, "اجرای تحلیل ارزیابی انجام نشد."),
      ),
  });

  const publishResultMutation = useMutation({
    mutationFn: () =>
      publishEvaluationResult(companyId, assignmentId),
    onSuccess: async (result) => {
      queryClient.setQueryData<EvaluationResult>(resultKey, result);
      setIsPublishConfirmationOpen(false);
      await queryClient.invalidateQueries({ queryKey: resultKey });
      toast.success("نتیجه ارزیابی منتشر شد.");
    },
    onError: (error) =>
      toast.error(
        getApiErrorMessage(error, "انتشار نتیجه ارزیابی انجام نشد."),
      ),
  });

  if (!hasEmployeeProfile(user)) {
    return (
      <main className="mx-auto max-w-3xl rounded-2xl border border-warning/30 bg-surface p-6" dir="rtl" role="alert">
        <h1 className="font-bold text-text-primary">پروندهٔ کارمندی یافت نشد</h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          فضای اهداف و توافق فقط برای ارزیاب یا ارزیابی‌شوندهٔ همان تخصیص در دسترس است.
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
  const isInitialActive =
    assignment.status === "ACTIVE" && assignment.currentPhase === "INITIAL";
  const hasInternalEvaluator = Boolean(assignment.evaluatorEmployeeId);
  const isLocked = (agreement?.goalCounts.LOCKED ?? 0) > 0;
  const isPending =
    Boolean(agreement?.goalsSubmittedForAgreementAt) ||
    (agreement?.goalCounts.PENDING_AGREEMENT ?? 0) > 0;
  const canEditGoals =
    isEvaluator &&
    hasInternalEvaluator &&
    isInitialActive &&
    Boolean(agreement?.hasAiSuggestion) &&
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
    !ownApprovalAt;
  const isGoalsLoading = goalsQuery.isLoading || agreementQuery.isLoading;
  const isWorkspaceBusy =
    saveMutation.isPending ||
    suggestMutation.isPending ||
    submitMutation.isPending;
  const effectiveSelfAssessmentResponses = {
    ...(selfAssessmentQuery.data?.responses ?? {}),
    ...selfAssessmentResponses,
  };
  const stage = isLocked ? "locked" : isPending ? "pending" : "draft";
  const goalsVersion = goals
    .map((goal) => `${goal.id}:${goal.updatedAt}:${goal.status}`)
    .join("|");

  return (
    <main className="mx-auto max-w-6xl space-y-5 pb-8" dir="rtl">
      <header className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <p className="text-sm font-semibold text-primary">ارزیابی ۳۶۰°</p>
        <h1 className="mt-1 text-xl font-bold text-text-primary">
          اهداف و توافق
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
            <dt className="text-xs text-text-secondary">فاز جاری</dt>
            <dd className="mt-1 font-semibold text-text-primary">
              {phaseLabel(assignment.currentPhase)}
            </dd>
          </div>
        </dl>
        <AgreementStepper stage={stage} />
      </header>

      {assignment.relationship === "EXTERNAL_CUSTOMER" ? (
        <section className="rounded-2xl border border-primary/20 bg-surface p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-bold text-text-primary">
                دسترسی ارزیاب خارجی
              </h2>
              <p className="mt-1 text-xs leading-5 text-text-secondary">
                لینک یک‌بارمصرف برای تکمیل فرم نهایی توسط مخاطب خارجی صادر شود.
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
                      toast.error("کپی لینک ممکن نیست؛ متن را به‌صورت دستی کپی کنید.");
                    }
                  }}
                  className="h-10 rounded-xl border border-primary/30 px-4 text-xs font-semibold text-primary"
                >
                  کپی لینک
                </Button>
              </div>
              <p className="mt-2 text-xs text-text-secondary">
                انقضا: {formatApprovalDate(externalLinkResult.expiresAt) ?? "—"}
              </p>
            </div>
          ) : null}
        </section>
      ) : null}

      <SelfAssessmentSection
        isEvaluatee={isEvaluatee}
        isEvaluator={isEvaluator}
        isInitialActive={isInitialActive}
        areGoalsLocked={isLocked}
        assignmentPhase={assignment.currentPhase}
        assessment={selfAssessmentQuery.data}
        isLoading={selfAssessmentQuery.isLoading}
        queryError={selfAssessmentQuery.error}
        responses={effectiveSelfAssessmentResponses}
        prompt={selfAssessmentPrompt}
        onPromptChange={setSelfAssessmentPrompt}
        onResponseChange={(questionId, value) =>
          setSelfAssessmentResponses((current) => ({
            ...current,
            [questionId]: value,
          }))
        }
        onGenerate={() => generateSelfAssessmentMutation.mutate()}
        onSave={() => saveSelfAssessmentMutation.mutate(selfAssessmentResponses)}
        onSubmit={() =>
          submitSelfAssessmentMutation.mutate(selfAssessmentResponses)
        }
        isGenerating={generateSelfAssessmentMutation.isPending}
        isSaving={saveSelfAssessmentMutation.isPending}
        isSubmitting={submitSelfAssessmentMutation.isPending}
      />

      {assignment.currentPhase === "DURING" ? (
        <DuringPhaseSection
          employeeId={employeeId}
          tab={duringTab}
          onTabChange={setDuringTab}
          closesAt={
            assignment.phases?.find((phase) => phase.phase === "DURING")
              ?.closesAt ?? null
          }
          interactions={interactionsQuery.data?.items ?? []}
          interactionsLoading={interactionsQuery.isLoading}
          interactionsError={interactionsQuery.error}
          duringPhaseOpen={
            interactionsQuery.data?.duringPhaseOpen ?? false
          }
          interactionRawContent={interactionRawContent}
          onInteractionRawContentChange={setInteractionRawContent}
          onCreateInteraction={() =>
            createInteractionMutation.mutate(interactionRawContent)
          }
          isCreatingInteraction={createInteractionMutation.isPending}
          evidence={evidenceQuery.data ?? []}
          evidenceLoading={evidenceQuery.isLoading}
          evidenceError={evidenceQuery.error}
          onCreateEvidence={(input) =>
            createEvidenceMutation.mutate(input)
          }
          onUpdateEvidence={(evidenceId, input) =>
            updateEvidenceMutation.mutate({ evidenceId, input })
          }
          isCreatingEvidence={createEvidenceMutation.isPending}
          isUpdatingEvidence={updateEvidenceMutation.isPending}
        />
      ) : null}

      {assignment.currentPhase === "FINAL" ? (
        <FinalFormSection
          isEvaluatee={isEvaluatee}
          isEvaluator={isEvaluator}
          isCompanyAdmin={hasAnyRole(["COMPANY_ADMIN"])}
          relationship={assignment.relationship}
          hasExternalEvaluator={Boolean(
            assignment.evaluatorExternalContactId &&
            !assignment.evaluatorEmployeeId,
          )}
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
          isSaving={saveFinalFormMutation.isPending}
          isSubmitting={submitFinalFormMutation.isPending}
        />
      ) : null}

      <AnalysisResultSection
        canAnalyze={hasAnyRole(["COMPANY_ADMIN"]) || isEvaluator}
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

      {!isEvaluator && !isEvaluatee ? (
        <GoalError message="شما ارزیاب یا ارزیابی‌شوندهٔ این تخصیص نیستید." />
      ) : null}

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
                    پیشنهادها بر اساس زمینهٔ سازمانی ثبت‌شده برای تخصیص تولید می‌شوند؛ ارزیاب می‌تواند آن‌ها را بازبینی و ویرایش کند.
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
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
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
              isSaving={isWorkspaceBusy}
              onDirtyChange={setGoalsAreDirty}
              onSave={(drafts) => saveMutation.mutate(drafts)}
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

          {canSuggest && goals.length > 0 ? (
            <div className="flex flex-wrap justify-end gap-3">
              <Button
                type="button"
                onClick={() => {
                  if (goalsAreDirty) {
                    toast.error("ابتدا تغییرات اهداف را ذخیره کنید.");
                    return;
                  }
                  submitMutation.mutate();
                }}
                disabled={
                  goalsAreDirty ||
                  !agreement?.hasAiSuggestion ||
                  isWorkspaceBusy
                }
                className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitMutation.isPending ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="size-4" aria-hidden="true" />
                )}
                ارسال برای توافق
              </Button>
            </div>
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
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="size-4" aria-hidden="true" />
                )}
                تأیید توافق
              </Button>
            </section>
          ) : null}

          {ownApprovalAt ? (
            <p className="rounded-xl border border-success/20 bg-success/5 p-3 text-sm text-success" role="status">
              تأیید شما در {formatApprovalDate(ownApprovalAt)} ثبت شده است.
            </p>
          ) : null}
        </>
      )}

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
          این کار اهداف پیش‌نویس قبلی را حذف می‌کند. پس از ارسال برای توافق، تولید دوباره امکان‌پذیر نیست.
        </p>
      </Modal>
    </main>
  );
}

function GoalDraftEditor({
  goals,
  isSaving,
  onDirtyChange,
  onSave,
}: {
  goals: EvaluationGoal[];
  isSaving: boolean;
  onDirtyChange: (dirty: boolean) => void;
  onSave: (goals: EvaluationGoalInput[]) => void;
}) {
  const [drafts, setDrafts] = useState<GoalDraft[]>(() =>
    goals.map(toGoalDraft),
  );
  const inputs = useMemo(() => toGoalInputs(drafts), [drafts]);
  const validationMessage = useMemo(
    () => validateGoalInputs(inputs),
    [inputs],
  );
  const changeDrafts = (update: (current: GoalDraft[]) => GoalDraft[]) => {
    setDrafts(update);
    onDirtyChange(true);
  };

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-text-primary">بازبینی و ویرایش اهداف</h2>
          <p className="mt-1 text-xs text-text-secondary">
            عنوان، معیار موفقیت و مقیاس پنج‌سطحی هر هدف را بررسی کنید.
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
          disabled={drafts.length >= 12 || isSaving}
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
                    disabled={index === 0 || isSaving}
                    onClick={() =>
                      changeDrafts((current) =>
                        moveGoal(current, index, -1),
                      )
                    }
                    className="size-8 rounded-lg border border-border text-text-secondary disabled:opacity-40"
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    aria-label="انتقال هدف به پایین"
                    disabled={index === drafts.length - 1 || isSaving}
                    onClick={() =>
                      changeDrafts((current) =>
                        moveGoal(current, index, 1),
                      )
                    }
                    className="size-8 rounded-lg border border-border text-text-secondary disabled:opacity-40"
                  >
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    aria-label="حذف هدف"
                    disabled={isSaving}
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
                  disabled={isSaving}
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
                  disabled={isSaving}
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
                <div className="space-y-3">
                  {goal.ratingScale.levels.map((level, levelIndex) => (
                    <div
                      key={level.score}
                      className="grid gap-2 rounded-lg border border-border bg-surface p-3 sm:grid-cols-[4rem_1fr_2fr]"
                    >
                      <span className="self-center text-sm font-bold text-primary">
                        سطح {toFarsiNumber(String(level.score))}
                      </span>
                      <label className="text-xs font-medium text-text-secondary">
                        برچسب
                        <Input
                          value={level.label}
                          maxLength={120}
                          disabled={isSaving}
                          onChange={(event) => {
                            const label = event.currentTarget.value;
                            changeDrafts((current) =>
                              updateGoal(current, goal.clientKey, (item) => ({
                                ...item,
                                ratingScale: updateRatingLevel(
                                  item.ratingScale,
                                  levelIndex,
                                  { label },
                                ),
                              })),
                            );
                          }}
                          className={fieldClassName}
                        />
                      </label>
                      <label className="text-xs font-medium text-text-secondary">
                        شرح سطح
                        <Input
                          value={level.description}
                          maxLength={2000}
                          disabled={isSaving}
                          onChange={(event) => {
                            const description = event.currentTarget.value;
                            changeDrafts((current) =>
                              updateGoal(current, goal.clientKey, (item) => ({
                                ...item,
                                ratingScale: updateRatingLevel(
                                  item.ratingScale,
                                  levelIndex,
                                  { description },
                                ),
                              })),
                            );
                          }}
                          className={fieldClassName}
                        />
                      </label>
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
          onClick={() => onSave(inputs)}
          disabled={isSaving || Boolean(validationMessage)}
          className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="size-4" aria-hidden="true" />
          )}
          {isSaving ? "در حال ذخیره..." : "ذخیرهٔ اهداف"}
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
              <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <Circle className="size-4 shrink-0 text-text-secondary" aria-hidden="true" />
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
    "FAIRNESS_REVIEW" | "COMPLETENESS_REVIEW" | "REALISM_REVIEW" | "SYNTHESIS_REPORT",
    string
  > = {
    FAIRNESS_REVIEW: "عدالت‌محوری",
    COMPLETENESS_REVIEW: "کامل‌بودن",
    REALISM_REVIEW: "واقع‌گرایی",
    SYNTHESIS_REPORT: "جمع‌بندی",
  };
  const synthesisReport =
    result?.draftSnapshot?.synthesis?.report ??
    analysis?.reports.find(
      (report) => report.agentKind === "SYNTHESIS_REPORT",
    )?.report;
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
              تا زمان انتشار رسمی توسط ادمین یا ارزیاب مجاز، محتوای نتیجه نمایش داده نمی‌شود.
            </p>
          </div>
        )}
        {resultError ? (
          <p className="mt-3 text-xs text-text-secondary">
            دسترسی به نتیجه بر اساس نقش شما در تخصیص و سیاست انتشار نتیجه تنظیم می‌شود.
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
          <h2 className="font-bold text-text-primary">تحلیل و نتیجهٔ ارزیابی</h2>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            تحلیل AI قبل از انتشار، فقط برای ادمین و ارزیاب قابل مشاهده است.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={onRun}
            disabled={isRunning}
            className="h-9 rounded-lg border border-primary/30 px-3 text-xs font-semibold text-primary disabled:opacity-50"
          >
            {isRunning ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="size-4" aria-hidden="true" />
            )}
            اجرای تحلیل
          </Button>
          {result?.status !== "PUBLISHED" ? (
            <Button
              type="button"
              onClick={onPublish}
              disabled={
                isPublishing ||
                !synthesisReport
              }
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
                      ? "تکمیل‌شده"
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
          <h3 className="font-bold text-text-primary">
            پیش‌نمایش جمع‌بندی
          </h3>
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
          <h4 className="text-sm font-bold text-text-primary">
            جمع‌بندی
          </h4>
          <p className="mt-2 text-sm leading-7 text-text-secondary">
            {snapshot.overallNarrative}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function DuringPhaseSection({
  employeeId,
  tab,
  onTabChange,
  closesAt,
  interactions,
  interactionsLoading,
  interactionsError,
  duringPhaseOpen,
  interactionRawContent,
  onInteractionRawContentChange,
  onCreateInteraction,
  isCreatingInteraction,
  evidence,
  evidenceLoading,
  evidenceError,
  onCreateEvidence,
  onUpdateEvidence,
  isCreatingEvidence,
  isUpdatingEvidence,
}: {
  employeeId: string;
  tab: "interactions" | "evidence";
  onTabChange: (tab: "interactions" | "evidence") => void;
  closesAt: string | null;
  interactions: EvaluationInteraction[];
  interactionsLoading: boolean;
  interactionsError: unknown;
  duringPhaseOpen: boolean;
  interactionRawContent: string;
  onInteractionRawContentChange: (value: string) => void;
  onCreateInteraction: () => void;
  isCreatingInteraction: boolean;
  evidence: EvaluationEvidence[];
  evidenceLoading: boolean;
  evidenceError: unknown;
  onCreateEvidence: (input: {
    title: string;
    description?: string;
    category: EvaluationEvidenceCategory;
    fileId?: string;
  }) => void;
  onUpdateEvidence: (
    evidenceId: string,
    input: {
      title?: string;
      description?: string | null;
      category?: EvaluationEvidenceCategory;
      fileId?: string | null;
    },
  ) => void;
  isCreatingEvidence: boolean;
  isUpdatingEvidence: boolean;
}) {
  const [evidenceTitle, setEvidenceTitle] = useState("");
  const [evidenceDescription, setEvidenceDescription] = useState("");
  const [evidenceCategory, setEvidenceCategory] =
    useState<EvaluationEvidenceCategory>("ACTIVITY");
  const [evidenceFileId, setEvidenceFileId] = useState("");
  const [currentTime] = useState(() => Date.now());

  const isOverdue =
    Boolean(closesAt) &&
    !Number.isNaN(new Date(closesAt as string).getTime()) &&
    new Date(closesAt as string).getTime() < currentTime;

  const myInteractions = interactions.filter((item) => item.mine);
  const counterpartInteractions = interactions.filter((item) => !item.mine);

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-primary">فاز حین دوره</p>
          <h2 className="mt-1 font-bold text-text-primary">
            یادداشت‌ها و شواهد
          </h2>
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

      <div className="mt-4 flex gap-2 border-b border-border">
        {[
          { id: "interactions" as const, label: "یادداشت‌ها" },
          { id: "evidence" as const, label: "شواهد" },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onTabChange(item.id)}
            className={`border-b-2 px-4 py-2 text-sm font-semibold ${
              tab === item.id
                ? "border-primary text-primary"
                : "border-transparent text-text-secondary"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "interactions" ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-text-primary">
              یادداشت‌های من
            </h3>
            {duringPhaseOpen ? (
              <>
                <Textarea
                  value={interactionRawContent}
                  maxLength={8000}
                  onChange={(event) =>
                    onInteractionRawContentChange(event.currentTarget.value)
                  }
                  className={textAreaClassName}
                  placeholder="یادداشتی رسمی و مرتبط با اهداف بنویسید..."
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    onClick={onCreateInteraction}
                    disabled={
                      isCreatingInteraction ||
                      interactionRawContent.trim().length < 3
                    }
                    className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isCreatingInteraction ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : null}
                    ارسال و رسمی‌سازی
                  </Button>
                </div>
              </>
            ) : (
              <p className="rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs leading-5 text-danger">
                فاز حین دوره بسته است و ثبت یادداشت جدید ممکن نیست.
              </p>
            )}

            {interactionsLoading ? (
              <p className="text-xs text-text-secondary" role="status">
                در حال بارگذاری یادداشت‌ها...
              </p>
            ) : interactionsError ? (
              <GoalError
                message={getApiErrorMessage(
                  interactionsError,
                  "دریافت یادداشت‌ها انجام نشد.",
                )}
              />
            ) : myInteractions.length ? (
              <ol className="space-y-2">
                {[...myInteractions].reverse().map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-border p-3"
                  >
                    <p className="text-xs text-text-secondary">
                      متن خام شما ·{" "}
                      {formatApprovalDate(item.createdAt)}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-primary">
                      {item.rawContent}
                    </p>
                    {item.processedContent ? (
                      <details className="mt-3 rounded-lg bg-background p-3">
                        <summary className="cursor-pointer text-xs font-semibold text-primary">
                          متن رسمی‌شده
                        </summary>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
                          {item.processedContent}
                        </p>
                      </details>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-text-secondary">
                هنوز یادداشتی ثبت نکرده‌اید.
              </p>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-text-primary">
              پیام‌های رسمی طرف مقابل
            </h3>
            {counterpartInteractions.length ? (
              <ol className="space-y-2">
                {[...counterpartInteractions].reverse().map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-primary/20 bg-primary-light/10 p-3"
                  >
                    <p className="text-xs text-text-secondary">
                      طرف مقابل · {formatApprovalDate(item.createdAt)}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-primary">
                      {item.counterpartMessage ?? "پیام رسمی‌شده در دسترس نیست."}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-text-secondary">
                هنوز پیام رسمی از طرف مقابل ثبت نشده است.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-5">
          {duringPhaseOpen ? (
            <div className="grid gap-3 rounded-xl border border-border p-4 md:grid-cols-2">
              <label className="text-xs font-semibold text-text-secondary">
                عنوان شاهد
                <Input
                  value={evidenceTitle}
                  maxLength={300}
                  onChange={(event) =>
                    setEvidenceTitle(event.currentTarget.value)
                  }
                  className={fieldClassName}
                  placeholder="مثلاً تکمیل پروژه..."
                />
              </label>
              <label className="text-xs font-semibold text-text-secondary">
                دسته
                <Select
                  value={evidenceCategory}
                  onChange={(event) =>
                    setEvidenceCategory(
                      event.currentTarget.value as EvaluationEvidenceCategory,
                    )
                  }
                  className={fieldClassName}
                >
                  {[
                    ["ACTIVITY", "فعالیت"],
                    ["ACHIEVEMENT", "دستاورد"],
                    ["OBSERVATION", "مشاهده"],
                    ["OTHER", "سایر"],
                  ].map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="text-xs font-semibold text-text-secondary md:col-span-2">
                شرح شاهد
                <Textarea
                  value={evidenceDescription}
                  maxLength={8000}
                  onChange={(event) =>
                    setEvidenceDescription(event.currentTarget.value)
                  }
                  className={textAreaClassName}
                  placeholder="شرح یا نتایج قابل مشاهده را بنویسید."
                />
              </label>
              <label className="text-xs font-semibold text-text-secondary md:col-span-2">
                شناسهٔ فایل شرکت (اختیاری)
                <Input
                  value={evidenceFileId}
                  onChange={(event) =>
                    setEvidenceFileId(event.currentTarget.value)
                  }
                  className={fieldClassName}
                  placeholder="UUID فایل موجود در ماژول فایل شرکت"
                />
              </label>
              <div className="flex justify-end md:col-span-2">
                <Button
                  type="button"
                  onClick={() => {
                    onCreateEvidence({
                      title: evidenceTitle,
                      description: evidenceDescription || undefined,
                      category: evidenceCategory,
                      fileId: evidenceFileId.trim() || undefined,
                    });
                  }}
                  disabled={
                    isCreatingEvidence ||
                    !evidenceTitle.trim() ||
                    (!evidenceDescription.trim() && !evidenceFileId.trim())
                  }
                  className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isCreatingEvidence ? (
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Plus className="size-4" aria-hidden="true" />
                  )}
                  افزودن شاهد
                </Button>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-danger/20 bg-danger/5 p-3 text-xs leading-5 text-danger">
              فاز حین دوره بسته است و ثبت یا ویرایش شاهد ممکن نیست.
            </p>
          )}

          {evidenceLoading ? (
            <p className="mt-4 text-xs text-text-secondary" role="status">
              در حال بارگذاری شواهد...
            </p>
          ) : evidenceError ? (
            <div className="mt-4">
              <GoalError
                message={getApiErrorMessage(
                  evidenceError,
                  "دریافت شواهد انجام نشد.",
                )}
              />
            </div>
          ) : evidence.length ? (
            <ol className="mt-4 space-y-3">
              {evidence.map((item) => (
                <EvidenceCard
                  key={item.id}
                  evidence={item}
                  employeeId={employeeId}
                  duringPhaseOpen={duringPhaseOpen}
                  isUpdating={isUpdatingEvidence}
                  onUpdate={(input) =>
                    onUpdateEvidence(item.id, input)
                  }
                />
              ))}
            </ol>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-border p-5 text-center text-xs text-text-secondary">
              هنوز شاهدی ثبت نشده است.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function EvidenceCard({
  evidence,
  employeeId,
  duringPhaseOpen,
  isUpdating,
  onUpdate,
}: {
  evidence: EvaluationEvidence;
  employeeId: string;
  duringPhaseOpen: boolean;
  isUpdating: boolean;
  onUpdate: (
    input: {
      title?: string;
      description?: string | null;
      category?: EvaluationEvidenceCategory;
      fileId?: string | null;
    },
  ) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(evidence.title);
  const [description, setDescription] = useState(evidence.description ?? "");
  const [category, setCategory] =
    useState<EvaluationEvidenceCategory>(evidence.category);
  const [fileId, setFileId] = useState(evidence.fileId ?? "");
  const canEdit =
    duringPhaseOpen && evidence.authorEmployeeId === employeeId;
  const categoryLabel: Record<EvaluationEvidenceCategory, string> = {
    ACTIVITY: "فعالیت",
    ACHIEVEMENT: "دستاورد",
    OBSERVATION: "مشاهده",
    OTHER: "سایر",
  };

  if (isEditing) {
    return (
      <li className="rounded-xl border border-primary/30 p-4">
        <div className="grid gap-3 md:grid-cols-2">
          <label className="text-xs font-semibold text-text-secondary">
            عنوان
            <Input
              value={title}
              maxLength={300}
              onChange={(event) => setTitle(event.currentTarget.value)}
              className={fieldClassName}
            />
          </label>
          <label className="text-xs font-semibold text-text-secondary">
            دسته
            <Select
              value={category}
              onChange={(event) =>
                setCategory(
                  event.currentTarget.value as EvaluationEvidenceCategory,
                )
              }
              className={fieldClassName}
            >
              {Object.entries(categoryLabel).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </label>
          <label className="text-xs font-semibold text-text-secondary md:col-span-2">
            شرح
            <Textarea
              value={description}
              maxLength={8000}
              onChange={(event) => setDescription(event.currentTarget.value)}
              className={textAreaClassName}
            />
          </label>
          <label className="text-xs font-semibold text-text-secondary md:col-span-2">
            شناسهٔ فایل
            <Input
              value={fileId}
              onChange={(event) => setFileId(event.currentTarget.value)}
              className={fieldClassName}
            />
          </label>
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <Button
            type="button"
            onClick={() => setIsEditing(false)}
            disabled={isUpdating}
            className="h-9 rounded-lg border border-border px-3 text-xs text-text-secondary"
          >
            انصراف
          </Button>
          <Button
            type="button"
            onClick={() => {
              onUpdate({
                title,
                description: description || null,
                category,
                fileId: fileId.trim() || null,
              });
              setIsEditing(false);
            }}
            disabled={
              isUpdating ||
              !title.trim() ||
              (!description.trim() && !fileId.trim())
            }
            className="h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-white disabled:opacity-50"
          >
            ذخیره
          </Button>
        </div>
      </li>
    );
  }

  return (
    <li className="rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-text-primary">
              {evidence.title}
            </h3>
            <span className="rounded-full bg-background px-2 py-1 text-xs text-text-secondary">
              {categoryLabel[evidence.category]}
            </span>
            <span className="rounded-full border border-border px-2 py-1 text-xs text-text-secondary">
              {evidence.source === "EVALUATEE"
                ? "ارزیابی‌شونده"
                : "ارزیاب"}
            </span>
          </div>
          {evidence.description ? (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-secondary">
              {evidence.description}
            </p>
          ) : null}
          {evidence.file ? (
            <p className="mt-2 text-xs text-primary">
              فایل: {evidence.file.fileName}
            </p>
          ) : null}
        </div>
        {canEdit ? (
          <Button
            type="button"
            onClick={() => setIsEditing(true)}
            className="h-8 rounded-lg border border-border px-3 text-xs text-text-primary"
          >
            ویرایش
          </Button>
        ) : null}
      </div>
    </li>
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
  onSave,
  onSubmit,
  isGenerating,
  isBootstrapping,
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
  onSave: () => void;
  onSubmit: () => void;
  isGenerating: boolean;
  isBootstrapping: boolean;
  isSaving: boolean;
  isSubmitting: boolean;
  isSubmitConfirmationOpen: boolean;
  onSubmitConfirmationClose: () => void;
  onSubmitConfirmed: () => void;
}) {
  if (isLoading) {
    return <GoalLoading label="در حال بارگذاری فرم نهایی..." />;
  }

  const submitterIsEvaluatee =
    relationship === "TOP_DOWN";
  const canSubmit =
    submitterIsEvaluatee ? isEvaluatee : isEvaluator && !hasExternalEvaluator;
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
            فرم نهایی توسط ارزیاب خارجی از طریق لینک دعوت تکمیل می‌شود.
            حساب‌های داخلی این فاز را نمایش نمی‌دهند.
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
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              {form ? "فرم نهایی آماده است" : "Bootstrap فرم نهایی"}
            </Button>
          </div>
        ) : null}
      </section>
    );
  }

  if (!canSubmit) {
    return (
      <section className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center">
        <h2 className="font-bold text-text-primary">
          فرم نهایی در این رابطه برای نقش شما قابل تکمیل نیست
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          submitter مجاز مطابق رابطهٔ این تخصیص تعیین می‌شود.
        </p>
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
    if (relationship === "TOP_DOWN" && isEvaluatee) {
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
                فرم نهایی برای ارزیابی TOP_DOWN بر اساس اهداف، خودارزیابی و شواهد ساخته می‌شود.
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
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="size-4" aria-hidden="true" />
              )}
              تولید فرم نهایی
            </Button>
          </div>
        </section>
      );
    }

    return (
      <section className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center">
        <h2 className="font-bold text-text-primary">
          فرم نهایی هنوز آماده نشده است
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          ادمین یا bootstrapکنندهٔ تخصیص باید فرم نهایی را از snapshot آماده کند.
        </p>
        {isCompanyAdmin ? (
          <Button
            type="button"
            onClick={onBootstrap}
            disabled={isBootstrapping}
            className="mt-4 h-10 rounded-xl border border-primary/30 px-4 text-sm font-semibold text-primary disabled:opacity-50"
          >
            {isBootstrapping ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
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
          پاسخ‌ها فقط تا قبل از ارسال قابل ویرایش هستند.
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
        <Button
          type="button"
          onClick={onSave}
          disabled={isSaving || isSubmitting}
          className="h-10 rounded-xl border border-border px-4 text-sm font-semibold text-text-primary disabled:opacity-50"
        >
          {isSaving ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          ذخیرهٔ پیش‌نویس
        </Button>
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

function SelfAssessmentSection({
  isEvaluatee,
  isEvaluator,
  isInitialActive,
  areGoalsLocked,
  assignmentPhase,
  assessment,
  isLoading,
  queryError,
  responses,
  prompt,
  onPromptChange,
  onResponseChange,
  onGenerate,
  onSave,
  onSubmit,
  isGenerating,
  isSaving,
  isSubmitting,
}: {
  isEvaluatee: boolean;
  isEvaluator: boolean;
  isInitialActive: boolean;
  areGoalsLocked: boolean;
  assignmentPhase: "INITIAL" | "DURING" | "FINAL" | null;
  assessment: EvaluationSelfAssessment | null | undefined;
  isLoading: boolean;
  queryError: unknown;
  responses: Record<string, unknown>;
  prompt: string;
  onPromptChange: (value: string) => void;
  onResponseChange: (questionId: string, value: unknown) => void;
  onGenerate: () => void;
  onSave: () => void;
  onSubmit: () => void;
  isGenerating: boolean;
  isSaving: boolean;
  isSubmitting: boolean;
}) {
  if (isLoading) {
    return <GoalLoading label="در حال بارگذاری خودارزیابی..." />;
  }

  const questions = assessment?.formSchema?.questions ?? [];
  const submitted = assessment?.status === "SUBMITTED";
  const canGenerate =
    isEvaluatee &&
    isInitialActive &&
    areGoalsLocked &&
    !assessment &&
    !submitted;
  const canEdit =
    isEvaluatee &&
    isInitialActive &&
    assessment?.status === "DRAFT";
  const canViewSubmitted =
    submitted && (isEvaluatee || isEvaluator);

  if (canViewSubmitted) {
    return (
      <section className="rounded-2xl border border-success/30 bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-text-primary">
              {assessment.formSchema?.title ?? "خودارزیابی ارسال‌شده"}
            </h2>
            <p className="mt-1 text-xs text-success">
              ارسال‌شده
              {assessment.submittedAt
                ? ` · ${formatApprovalDate(assessment.submittedAt)}`
                : ""}
            </p>
          </div>
          {assignmentPhase === "DURING" ? (
            <span className="rounded-full bg-primary-light/30 px-3 py-2 text-xs font-bold text-primary">
              فاز حین دوره فعال است
            </span>
          ) : null}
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
            پاسخ‌های فرم در دسترس نیست.
          </p>
        )}
      </section>
    );
  }

  if (canEdit) {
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
            {assessment?.formSchema?.title ?? "خودارزیابی اولیه"}
          </h2>
          <p className="mt-1 text-xs text-text-secondary">
            پاسخ‌ها به اهداف قفل‌شدهٔ این دوره مرتبط هستند.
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
          <p className="mt-4 text-sm text-danger">فرم بدون سؤال دریافت شد.</p>
        )}
        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            onClick={onSave}
            disabled={isSaving || isSubmitting}
            className="h-10 rounded-xl border border-border px-4 text-sm font-semibold text-text-primary disabled:opacity-50"
          >
            {isSaving ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            ذخیرهٔ پیش‌نویس
          </Button>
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
            ارسال خودارزیابی
          </Button>
        </div>
        {missingRequired ? (
          <p className="mt-3 text-xs text-danger" role="status">
            پاسخ تمام سؤال‌های الزامی لازم است تا ارسال فعال شود.
          </p>
        ) : null}
      </section>
    );
  }

  if (canGenerate) {
    return (
      <section className="rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/5 to-surface p-4 shadow-sm sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Sparkles className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-bold text-text-primary">
              تولید فرم خودارزیابی
            </h2>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              فرم هوشمند بر اساس اهداف قفل‌شدهٔ این تخصیص ساخته می‌شود.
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
            placeholder="موضوع یا زمینهٔ خاصی که باید در خودارزیابی دیده شود."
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
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="size-4" aria-hidden="true" />
            )}
            تولید فرم هوشمند
          </Button>
        </div>
      </section>
    );
  }

  if (
    isEvaluator &&
    isInitialActive &&
    !submitted &&
    assessment == null
  ) {
    return (
      <section className="rounded-2xl border border-dashed border-border bg-surface p-6 text-center">
        <h2 className="font-bold text-text-primary">
          خودارزیابی هنوز ارسال نشده است
        </h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          پس از ارسال ارزیابی‌شونده، خلاصهٔ فرم در اینجا قابل مشاهده خواهد بود.
        </p>
      </section>
    );
  }

  if (isEvaluatee && !areGoalsLocked && isInitialActive) {
    return (
      <section className="rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm leading-6 text-text-secondary">
        پیش از تولید خودارزیابی، هر دو طرف باید اهداف را تأیید و قفل کنند.
      </section>
    );
  }

  if (queryError && isEvaluatee) {
    return (
      <GoalError
        message={getApiErrorMessage(
          queryError,
          "دریافت خودارزیابی انجام نشد.",
        )}
      />
    );
  }

  if (assignmentPhase === "DURING" && isEvaluatee && submitted) {
    return null;
  }

  return null;
}

function EvaluationQuestionView({
  question,
  index,
  responses,
  submitted = false,
  onResponseChange,
}: {
  question: EvaluationFormQuestion;
  index: number;
  responses: Record<string, unknown>;
  submitted?: boolean;
  onResponseChange: (questionId: string, value: unknown) => void;
}) {
  const questionId = question.id ?? "";
  const value = responses[questionId];

  return (
    <li className="rounded-xl border border-border p-4">
      <div className="flex items-start gap-2">
        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-background text-xs font-bold text-primary">
          {toFarsiNumber(String(index + 1))}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-6 text-text-primary">
            {question.prompt}
            {question.required ? (
              <span className="mr-1 text-danger" aria-label="الزامی">*</span>
            ) : null}
          </p>
          {submitted ? (
            <EvaluationReadOnlyAnswer
              question={question}
              value={value}
            />
          ) : (
            <EvaluationEditableAnswer
              question={question}
              value={value}
              onChange={(nextValue) =>
                onResponseChange(questionId, nextValue)
              }
            />
          )}
        </div>
      </div>
    </li>
  );
}

function EvaluationEditableAnswer({
  question,
  value,
  onChange,
}: {
  question: EvaluationFormQuestion;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  if (question.questionType === "TEXT") {
    return (
      <Textarea
        value={typeof value === "string" ? value : ""}
        maxLength={5000}
        onChange={(event) => onChange(event.currentTarget.value)}
        className={`${textAreaClassName} mt-3`}
        placeholder="پاسخ خود را بنویسید."
      />
    );
  }

  if (question.questionType === "YES_NO") {
    return (
      <div className="mt-3 flex gap-2">
        {[
          { value: true, label: "بله" },
          { value: false, label: "خیر" },
        ].map((option) => (
          <button
            key={String(option.value)}
            type="button"
            onClick={() => onChange(option.value)}
            className={`h-9 rounded-lg border px-4 text-sm ${
              value === option.value
                ? "border-primary bg-primary/10 font-semibold text-primary"
                : "border-border text-text-secondary"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    );
  }

  if (
    question.questionType === "SINGLE_CHOICE"
  ) {
    return (
      <div className="mt-3 space-y-2">
        {(question.config.options ?? []).map((option) => (
          <label
            key={option.id ?? option.label}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-text-primary"
          >
            <input
              type="radio"
              name={`question-${question.id}`}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
              className="accent-[var(--primary)]"
            />
            {option.label}
          </label>
        ))}
      </div>
    );
  }

  if (question.questionType === "MULTIPLE_CHOICE") {
    const selected = Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
    return (
      <div className="mt-3 space-y-2">
        {(question.config.options ?? []).map((option) => (
          <label
            key={option.id ?? option.label}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-text-primary"
          >
            <input
              type="checkbox"
              checked={Boolean(option.id && selected.includes(option.id))}
              onChange={(event) => {
                if (!option.id) return;
                const next = event.currentTarget.checked
                  ? [...selected, option.id]
                  : selected.filter((id) => id !== option.id);
                onChange(Array.from(new Set(next)));
              }}
              className="accent-[var(--primary)]"
            />
            {option.label}
          </label>
        ))}
      </div>
    );
  }

  if (question.questionType === "RATING_SCALE") {
    const min = question.config.min ?? 1;
    const max = question.config.max ?? 5;
    return (
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {Array.from({ length: max - min + 1 }, (_, index) => min + index).map(
          (score) => (
            <button
              key={score}
              type="button"
              onClick={() => onChange(score)}
              className={`flex size-10 items-center justify-center rounded-lg border text-sm font-bold ${
                value === score
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-background text-text-primary"
              }`}
              aria-label={`امتیاز ${toFarsiNumber(String(score))}`}
            >
              {toFarsiNumber(String(score))}
            </button>
          ),
        )}
        {question.config.minLabel || question.config.maxLabel ? (
          <span className="mr-2 text-xs text-text-secondary">
            {question.config.minLabel ?? ""} —{" "}
            {question.config.maxLabel ?? ""}
          </span>
        ) : null}
      </div>
    );
  }

  return null;
}

function EvaluationReadOnlyAnswer({
  question,
  value,
}: {
  question: EvaluationFormQuestion;
  value: unknown;
}) {
  if (value === null || value === undefined || value === "") {
    return <p className="mt-2 text-sm text-text-secondary">پاسخ ثبت نشده است.</p>;
  }
  if (question.questionType === "YES_NO") {
    return (
      <p className="mt-2 text-sm font-medium text-text-primary">
        {value === true ? "بله" : "خیر"}
      </p>
    );
  }
  if (question.questionType === "SINGLE_CHOICE") {
    const option = (question.config.options ?? []).find(
      (item) => item.id === value,
    );
    return (
      <p className="mt-2 text-sm text-text-primary">
        {option?.label ?? String(value)}
      </p>
    );
  }
  if (question.questionType === "MULTIPLE_CHOICE") {
    const selected = Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string")
      : [];
    const labels = (question.config.options ?? [])
      .filter((option) => option.id && selected.includes(option.id))
      .map((option) => option.label);
    return (
      <p className="mt-2 text-sm text-text-primary">
        {labels.length ? labels.join("، ") : "پاسخ ثبت نشده است."}
      </p>
    );
  }
  if (question.questionType === "RATING_SCALE") {
    return (
      <p className="mt-2 text-sm font-bold text-primary">
        امتیاز {toFarsiNumber(String(value))}
      </p>
    );
  }
  return (
    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-text-primary">
      {String(value)}
    </p>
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
      <LoaderCircle className="size-5 animate-spin text-primary" aria-hidden="true" />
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

function updateRatingLevel(
  ratingScale: EvaluationGoalRatingScale,
  index: number,
  patch: Partial<EvaluationGoalRatingScale["levels"][number]>,
) {
  return {
    levels: ratingScale.levels.map((level, currentIndex) =>
      currentIndex === index ? { ...level, ...patch } : level,
    ),
  };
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
