import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { EvaluationAiChatFullscreenHost } from "../components/ai/EvaluationAiChatFullscreenHost";
import {
  patchEvaluationFinalFormResponses,
  postEvaluationAssignmentAiMessage,
  prepareEvaluationFinalForm,
  submitEvaluationFinalForm,
  type EvaluationAssignment,
  type EvaluationAssignmentAiMessagePostResult,
  type EvaluationFinalForm,
  type EvaluationGoal,
} from "./api";
import { EvaluationAssignmentSharedAiChat } from "./EvaluationAssignmentSharedAiChat";
import {
  buildFinalFormRequestMessage,
  evaluationAiConversationKey,
  evaluationAiMessagesKey,
  finalFormKey,
} from "./evaluationAiChatKeys";
import { getEvaluationErrorMessage } from "./evaluationErrorCopy";
import { formatEvaluationAiMessageTime } from "./evaluationAiChatFormat";
import {
  ASSIGNMENT_AI_OUTCOMES,
  isSelfAssessmentAiProviderFailure,
} from "./evaluationAssignmentAiOutcome";
import { EVALUATION_FINAL_FORM_BUTTON_LABEL } from "./evaluationFormBuilderLabels";
import { buildAssignmentPhaseBoundaries } from "./evaluationAssignmentPhaseTimeline";
import { FINAL_EVALUATION_SUPPLEMENTARY_NOTE_QUESTION_ID } from "./evaluationFinalEvaluationConstants";
import {
  invalidateParticipationAfterAssignmentProgress,
  participationWorkbenchQueryKey,
} from "./evaluationParticipationQueryKeys";
import {
  isGoalDerivedFinalFormStrategy,
  usesUnifiedFinalChat,
} from "./evaluationFinalFormPolicy";
import { listLockedGoalsForChat } from "./evaluationGoalContextChat";
import { useEvaluationSelfAssessment } from "./hooks/useEvaluationSelfAssessment";
import { evaluationSelfAssessmentKey } from "./evaluationAiChatKeys";

type Props = {
  companyId: string;
  assignmentId: string;
  assignment: Pick<
    EvaluationAssignment,
    | "relationship"
    | "phases"
    | "phaseTimeline"
    | "evaluatorEmployeeId"
    | "evaluatorExternalContactId"
    | "orgSnapshot"
  >;
  closesAt: string | null;
  finalPhaseOpen: boolean;
  isEvaluator: boolean;
  isEvaluatee: boolean;
  evaluateeDisplayName: string;
  evaluatorDisplayName: string;
  posterRole: "EVALUATEE" | "EVALUATOR" | null;
  posterName: string | null;
  finalForm: EvaluationFinalForm | null | undefined;
  finalFormLoading: boolean;
  resultPublished: boolean;
  lockedGoals: EvaluationGoal[];
  resultInvalidateQueryKey?: readonly unknown[];
};

