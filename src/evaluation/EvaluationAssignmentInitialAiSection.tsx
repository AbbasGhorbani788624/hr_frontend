import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { SelfAssessmentAnalysisArtifact } from "../components/evaluation/SelfAssessmentAnalysisArtifact";
import { SelfAssessmentFormArtifact } from "../components/evaluation/SelfAssessmentFormArtifact";
import { Textarea } from "../components/ui/Textarea";
import { Button } from "../components/ui/Button";
import {
  postEvaluationAssignmentAiMessage,
  retryEvaluationSelfAssessmentAnalysis,
  submitEvaluationSelfAssessment,
} from "./api";
import { EvaluationAssignmentSharedAiChat } from "./EvaluationAssignmentSharedAiChat";
import {
  buildSelfAssessmentFormRequestMessage,
  evaluationAiConversationKey,
  evaluationAiMessagesKey,
  selfAssessmentFormNoteStorageKey,
  selfAssessmentIntentStorageKey,
} from "./evaluationAiChatKeys";
import { getEvaluationErrorMessage } from "./evaluationErrorCopy";
import {
  patchEvaluationSelfAssessmentCache,
  useEvaluationSelfAssessment,
} from "./hooks/useEvaluationSelfAssessment";
import { formatEvaluationAiMessageTime } from "./evaluationAiChatFormat";
import { evaluationSelfAssessmentKey } from "./evaluationAiChatKeys";
import "@/ai-studio.css";

const textAreaClassName =
  "mt-1 min-h-16 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

type Props = {
  companyId: string;
  assignmentId: string;
  closesAt: string | null;
  initialPhaseOpen: boolean;
  goalsAgreed: boolean;
  goalsAgreementLoading: boolean;
  isEvaluatee: boolean;
  isEvaluator: boolean;
  posterRole: "EVALUATEE" | "EVALUATOR" | null;
  posterName: string | null;
  composerDisabledReason?: string;
};

