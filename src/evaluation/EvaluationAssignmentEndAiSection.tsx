import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Wand2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { EvaluationAiChatFullscreenHost } from "../components/ai/EvaluationAiChatFullscreenHost";
import { EvaluationFormStructurePreview } from "../components/ai/EvaluationFormStructurePreview";
import {
  postEvaluationAssignmentAiMessage,
  type EvaluationFinalForm,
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

type Props = {
  companyId: string;
  assignmentId: string;
  closesAt: string | null;
  finalPhaseOpen: boolean;
  isEvaluator: boolean;
  isEvaluatee: boolean;
  evaluateeDisplayName: string;
  posterRole: "EVALUATEE" | "EVALUATOR" | null;
  posterName: string | null;
  finalForm: EvaluationFinalForm | null | undefined;
  finalFormLoading: boolean;
  resultInvalidateQueryKey?: readonly unknown[];
};

export function EvaluationAssignmentEndAiSection({
  companyId,
  assignmentId,
  closesAt,
  finalPhaseOpen,
  isEvaluator,
  isEvaluatee,
  evaluateeDisplayName,
  posterRole,
  posterName,
  finalForm,
  finalFormLoading,
  resultInvalidateQueryKey,
}: Props) {
  const queryClient = useQueryClient();
  const [currentTime] = useState(() => Date.now());

  const isOverdue =
    Boolean(closesAt) &&
    !Number.isNaN(new Date(closesAt as string).getTime()) &&
    new Date(closesAt as string).getTime() < currentTime;

  const canPostAi =
    finalPhaseOpen &&
    Boolean(posterRole) &&
    ((posterRole === "EVALUATOR" && isEvaluator) ||
      (posterRole === "EVALUATEE" && isEvaluatee));
  const formSubmitted = finalForm?.status === "SUBMITTED";
  const hasPersistedFinalFormQuestions =
    (finalForm?.formSchema?.questions?.length ?? 0) > 0;
  const isFormSubmitter =
    (posterRole === "EVALUATOR" && isEvaluator) ||
    (posterRole === "EVALUATEE" && isEvaluatee);
  const showGeneratePanel =
    isEvaluator &&
    finalPhaseOpen &&
    !formSubmitted &&
    !finalFormLoading &&
    !hasPersistedFinalFormQuestions;

  const startFinalFormMutation = useMutation({
    mutationFn: (content: string) =>
      postEvaluationAssignmentAiMessage(companyId, assignmentId, { content }),
    onSuccess: async (result) => {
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
      const fresh = queryClient.getQueryData<EvaluationFinalForm>(
        finalFormKey(companyId, assignmentId),
      );
      const hasFormInApi =
        (fresh?.formSchema?.questions?.length ?? 0) > 0 ||
        (finalForm?.formSchema?.questions?.length ?? 0) > 0;

      if (isSelfAssessmentAiProviderFailure(result)) {
        toast.error(
          "سرویس هوش مصنوعی فرم نهایی را نساخت؛ جزئیات را در گفتگو ببینید.",
        );
        return;
      }
      if (
        result.outcome === ASSIGNMENT_AI_OUTCOMES.FORM_CREATED ||
        result.aiMessage ||
        hasFormInApi
      ) {
        toast.success("فرم ارزیابی نهایی در گفتگو آماده شد.");
        return;
      }
      toast.error(
        "تولید فرم در گفتگو کامل نشد. دوباره «تولید فرم ارزیابی نهایی در گفتگو» را بزنید.",
      );
    },
    onError: (error) =>
      toast.error(
        getEvaluationErrorMessage(error, "تولید فرم ارزیابی نهایی انجام نشد."),
      ),
  });

  const composerDisabledReason = !finalPhaseOpen
    ? "مهلت پایان دوره به پایان رسیده است."
    : isEvaluatee
      ? "در این مرحله گفتگو و نتیجهٔ منتشرشده برای شما فعال است؛ ارسال فرم فقط توسط ارزیاب انجام می‌شود."
      : undefined;

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-primary">پایان دوره</p>
          <h2 className="mt-2 font-bold text-text-primary">گفتگو و ارزیابی نهایی</h2>
          <p className="mt-1 text-xs leading-5 text-text-secondary">
            تاریخچهٔ گفتگوی دوره، فرم ارزیابی نهایی دربارهٔ{" "}
            <span className="font-semibold text-text-primary">
              {evaluateeDisplayName}
            </span>
            ، و تحلیل پس از ارسال در همین نخ نمایش داده می‌شود.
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
            مهلت: {formatEvaluationAiMessageTime(closesAt)}
            {isOverdue ? " — موعد گذشته" : ""}
          </div>
        ) : null}
      </div>

      {showGeneratePanel ? (
     <></>
      ) : !isEvaluator && finalPhaseOpen ? (
        <p className="mt-4 rounded-xl border border-border bg-background/60 px-3 py-3 text-xs leading-6 text-text-secondary">
          فرم نهایی توسط ارزیاب در این مرحله تهیه و ارسال می‌شود؛ شما
          تاریخچهٔ گفتگو را می‌بینید.
        </p>
      ) : showGeneratePanel === false &&
        isEvaluator &&
        finalPhaseOpen &&
        hasPersistedFinalFormQuestions ? (
        <p className="mt-4 rounded-xl border border-border bg-background/60 px-3 py-3 text-xs leading-6 text-text-secondary">
          فرم ارزیابی نهایی از قبل ساخته شده است. پیش‌نمایش سؤال‌ها را در
          همین صفحه ببینید یا از گفتگو برای تکمیل استفاده کنید.
        </p>
      ) : null}

      {finalForm?.formSchema?.questions?.length ? (
        <div className="mt-4">
          <EvaluationFormStructurePreview
            title={finalForm.formSchema.title}
            description={undefined}
            questions={finalForm.formSchema.questions}
          />
        </div>
      ) : null}

      <div className="mt-5">
        <EvaluationAiChatFullscreenHost
          title="دستیار هوشمند"
          workspaceTitle="گفتگو و ارزیابی نهایی"
          description="تاریخچهٔ گفتگو، تولید فرم نهایی و ادامهٔ مکالمه در محیط تمام‌صفحه."
          isProcessing={startFinalFormMutation.isPending}
        >
          <EvaluationAssignmentSharedAiChat
            companyId={companyId}
            assignmentId={assignmentId}
            canPost={canPostAi}
            posterRole={isEvaluator ? posterRole : null}
            posterName={posterName}
            composerDisabledReason={composerDisabledReason}
            className="min-h-0 flex-1"
            layoutVariant="fullscreen"
            autoSyncAllPages
            extraInvalidateQueryKeys={[
              finalFormKey(companyId, assignmentId),
              ...(resultInvalidateQueryKey ? [resultInvalidateQueryKey] : []),
            ]}
            formBuilder={
              showGeneratePanel && isEvaluator
                ? {
                    enabled: true,
                    directAction: true,
                    buttonLabel: EVALUATION_FINAL_FORM_BUTTON_LABEL,
                    emptyStateHint:
                      "بر اساس اهداف قفل‌شده و خودارزیابی ارسال‌شده، فرم را برای تکمیل توسط شما (ارزیاب) بسازید. می‌توانید ابتدا در گفتگو توضیح دهید.",
                    isGenerating: startFinalFormMutation.isPending,
                    onGenerate: () => {
                      startFinalFormMutation.mutate(
                        buildFinalFormRequestMessage(),
                      );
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