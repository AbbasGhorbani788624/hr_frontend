import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "../components/ui/Button";
import { Textarea } from "../components/ui/Textarea";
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

const textAreaClassName =
  "mt-1 min-h-16 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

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
}: Props) {
  const queryClient = useQueryClient();
  const [optionalNote, setOptionalNote] = useState("");
  const [currentTime] = useState(() => Date.now());

  const isOverdue =
    Boolean(closesAt) &&
    !Number.isNaN(new Date(closesAt as string).getTime()) &&
    new Date(closesAt as string).getTime() < currentTime;

  const canPostAi = finalPhaseOpen && Boolean(posterRole) && isEvaluator;
  const formSubmitted = finalForm?.status === "SUBMITTED";
  const showGeneratePanel =
    isEvaluator &&
    finalPhaseOpen &&
    !formSubmitted &&
    !finalFormLoading &&
    !finalForm?.formSchema;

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
      if (result?.providerError || !result?.aiMessage) {
        toast.error(
          "تولید فرم در گفتگو کامل نشد. دلیل را در پیام دستیار ببینید یا دوباره تلاش کنید.",
        );
        return;
      }
      toast.success("فرم ارزیابی نهایی در گفتگو آماده شد.");
    },
    onError: (error) =>
      toast.error(
        getEvaluationErrorMessage(error, "تولید فرم ارزیابی نهایی انجام نشد."),
      ),
  });

  const composerDisabledReason = !finalPhaseOpen
    ? "مهلت پایان دوره به پایان رسیده است."
    : isEvaluatee
      ? "در این مرحله فقط مشاهدهٔ گفتگو و نتیجهٔ منتشرشده برای شما فعال است."
      : undefined;

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-primary">پایان دوره</p>
          <h2 className="mt-1 font-bold text-text-primary">گفتگو و ارزیابی نهایی</h2>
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

      <div className="mt-5 flex max-h-[min(70vh,640px)] min-h-[min(60vh,520px)] flex-col overflow-hidden rounded-xl border border-border/70 bg-background/40">
        <div className="flex min-h-0 flex-1 flex-col p-3 sm:p-4">
          <EvaluationAssignmentSharedAiChat
            companyId={companyId}
            assignmentId={assignmentId}
            canPost={canPostAi}
            posterRole={isEvaluator ? posterRole : null}
            posterName={posterName}
            composerDisabledReason={composerDisabledReason}
            className="min-h-0 flex-1"
            layoutVariant="immersive"
            autoSyncAllPages
            extraInvalidateQueryKeys={[
              finalFormKey(companyId, assignmentId),
            ]}
            betweenTimelineAndComposer={
              showGeneratePanel ? (
                <div className="mb-3 rounded-xl border border-primary/25 bg-gradient-to-b from-primary/5 to-surface p-3 sm:p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
                      <Sparkles className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-text-primary">
                        تولید فرم ارزیابی نهایی در گفتگو
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-text-secondary">
                        فرم بر اساس اهداف عملکردی و معیارهای کمی آغاز دوره
                        ساخته می‌شود؛ شما دربارهٔ ارزیابی‌شونده تکمیل
                        می‌کنید.
                      </p>
                    </div>
                  </div>
                  <label className="mt-3 block text-xs font-semibold text-text-secondary">
                    یادداشت اختیاری
                    <Textarea
                      value={optionalNote}
                      maxLength={4000}
                      onChange={(e) => setOptionalNote(e.currentTarget.value)}
                      className={textAreaClassName}
                      placeholder="موضوعی که باید در فرم نهایی برجسته شود."
                    />
                  </label>
                  <div className="mt-3 flex justify-end">
                    <Button
                      type="button"
                      onClick={() =>
                        startFinalFormMutation.mutate(
                          buildFinalFormRequestMessage(optionalNote),
                        )
                      }
                      disabled={startFinalFormMutation.isPending}
                      className="h-9 rounded-xl bg-primary px-4 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {startFinalFormMutation.isPending ? (
                        <LoaderCircle
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Sparkles className="size-4" aria-hidden="true" />
                      )}
                      تولید فرم در گفتگو
                    </Button>
                  </div>
                </div>
              ) : null
            }
          />
        </div>
      </div>
    </section>
  );
}