export function EvaluationAssignmentInitialAiSection({
  companyId,
  assignmentId,
  closesAt,
  initialPhaseOpen,
  goalsAgreed,
  goalsAgreementLoading,
  isEvaluatee,
  isEvaluator,
  posterRole,
  posterName,
  composerDisabledReason,
}: Props) {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const intentStartedRef = useRef(false);
  const [responses, setResponses] = useState<Record<string, unknown>>({});
  const [optionalNote, setOptionalNote] = useState("");
  const [currentTime] = useState(() => Date.now());

  const assessmentQuery = useEvaluationSelfAssessment(
    companyId,
    assignmentId,
    goalsAgreed,
  );
  const assessment = assessmentQuery.data;

  useEffect(() => {
    setResponses(assessment?.responses ?? {});
  }, [assessment?.id, assessment?.updatedAt]);

  const canPostAi = initialPhaseOpen && Boolean(posterRole);
  const canEditForm =
    isEvaluatee &&
    initialPhaseOpen &&
    assessment?.displayStatus === "DRAFT";

  const startFormMutation = useMutation({
    mutationFn: (content: string) =>
      postEvaluationAssignmentAiMessage(companyId, assignmentId, { content }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: evaluationAiMessagesKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: evaluationAiConversationKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: evaluationSelfAssessmentKey(companyId, assignmentId),
        }),
      ]);
      await queryClient.refetchQueries({
        queryKey: evaluationSelfAssessmentKey(companyId, assignmentId),
      });
      toast.success("درخواست تولید فرم در مکالمه ثبت شد.");
    },
    onError: (error) =>
      toast.error(
        getEvaluationErrorMessage(error, "شروع خودارزیابی انجام نشد."),
      ),
  });

  const submitMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      submitEvaluationSelfAssessment(companyId, assignmentId, payload),
    onSuccess: async (data) => {
      patchEvaluationSelfAssessmentCache(
        queryClient,
        companyId,
        assignmentId,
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
      patchEvaluationSelfAssessmentCache(
        queryClient,
        companyId,
        assignmentId,
        data,
      );
    },
    onError: (error) =>
      toast.error(getEvaluationErrorMessage(error, "تحلیل مجدد انجام نشد.")),
  });

  const handleStartSelfAssessment = useCallback(() => {
    if (!isEvaluatee || !canPostAi || startFormMutation.isPending) return;
    startFormMutation.mutate(
      buildSelfAssessmentFormRequestMessage(optionalNote.trim() || undefined),
    );
  }, [canPostAi, isEvaluatee, optionalNote, startFormMutation]);

  useEffect(() => {
    if (intentStartedRef.current) return;
    if (searchParams.get("intent") !== "start-self-assessment") return;
    if (!isEvaluatee || !canPostAi || !goalsAgreed) {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        next.delete("intent");
        return next;
      }, { replace: true });
      return;
    }
    if (sessionStorage.getItem(selfAssessmentIntentStorageKey(assignmentId))) {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        next.delete("intent");
        return next;
      }, { replace: true });
      intentStartedRef.current = true;
      return;
    }
    if (startFormMutation.isPending) return;
    intentStartedRef.current = true;
    const note = sessionStorage.getItem(
      selfAssessmentFormNoteStorageKey(assignmentId),
    );
    if (note) {
      sessionStorage.removeItem(selfAssessmentFormNoteStorageKey(assignmentId));
      setOptionalNote(note);
    }
    startFormMutation.mutate(
      buildSelfAssessmentFormRequestMessage(note?.trim() || undefined),
    );
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete("intent");
      return next;
    }, { replace: true });
  // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when landing with intent
  }, [
    assignmentId,
    canPostAi,
    goalsAgreed,
    isEvaluatee,
    searchParams.get("intent"),
  ]);

  if (!isEvaluatee && !isEvaluator) {
    return null;
  }

  if (!initialPhaseOpen && !goalsAgreed) {
    return null;
  }

  if (goalsAgreementLoading || assessmentQuery.isLoading) {
    return (
      <section className="mt-6 flex items-center gap-2 rounded-2xl border border-border bg-surface p-6 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        در حال بارگذاری گفتگو و خودارزیابی…
      </section>
    );
  }

  if (!goalsAgreed) {
    return (
      <section className="mt-6 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm leading-6 text-text-secondary">
        پیش از شروع خودارزیابی یا گفت‌وگو با دستیار، هر دو طرف باید اهداف
        عملکردی را تأیید کنند تا اهداف قفل شوند.
      </section>
    );
  }

  const isOverdue =
    Boolean(closesAt) &&
    !Number.isNaN(new Date(closesAt as string).getTime()) &&
    new Date(closesAt as string).getTime() < currentTime;

  const hasPersistedForm =
    Boolean(assessment?.id) &&
    assessment?.displayStatus !== "NOT_STARTED" &&
    (assessment?.formSchema?.questions?.length ?? 0) > 0;

  const showFormPanel = hasPersistedForm;

  const showStartSelfAssessment =
    isEvaluatee &&
    canPostAi &&
    assessment?.displayStatus === "NOT_STARTED" &&
    !startFormMutation.isPending;

  return (
    <section className="mt-6 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-primary">فاز آغاز دوره</p>
          <h2 className="mt-1 font-bold text-text-primary">
            خودارزیابی و گفت‌وگو با دستیار
          </h2>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            ارزیاب و ارزیابی‌شونده در یک نخ مشترک گفتگو می‌کنند؛ فرم خودارزیابی
            در همین صفحه، زیر پیام‌ها نمایش داده می‌شود.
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
            مهلت فاز: {formatEvaluationAiMessageTime(closesAt as string)}
            {isOverdue ? " — موعد گذشته است" : ""}
          </div>
        ) : null}
      </div>

      {showStartSelfAssessment ? (
        <div className="mt-4 rounded-xl border border-dashed border-primary/30 bg-primary/5 p-3 sm:p-4">
          <p className="text-xs leading-6 text-text-secondary">
            برای تولید فرم خودارزیابی بر اساس اهداف قفل‌شده، دکمه زیر را بزنید
            یا در چت با دستیار گفتگو کنید.
          </p>
          <label className="mt-3 block text-xs font-semibold text-text-secondary">
            یادداشت اختیاری برای تولید فرم
            <Textarea
              value={optionalNote}
              maxLength={4000}
              onChange={(event) => setOptionalNote(event.currentTarget.value)}
              className={textAreaClassName}
              placeholder="زمینه یا موضوعی که باید در خودارزیابی دیده شود."
            />
          </label>
          <div className="mt-3 flex justify-end">
            <Button
              type="button"
              onClick={handleStartSelfAssessment}
              disabled={startFormMutation.isPending}
              className="h-10 gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
            >
              {startFormMutation.isPending ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              شروع خودارزیابی
            </Button>
          </div>
        </div>
      ) : null}

      {startFormMutation.isPending ? (
        <p className="mt-3 text-xs text-text-secondary">
          در حال تولید فرم خودارزیابی…
        </p>
      ) : null}

      {assessmentQuery.isError ? (
        <p className="mt-4 rounded-xl border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">
          {getEvaluationErrorMessage(
            assessmentQuery.error,
            "بارگذاری فرم خودارزیابی انجام نشد.",
          )}
          <button
            type="button"
            className="mr-2 font-semibold underline"
            onClick={() => void assessmentQuery.refetch()}
          >
            تلاش دوباره
          </button>
        </p>
      ) : null}

      {showFormPanel && assessment ? (
        <div className="mt-4 rounded-xl border border-primary/25 bg-surface/90 p-2 sm:p-3">
          <SelfAssessmentFormArtifact
            assessment={assessment}
            isEvaluator={isEvaluator}
            canEditForm={Boolean(canEditForm)}
            responses={responses}
            onResponseChange={(questionId, value) =>
              setResponses((current) => ({ ...current, [questionId]: value }))
            }
            onSubmit={() => submitMutation.mutate(responses)}
            isSubmitting={submitMutation.isPending}
            initiallyExpanded
          />
        </div>
      ) : null}

      {assessment &&
      assessment.displayStatus !== "NOT_STARTED" &&
      !showFormPanel ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-warning/30 bg-warning/5 px-3 py-2 text-xs text-text-secondary">
          <span>فرم خودارزیابی در سرور ثبت شده اما بارگذاری آن کامل نشد.</span>
          <button
            type="button"
            className="font-semibold text-primary underline"
            onClick={() => void assessmentQuery.refetch()}
          >
            بارگذاری مجدد
          </button>
        </div>
      ) : null}

      {assessment && assessment.displayStatus !== "NOT_STARTED" ? (
        <div className="mt-3">
          <SelfAssessmentAnalysisArtifact
            assessment={assessment}
            onRetry={() => retryAnalysisMutation.mutate()}
            isRetrying={retryAnalysisMutation.isPending}
          />
        </div>
      ) : null}

      <div className="mt-5 flex max-h-[min(56vh,520px)] min-h-[min(40vh,360px)] flex-col overflow-hidden rounded-xl border border-border/70 bg-background/40">
        {!initialPhaseOpen && !canPostAi ? (
          <p className="shrink-0 border-b border-border/60 bg-danger/5 px-4 py-2 text-xs leading-5 text-danger">
            مهلت مرحله اولیه به پایان رسیده است؛ ارسال پیام جدید ممکن نیست.
          </p>
        ) : null}
        <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
          <EvaluationAssignmentSharedAiChat
            companyId={companyId}
            assignmentId={assignmentId}
            canPost={canPostAi}
            posterRole={posterRole}
            posterName={posterName}
            composerDisabledReason={
              composerDisabledReason ??
              (!initialPhaseOpen
                ? "مهلت مرحله اولیه به پایان رسیده است؛ می‌توانید تاریخچه را مرور کنید."
                : undefined)
            }
            className="min-h-0 flex-1"
            layoutVariant="immersive"
          />
        </div>
      </div>
    </section>
  );
}