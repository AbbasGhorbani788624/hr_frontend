import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "../auth/auth-context";
import { EvaluationAssignmentSharedAiChat } from "../evaluation/EvaluationAssignmentSharedAiChat";
import { SelfAssessmentAnalysisArtifact } from "../components/evaluation/SelfAssessmentAnalysisArtifact";
import { SelfAssessmentFormArtifact } from "../components/evaluation/SelfAssessmentFormArtifact";
import {
  getEvaluationAssignment,
  getEvaluationAssignmentAiConversation,
  getEvaluationSelfAssessment,
  patchEvaluationSelfAssessmentResponses,
  postEvaluationAssignmentAiMessage,
  retryEvaluationSelfAssessmentAnalysis,
  submitEvaluationSelfAssessment,
  type EvaluationSelfAssessment,
} from "../evaluation/api";
import {
  buildSelfAssessmentFormRequestMessage,
  evaluationAiConversationKey,
  evaluationSelfAssessmentKey,
  selfAssessmentFormNoteStorageKey,
  selfAssessmentIntentStorageKey,
} from "../evaluation/evaluationAiChatKeys";
import { getEvaluationErrorMessage } from "../evaluation/evaluationErrorCopy";
import { isInitialPhaseEditable } from "../evaluation/evaluationAssignmentInitialPhase";
import { evaluationPhaseLabel } from "../evaluation/evaluationParticipationDisplay";

