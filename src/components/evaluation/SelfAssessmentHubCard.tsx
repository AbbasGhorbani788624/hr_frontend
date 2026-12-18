import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  LoaderCircle,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router";
import { useMemo, useState } from "react";
import { Textarea } from "../ui/Textarea";
import {
  getEvaluationAssignmentAiConversation,
  listEvaluationAssignmentAiMessages,
  type EvaluationSelfAssessment,
} from "../../evaluation/api";
import {
  evaluationAiConversationKey,
  selfAssessmentFormNoteStorageKey,
} from "../../evaluation/evaluationAiChatKeys";
import {
  formatEvaluationAiMessageTime,
  selfAssessmentStatusLabel,
} from "../../evaluation/evaluationAiChatFormat";
import { flattenAiMessagePages } from "../../evaluation/hooks/useEvaluationAiMessages";

const textAreaClassName =
  "mt-1 min-h-20 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

type Props = {
  companyId: string;
  assignmentId: string;
  isEvaluatee: boolean;
  isEvaluator: boolean;
  areGoalsLocked: boolean;
  isInitialActive: boolean;
  assessment: EvaluationSelfAssessment | null | undefined;
  isAssessmentLoading: boolean;
  isGoalsAgreementLoading?: boolean;
};

export function SelfAssessmentHubCard({
  companyId,
  assignmentId,
  isEvaluatee,
  isEvaluator,
  areGoalsLocked,
  isInitialActive,
  assessment,
  isAssessmentLoading,
  isGoalsAgreementLoading = false,
}: Props) {
  const [optionalNote, setOptionalNote] = useState("");
  const chatBase = `/evaluation/assignments/${encodeURIComponent(assignmentId)}/self-assessment/ai`;

  const conversationQuery = useQuery({
    queryKey: evaluationAiConversationKey(companyId, assignmentId),
    enabled: Boolean(companyId && assignmentId && (isEvaluatee || isEvaluator)),
    queryFn: () =>
      getEvaluationAssignmentAiConversation(companyId, assignmentId),
  });

  const previewMessagesQuery = useQuery({
    queryKey: [
      ...evaluationAiConversationKey(companyId, assignmentId),
      "preview",
    ],
    enabled: Boolean(companyId && assignmentId && (isEvaluatee || isEvaluator)),
    queryFn: async () => {
      const pages: Awaited<
        ReturnType<typeof listEvaluationAssignmentAiMessages>
      >[] = [];
      let cursor: string | undefined;
      let guard = 0;
      do {
        const page = await listEvaluationAssignmentAiMessages(
          companyId,
          assignmentId,
          { limit: 50, cursor },
        );
        pages.push(page);
        cursor = page.nextCursor ?? undefined;
        guard += 1;
      } while (cursor && guard < 8);
      return flattenAiMessagePages(pages);
    },
    staleTime: 30_000,
  });

  const lastMessage = useMemo(() => {
    const items = previewMessagesQuery.data ?? [];
    return items.length ? items[items.length - 1] : null;
  }, [previewMessagesQuery.data]);

  const hasConversationStarted = Boolean(
    lastMessage || (previewMessagesQuery.data?.length ?? 0) > 0,
  );

  const displayStatus =
    assessment?.displayStatus ??
    conversationQuery.data?.selfAssessmentDisplayStatus ??
    "NOT_STARTED";

  const persistNoteAndNavigate = (intent: "start-self-assessment" | "chat") => {
    if (intent === "start-self-assessment" && optionalNote.trim()) {
      sessionStorage.setItem(
        selfAssessmentFormNoteStorageKey(assignmentId),
        optionalNote.trim(),
      );
    }
    const url =
      intent === "start-self-assessment"
        ? `${chatBase}?intent=start-self-assessment`
        : chatBase;
    return url;
  };

  if (!isEvaluatee && !isEvaluator) {
    return null;
  }

  if (!isInitialActive) {
    return null;
  }

  if (isAssessmentLoading || isGoalsAgreementLoading) {
    return (
      <section className="mt-6 flex items-center gap-2 rounded-2xl border border-border bg-surface p-6 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        در حال بارگذاری وضعیت خودارزیابی…
      </section>
    );
  }

  if (isInitialActive && !areGoalsLocked) {
    return (
      <section className="mt-6 rounded-2xl border border-warning/30 bg-warning/5 p-4 text-sm leading-6 text-text-secondary">
        پیش از شروع خودارزیابی یا گفت‌وگو با دستیار، هر دو طرف باید اهداف
        عملکردی را تأیید کنند تا اهداف قفل شوند.
      </section>
    );
  }

  return (
    <section className="mt-6 rounded-2xl border border-primary/20 bg-gradient-to-b from-primary/5 via-surface to-surface p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
          <Sparkles className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-bold text-text-primary">
            خودارزیابی و گفت‌وگو با دستیار هوشمند
          </h2>
          <p className="mt-2 text-xs leading-6 text-text-secondary">
            در این بخش می‌توانید درباره عملکرد، نقاط قوت، چالش‌ها و اهداف با
            دستیار هوشمند گفت‌وگو کنید. همچنین می‌توانید از او بخواهید فرم
            خودارزیابی را برای شما آماده کند. مکالمه برای ارزیاب و ارزیابی‌شونده
            مشترک است.
          </p>
        </div>
      </div>

      <dl className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
        <motionStat label="وضعیت فرم" value={selfAssessmentStatusLabel(displayStatus)} />
        {assessment?.analysisPending ? (
          <motionStat label="تحلیل AI" value="در حال انجام" />
        ) : assessment?.analysis ? (
          <motionStat label="تحلیل AI" value="آماده" />
        ) : null}
        {hasConversationStarted && lastMessage ? (
          <motionStat
            label="آخرین فعالیت"
            value={formatEvaluationAiMessageTime(lastMessage.createdAt)}
          />
        ) : null}
      </dl>

      {hasConversationStarted && lastMessage ? (
        <motionLastPreview message={lastMessage} />
      ) : (
        <p className="mt-3 rounded-xl border border-dashed border-border bg-background/50 px-3 py-2 text-xs text-text-secondary">
          هنوز پیامی در مکالمه ثبت نشده است.
        </p>
      )}

      {isEvaluatee && isInitialActive && areGoalsLocked ? (
        <label className="mt-4 block text-xs font-semibold text-text-secondary">
          یادداشت اختیاری برای تولید فرم
          <Textarea
            value={optionalNote}
            maxLength={4000}
            onChange={(event) => setOptionalNote(event.currentTarget.value)}
            className={textAreaClassName}
            placeholder="زمینه یا موضوعی که باید در خودارزیابی دیده شود."
          />
        </label>
      ) : null}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
        {hasConversationStarted ? (
          <Link
            to={chatBase}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
          >
            <MessageSquare className="size-4" aria-hidden="true" />
            ادامه گفت‌وگو
          </Link>
        ) : null}
        {isEvaluatee && isInitialActive && areGoalsLocked ? (
          <Link
            to={persistNoteAndNavigate("start-self-assessment")}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white"
          >
            <Sparkles className="size-4" aria-hidden="true" />
            شروع خودارزیابی
          </Link>
        ) : null}
        <Link
          to={persistNoteAndNavigate("chat")}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-primary/35 bg-surface px-4 text-sm font-semibold text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          گفت‌وگو با دستیار هوشمند
        </Link>
      </div>

      {isEvaluator && displayStatus === "NOT_STARTED" && !hasConversationStarted ? (
        <p className="mt-3 text-xs leading-5 text-text-secondary">
          پس از شروع ارزیابی‌شونده می‌توانید همان مکالمه را مشاهده و در آن مشارکت
          کنید.
        </p>
      ) : null}
    </section>
  );
}

function motionStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background/60 px-3 py-2">
      <dt className="text-text-secondary">{label}</dt>
      <dd className="mt-0.5 font-semibold text-text-primary">{value}</dd>
    </div>
  );
}

function motionLastPreview({
  message,
}: {
  message: { senderName: string | null; senderRole: string; content: string };
}) {
  return (
    <div className="mt-3 rounded-xl border border-border bg-surface px-3 py-2">
      <p className="text-xs font-semibold text-text-primary">
        آخرین پیام · {message.senderName ?? message.senderRole}
      </p>
      <p className="mt-1 line-clamp-2 text-xs leading-5 text-text-secondary">
        {message.content}
      </p>
    </div>
  );
}