export function EvaluationAssignmentEndAiSection({
  companyId,
  assignmentId,
  assignment,
  closesAt,
  finalPhaseOpen,
  isEvaluator,
  isEvaluatee,
  evaluateeDisplayName,
  evaluatorDisplayName,
  posterRole,
  posterName,
  finalForm,
  finalFormLoading,
  resultPublished,
  lockedGoals,
  resultInvalidateQueryKey,
}: Props) {
  const queryClient = useQueryClient();
  const assessmentQuery = useEvaluationSelfAssessment(
    companyId,
    assignmentId,
    true,
  );
  const assessment = assessmentQuery.data;
  const [currentTime] = useState(() => Date.now());
  const [finalUiStarted, setFinalUiStarted] = useState(false);
  const [formResponses, setFormResponses] = useState<Record<string, unknown>>({});

  const goalDerived = isGoalDerivedFinalFormStrategy(assignment);
  const boardGoals = useMemo(() => {
    const locked = listLockedGoalsForChat(lockedGoals);
    return locked.length > 0 ? locked : lockedGoals;
  }, [lockedGoals]);

  useEffect(() => {
    if (finalForm?.responses) {
      setFormResponses(finalForm.responses);
    }
  }, [finalForm?.id, finalForm?.responses]);

  const isOverdue =
    Boolean(closesAt) &&
    !Number.isNaN(new Date(closesAt as string).getTime()) &&
    new Date(closesAt as string).getTime() < currentTime;

  const formSubmitted = finalForm?.status === "SUBMITTED";
  const hasPersistedFinalFormQuestions =
    (finalForm?.formSchema?.questions?.length ?? 0) > 0;

  useEffect(() => {
    if (formSubmitted || hasPersistedFinalFormQuestions) {
      setFinalUiStarted(true);
    }
  }, [formSubmitted, hasPersistedFinalFormQuestions]);

  const canViewSubmittedFinalFormInChat =
    formSubmitted && (isEvaluator || isEvaluatee);

  const showInlineGoalFinalForm =
    goalDerived &&
    hasPersistedFinalFormQuestions &&
    (((finalUiStarted || formSubmitted) &&
      !resultPublished &&
      (isEvaluator || formSubmitted)) ||
      canViewSubmittedFinalFormInChat);

  const showInlineTemplateFinalForm =
    !goalDerived &&
    hasPersistedFinalFormQuestions &&
    (((finalUiStarted || formSubmitted) &&
      !resultPublished &&
      (isEvaluator || formSubmitted)) ||
      canViewSubmittedFinalFormInChat);

  const evaluateeSelfAssessmentSubmitted =
    assessment?.displayStatus === "SUBMITTED" ||
    assessment?.displayStatus === "ANALYZED";

  const hasPersistedSelfAssessmentForm =
    Boolean(assessment?.id) &&
    assessment?.displayStatus !== "NOT_STARTED" &&
    (assessment?.formSchema?.questions?.length ?? 0) > 0;

  const showSubmittedSelfAssessmentInChat =
    boardGoals.length > 0 &&
    hasPersistedSelfAssessmentForm &&
    evaluateeSelfAssessmentSubmitted;

  const selfAssessmentMessageTimestamp =
    assessment?.submittedAt ?? assessment?.updatedAt ?? null;

  const canEditFinalForm =
    isEvaluator &&
    finalPhaseOpen &&
    !formSubmitted &&
    !resultPublished &&
    hasPersistedFinalFormQuestions;

  const canPostAi =
    isEvaluator &&
    finalPhaseOpen &&
    !resultPublished &&
    Boolean(posterRole);

  const phaseBoundaries = useMemo(
    () => buildAssignmentPhaseBoundaries(assignment),
    [assignment],
  );

  const startFinalFormMutation = useMutation({
    mutationFn: async (content: string) => {
      if (goalDerived) {
        return postEvaluationAssignmentAiMessage(companyId, assignmentId, {
          content,
        });
      }
      return prepareEvaluationFinalForm(companyId, assignmentId);
    },
    onMutate: () => {
      setFinalUiStarted(true);
    },
    onSuccess: async (result) => {
      setFinalUiStarted(true);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: evaluationAiMessagesKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: evaluationAiConversationKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: finalFormKey(companyId, assignmentId),
        }),
      ]);
      await queryClient.refetchQueries({
        queryKey: finalFormKey(companyId, assignmentId),
      });

      if (goalDerived) {
        const aiResult = result as EvaluationAssignmentAiMessagePostResult;
        if (isSelfAssessmentAiProviderFailure(aiResult)) {
          if (!hasPersistedFinalFormQuestions) {
            setFinalUiStarted(false);
          }
          toast.error(
            "سرویس هوش مصنوعی در آماده‌سازی فرم مشکل داشت؛ جزئیات را در گفتگو ببینید.",
          );
          return;
        }
        if (
          aiResult.outcome === ASSIGNMENT_AI_OUTCOMES.FORM_CREATED ||
          aiResult.aiMessage
        ) {
          toast.success("فرم ارزیابی نهایی در گفتگو آماده شد.");
          return;
        }
        if (!hasPersistedFinalFormQuestions) {
          setFinalUiStarted(false);
        }
        toast.error(
          "آماده‌سازی فرم نهایی کامل نشد؛ دوباره «ارزیابی نهایی» را بزنید.",
        );
        return;
      }

      const preparedForm = result as EvaluationFinalForm;
      if (preparedForm?.id) {
        queryClient.setQueryData(
          finalFormKey(companyId, assignmentId),
          preparedForm,
        );
      }
      if ((preparedForm?.formSchema?.questions?.length ?? 0) > 0) {
        toast.success("فرم ارزیابی نهایی از قالب دوره آماده شد.");
        return;
      }
      if (!hasPersistedFinalFormQuestions) {
        setFinalUiStarted(false);
      }
      toast.error(
        "قالب فرم این روش در دوره تنظیم نشده یا آماده‌سازی انجام نشد.",
      );
    },
    onError: (error) => {
      if (!hasPersistedFinalFormQuestions) {
        setFinalUiStarted(false);
      }
      toast.error(
        getEvaluationErrorMessage(error, "شروع ارزیابی نهایی انجام نشد."),
      );
    },
  });

  const showFinalFormCta =
    isEvaluator &&
    finalPhaseOpen &&
    !resultPublished &&
    !formSubmitted &&
    !finalFormLoading &&
    !hasPersistedFinalFormQuestions &&
    !finalUiStarted &&
    !showInlineGoalFinalForm &&
    !showInlineTemplateFinalForm &&
    !startFinalFormMutation.isPending;

  const patchResponsesMutation = useMutation({
    mutationFn: (responses: Record<string, unknown>) =>
      patchEvaluationFinalFormResponses(companyId, assignmentId, responses),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: finalFormKey(companyId, assignmentId),
      });
    },
  });

  const submitFinalMutation = useMutation({
    mutationFn: () =>
      submitEvaluationFinalForm(companyId, assignmentId, formResponses),
    onSuccess: async () => {
      toast.success(
        "ارزیابی نهایی ارسال شد؛ تحلیل در همین گفتگو نمایش داده می‌شود.",
      );
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: finalFormKey(companyId, assignmentId),
        }),
        queryClient.invalidateQueries({
          queryKey: evaluationAiMessagesKey(companyId, assignmentId),
        }),
        queryClient.refetchQueries({
          queryKey: finalFormKey(companyId, assignmentId),
        }),
        queryClient.refetchQueries({
          queryKey: evaluationAiMessagesKey(companyId, assignmentId),
        }),
        ...(resultInvalidateQueryKey
          ? [queryClient.invalidateQueries({ queryKey: resultInvalidateQueryKey })]
          : []),
        invalidateParticipationAfterAssignmentProgress(
          queryClient,
          companyId,
          assignmentId,
          "finalForm",
        ),
      ]);
    },
    onError: (error) =>
      toast.error(
        getEvaluationErrorMessage(error, "ارسال ارزیابی نهایی انجام نشد."),
      ),
  });

  const patchFormResponses = (next: Record<string, unknown>) => {
    setFormResponses(next);
    if (canEditFinalForm) {
      patchResponsesMutation.mutate(next);
    }
  };

  const composerDisabledReason = !finalPhaseOpen
    ? "مهلت پایان دوره به پایان رسیده است."
    : resultPublished
      ? "نتیجه ارزیابی نهایی منتشر شده است؛ ارسال پیام جدید مجاز نیست."
      : isEvaluatee
        ? "ارزیابی‌شونده در این مرحله فقط تاریخچهٔ گفتگو را مشاهده می‌کند."
        : formSubmitted
          ? "فرم ارسال شده است؛ در صورت خطای تحلیل می‌توانید از گفتگو «تلاش مجدد» کنید."
          : undefined;

  if (!usesUnifiedFinalChat(assignment)) {
    return null;
  }

  return (
    <section className="rounded-xl border border-border/70 bg-surface/90 px-3 py-3 sm:px-4 sm:py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-text-primary">دستیار هوشمند</h2>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            مکمل گزارش — تاریخچهٔ گفتگو، فرم نهایی و پرسش دربارهٔ نتیجه.
          </p>
        </div>
        {closesAt ? (
          <div
            className={`rounded-lg px-2.5 py-1.5 text-[11px] ${
              isOverdue
                ? "bg-danger/10 font-bold text-danger"
                : "bg-background text-text-secondary"
            }`}
          >
            مهلت: {formatEvaluationAiMessageTime(closesAt)}
            {isOverdue ? " — موعد گذشته" : ""}
          </div>
        ) : null}
      </div>

      {isEvaluatee && finalPhaseOpen ? (
        <p className="mt-3 text-xs leading-6 text-text-secondary">
          فرم و تحلیل نهایی توسط ارزیاب انجام می‌شود؛ این بخش برای مرور
          تاریخچه و پرسش است.
        </p>
      ) : null}

      <div className="mt-4">
        <EvaluationAiChatFullscreenHost
          title="دستیار هوشمند"
          workspaceTitle="گفتگو و ارزیابی نهایی"
          description="تاریخچهٔ سه مرحله، ارزیابی نهایی و تحلیل هوش مصنوعی."
          isProcessing={
            startFinalFormMutation.isPending || submitFinalMutation.isPending
          }
        >
          <EvaluationAssignmentSharedAiChat
            companyId={companyId}
            assignmentId={assignmentId}
            canPost={canPostAi}
            posterRole={isEvaluator ? posterRole : null}
            posterName={posterName}
            suppressSelfAssessmentAiForm={
              isEvaluator || isEvaluatee
            }
            freeTextChat={canPostAi}
            composerDisabledReason={composerDisabledReason}
            className="min-h-0 flex-1"
            layoutVariant="fullscreen"
            autoSyncAllPages
            assignmentPhaseBoundaries={phaseBoundaries}
            suppressFinalEvaluationAiForm={
              (goalDerived && showInlineGoalFinalForm) ||
              showInlineTemplateFinalForm
            }
            extraInvalidateQueryKeys={[
              finalFormKey(companyId, assignmentId),
              evaluationSelfAssessmentKey(companyId, assignmentId),
              participationWorkbenchQueryKey(companyId),
              ...(resultInvalidateQueryKey ? [resultInvalidateQueryKey] : []),
            ]}
            selfAssessmentChat={
              showSubmittedSelfAssessmentInChat
                ? {
                    audience: isEvaluator
                      ? ("evaluator" as const)
                      : ("evaluatee" as const),
                    goals: boardGoals,
                    showStartCta: false,
                    showInlineForm: true,
                    onStart: () => {},
                    isStarting: false,
                    fill: {
                      responses: assessment?.responses ?? {},
                      canEdit: false,
                      onRateGoal: () => {},
                      onSupplementaryNoteChange: () => {},
                      onSubmit: () => {},
                      isSubmitting: false,
                    },
                    evaluateeSubmitted: true,
                    authorName: isEvaluator
                      ? evaluateeDisplayName
                      : posterName,
                    submittedAt: selfAssessmentMessageTimestamp,
                  }
                : undefined
            }
            formBuilder={
              showFinalFormCta
                ? {
                    enabled: true,
                    directAction: true,
                    buttonLabel: EVALUATION_FINAL_FORM_BUTTON_LABEL,
                    emptyStateHint: goalDerived
                      ? "اهداف عملکردی قفل‌شده را مرور کنید و سطح عملکرد را برای هر هدف انتخاب کنید."
                      : "قالب ارزیابی دوره در همین گفتگو نمایش داده می‌شود.",
                    isGenerating: startFinalFormMutation.isPending,
                    onGenerate: () => {
                      startFinalFormMutation.mutate(
                        buildFinalFormRequestMessage(),
                      );
                    },
                  }
                : undefined
            }
            templateFinalFormChat={
              showInlineTemplateFinalForm
                ? {
                    formTitle:
                      finalForm?.formSchema?.title ?? "فرم ارزیابی نهایی",
                    questions: finalForm?.formSchema?.questions ?? [],
                    showInlineForm: true,
                    submitted: formSubmitted,
                    authorName: evaluatorDisplayName,
                    submittedAt: finalForm?.submittedAt ?? null,
                    fill: {
                      responses: formResponses,
                      canEdit: canEditFinalForm && isEvaluator,
                      onResponseChange: (questionId, value) => {
                        patchFormResponses({
                          ...formResponses,
                          [questionId]: value,
                        });
                      },
                      onSubmit: () => submitFinalMutation.mutate(),
                      isSubmitting: submitFinalMutation.isPending,
                    },
                  }
                : undefined
            }
            finalEvaluationChat={
              showInlineGoalFinalForm && boardGoals.length > 0
                ? {
                    goals: boardGoals,
                    showInlineForm: true,
                    showCta: false,
                    authorName: evaluatorDisplayName,
                    submittedAt: finalForm?.submittedAt ?? null,
                    evaluateeSubmitted: formSubmitted,
                    fill: {
                      responses: formResponses,
                      canEdit: canEditFinalForm && isEvaluator,
                      onRateGoal: (goalId, levelScore) => {
                        patchFormResponses({
                          ...formResponses,
                          [goalId]: levelScore,
                        });
                      },
                      onSupplementaryNoteChange: (value) => {
                        patchFormResponses({
                          ...formResponses,
                          [FINAL_EVALUATION_SUPPLEMENTARY_NOTE_QUESTION_ID]:
                            value,
                        });
                      },
                      onSubmit: () => submitFinalMutation.mutate(),
                      isSubmitting: submitFinalMutation.isPending,
                    },
                  }
                : undefined
            }
          />
        </EvaluationAiChatFullscreenHost>
      </div>
    </section>
  );
}