export function EvaluationSelfAssessmentAiPage() {
  const { assignmentId = "" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const companyId = user?.employee?.companyId ?? "";
  const employeeId = user?.employee?.id ?? "";
  const queryClient = useQueryClient();
  const intentStartedRef = useRef(false);
  const [responses, setResponses] = useState<Record<string, unknown>>({});

  const assignmentQuery = useQuery({
    queryKey: ["evaluation", companyId, "assignments", assignmentId],
    enabled: Boolean(companyId && assignmentId),
    queryFn: () => getEvaluationAssignment(companyId, assignmentId),
  });

  const conversationQuery = useQuery({
    queryKey: evaluationAiConversationKey(companyId, assignmentId),
    enabled: Boolean(companyId && assignmentId),
    queryFn: () =>
      getEvaluationAssignmentAiConversation(companyId, assignmentId),
  });

  const assessmentQuery = useQuery({
    queryKey: evaluationSelfAssessmentKey(companyId, assignmentId),
    enabled: Boolean(companyId && assignmentId),
    queryFn: () => getEvaluationSelfAssessment(companyId, assignmentId),
  });

  const assessment = assessmentQuery.data;
  const assignment = assignmentQuery.data;

  useEffect(() => {
    if (assessment?.responses) {
      setResponses((current) => ({ ...assessment.responses, ...current }));
    }
  }, [assessment?.id, assessment?.responses]);

  const participant = useMemo(() => {
    if (!assignment || !employeeId) {
      return {
        isEvaluatee: false,
        isEvaluator: false,
        posterRole: null as "EVALUATEE" | "EVALUATOR" | null,
        posterName: null as string | null,
      };
    }
    const isEvaluatee = assignment.evaluateeEmployeeId === employeeId;
    const isEvaluator = assignment.evaluatorEmployeeId === employeeId;
    const participants = conversationQuery.data?.participants;
    let posterRole: "EVALUATEE" | "EVALUATOR" | null = null;
    let posterName: string | null = null;
    if (isEvaluatee) {
      posterRole = "EVALUATEE";
      posterName = participants?.evaluatee?.name ?? null;
    } else if (isEvaluator) {
      posterRole = "EVALUATOR";
      posterName = participants?.evaluator?.name ?? null;
    }
    return { isEvaluatee, isEvaluator, posterRole, posterName };
  }, [assignment, conversationQuery.data?.participants, employeeId]);

  const initialPhaseOpen = assignment
    ? isInitialPhaseEditable(assignment)
    : false;

  const canPost =
    Boolean(assignment) &&
    initialPhaseOpen &&
    (participant.isEvaluatee || participant.isEvaluator);

  const canEditForm =
    participant.isEvaluatee && canPost && assessment?.displayStatus === "DRAFT";

  const intentMutation = useMutation({
    mutationFn: (content: string) =>
      postEvaluationAssignmentAiMessage(companyId, assignmentId, { content }),
    onSuccess: async () => {
      sessionStorage.setItem(
        selfAssessmentIntentStorageKey(assignmentId),
        "1",
      );
      setSearchParams({}, { replace: true });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: evaluationAiConversationKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: evaluationSelfAssessmentKey(companyId, assignmentId),
        }),
      ]);
      toast.success("درخواست تولید فرم در مکالمه ثبت شد.");
    },
    onError: (error) =>
      toast.error(
        getEvaluationErrorMessage(error, "شروع خودارزیابی انجام نشد."),
      ),
  });

  useEffect(() => {
    if (intentStartedRef.current) return;
    if (searchParams.get("intent") !== "start-self-assessment") return;
    if (!participant.isEvaluatee || !canPost) {
      setSearchParams({}, { replace: true });
      return;
    }
    if (sessionStorage.getItem(selfAssessmentIntentStorageKey(assignmentId))) {
      setSearchParams({}, { replace: true });
      intentStartedRef.current = true;
      return;
    }
    if (intentMutation.isPending) return;
    intentStartedRef.current = true;
    const note = sessionStorage.getItem(
      selfAssessmentFormNoteStorageKey(assignmentId),
    );
    if (note) {
      sessionStorage.removeItem(selfAssessmentFormNoteStorageKey(assignmentId));
    }
    intentMutation.mutate(buildSelfAssessmentFormRequestMessage(note ?? undefined));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- mutate once on entry
  }, [
    assignmentId,
    canPost,
    participant.isEvaluatee,
    searchParams.get("intent"),
  ]);

  const saveMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      patchEvaluationSelfAssessmentResponses(companyId, assignmentId, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(
        evaluationSelfAssessmentKey(companyId, assignmentId),
        data,
      );
      toast.success("پیش‌نویس ذخیره شد.");
    },
    onError: (error) =>
      toast.error(getEvaluationErrorMessage(error, "ذخیرهٔ پیش‌نویس انجام نشد.")),
  });

  const submitMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      submitEvaluationSelfAssessment(companyId, assignmentId, payload),
    onSuccess: async (data) => {
      queryClient.setQueryData(
        evaluationSelfAssessmentKey(companyId, assignmentId),
        data,
      );
      await queryClient.invalidateQueries({
        queryKey: ["evaluation", companyId, "participation-workbench"],
      });
      toast.success("خودارزیابی ارسال شد. تحلیل هوش مصنوعی در حال انجام است.");
    },
    onError: (error) =>
      toast.error(getEvaluationErrorMessage(error, "ارسال خودارزیابی انجام نشد.")),
  });

  const retryAnalysisMutation = useMutation({
    mutationFn: () =>
      retryEvaluationSelfAssessmentAnalysis(companyId, assignmentId),
    onSuccess: (data) => {
      queryClient.setQueryData(
        evaluationSelfAssessmentKey(companyId, assignmentId),
        data,
      );
    },
    onError: (error) =>
      toast.error(getEvaluationErrorMessage(error, "تحلیل مجدد انجام نشد.")),
  });

  const composerDisabledReason =
    assignment?.status !== "ACTIVE"
      ? "این تخصیص فعال نیست."
      : !initialPhaseOpen
        ? "مهلت مرحله اولیه به پایان رسیده است؛ تاریخچه قابل مشاهده است."
        : !participant.posterRole
          ? "فقط ارزیاب و ارزیابی‌شونده می‌توانند پیام ارسال کنند."
          : undefined;

  const roleLabel = participant.isEvaluatee
    ? "ارزیابی‌شونده"
    : participant.isEvaluator
      ? "ارزیاب"
      : "ناظر";

  const evaluateeName =
    conversationQuery.data?.participants.evaluatee.name ?? "—";
  const evaluatorName =
    conversationQuery.data?.participants.evaluator?.name ?? "—";

  const phaseBadge = evaluationPhaseLabel(assignment?.currentPhase);

  if (
    assignmentQuery.isLoading ||
    conversationQuery.isLoading ||
    assessmentQuery.isLoading
  ) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        در حال بارگذاری دستیار هوشمند…
      </div>
    );
  }

  return (
    <div
      className="mx-auto flex h-[min(100dvh-7rem,880px)] min-h-[520px] w-full max-w-6xl flex-col gap-0 overflow-hidden rounded-2xl border border-border/70 bg-surface/95 shadow-sm"
      dir="rtl"
    >
      <header className="shrink-0 border-b border-border/60 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link
            to="/evaluation/participation"
            className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary hover:text-primary"
          >
            <ArrowRight className="size-3.5" aria-hidden="true" />
            کارتابل
          </Link>
          <h1 className="text-base font-bold text-text-primary sm:text-lg">
            دستیار هوشمند ارزیابی
          </h1>
          <span className="hidden h-4 w-px bg-border sm:inline-block" aria-hidden />
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
            <span>
              ارزیابی‌شونده:{" "}
              <span className="font-medium text-text-primary">{evaluateeName}</span>
            </span>
            <span className="hidden sm:inline" aria-hidden>
              ·
            </span>
            <span>
              ارزیاب:{" "}
              <span className="font-medium text-text-primary">{evaluatorName}</span>
            </span>
            <span className="hidden sm:inline" aria-hidden>
              ·
            </span>
            <span>
              نقش شما:{" "}
              <span className="font-medium text-teal-600 dark:text-teal-400">
                {roleLabel}
              </span>
            </span>
          </div>
          <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
            {phaseBadge}
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-0 lg:flex-row">
        <section className="flex min-h-0 min-w-0 flex-1 flex-col px-3 pb-3 pt-2 sm:px-4">
          <EvaluationAssignmentSharedAiChat
            companyId={companyId}
            assignmentId={assignmentId}
            canPost={canPost}
            posterRole={participant.posterRole}
            posterName={participant.posterName}
            composerDisabledReason={composerDisabledReason}
            className="min-h-0 flex-1"
            layoutVariant="immersive"
          />
        </section>

        <aside className="flex max-h-[38vh] shrink-0 flex-col gap-3 overflow-y-auto border-t border-border/60 bg-background/30 p-3 lg:max-h-none lg:w-[min(100%,340px)] lg:border-s lg:border-t-0 lg:p-4">
          {assessment && assessment.displayStatus !== "NOT_STARTED" ? (
            <SelfAssessmentFormArtifact
              assessment={assessment as EvaluationSelfAssessment}
              isEvaluator={participant.isEvaluator}
              canEditForm={Boolean(canEditForm)}
              responses={responses}
              onResponseChange={(questionId, value) =>
                setResponses((current) => ({ ...current, [questionId]: value }))
              }
              onSave={() => saveMutation.mutate(responses)}
              onSubmit={() => submitMutation.mutate(responses)}
              isSaving={saveMutation.isPending}
              isSubmitting={submitMutation.isPending}
            />
          ) : intentMutation.isPending ? (
            <p className="text-xs text-text-secondary">
              در حال تولید فرم خودارزیابی…
            </p>
          ) : null}
          <SelfAssessmentAnalysisArtifact
            assessment={assessment}
            onRetry={() => retryAnalysisMutation.mutate()}
            isRetrying={retryAnalysisMutation.isPending}
          />
        </aside>
      </div>
    </div>
  );
}