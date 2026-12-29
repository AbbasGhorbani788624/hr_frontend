import { Bot, LoaderCircle, Wand2 } from "lucide-react";
import { EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL } from "../../evaluation/evaluationFormBuilderLabels";
import { EvaluationAiAssistantMascot } from "./EvaluationAiAssistantMascot";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Button } from "../ui/Button";
import type { FormSubmission } from "@/core/forms/types";
import type { EvaluationAssignmentAiMessage } from "../../evaluation/api";
import type { AssignmentAiPosterRole } from "../../evaluation/evaluationAssignmentAiFormOwnership";
import { EvaluationAiChatMessageBubble } from "./EvaluationAiChatMessageBubble";
import { EvaluationAiChatProviderError } from "./EvaluationAiChatProviderError";
import { isFinalEvaluationAnalysisAiMessage } from "../../evaluation/evaluationFinalEvaluationTimeline";
import { isSelfAssessmentAnalysisAiMessage } from "../../evaluation/evaluationSelfAssessmentTimeline";
import {
  phaseForMessageCreatedAt,
  type PhaseBoundary,
} from "../../evaluation/evaluationAssignmentPhaseTimeline";

const SCROLL_TOP_LOAD_THRESHOLD = 72;

export type EvaluationChatTimelineAnchor =
  | "self_assessment_analysis"
  | "final_evaluation_analysis";

export type EvaluationChatTimelineInlineInsert = {
  key: string;
  content: ReactNode;
  /** قبل از اولین پیام تحلیل هم‌نوع؛ اگر نبود در انتهای لیست */
  before?: EvaluationChatTimelineAnchor;
  /** بلافاصله بعد از اولین پیام تحلیل هم‌نوع */
  after?: EvaluationChatTimelineAnchor;
};

function matchesInlineInsertAnchor(
  message: EvaluationAssignmentAiMessage,
  anchor: EvaluationChatTimelineAnchor,
): boolean {
  if (anchor === "self_assessment_analysis") {
    return isSelfAssessmentAnalysisAiMessage(message);
  }
  return isFinalEvaluationAnalysisAiMessage(message);
}

type Props = {
  messages: EvaluationAssignmentAiMessage[];
  optimisticMessages?: EvaluationAssignmentAiMessage[];
  isLoading: boolean;
  isFetchingMore: boolean;
  hasMorePages: boolean;
  isAwaitingAi: boolean;
  onLoadMore: () => void;
  autoSyncPages?: boolean;
  variant?: "default" | "immersive" | "fullscreen";
  isChatBusy?: boolean;
  posterRole?: AssignmentAiPosterRole | null;
  onFormSubmitReply?: (
    replyToAiMessageId: string,
    submission: FormSubmission,
  ) => Promise<boolean>;
  providerErrorHumanMessageId?: string | null;
  onRetryProviderError?: (humanMessageId: string) => void;
  onRetryFinalAnalysis?: (aiMessageId: string) => void;
  showFormBuilderCta?: boolean;
  onFormBuilderCta?: () => void;
  formBuilderBusy?: boolean;
  formBuilderCtaLabel?: string;
  formBuilderEmptyHint?: string;
  awaitingStatusLabel?: string;
  suppressSelfAssessmentAiForm?: boolean;
  suppressFinalEvaluationAiForm?: boolean;
  assignmentPhaseBoundaries?: PhaseBoundary[];
  /** محتوای خودارزیابی داخل همان اسکرول پیام‌ها */
  inlineAfterMessages?: ReactNode;
  /** کارت‌های inline (خودارزیابی، ارزیابی نهایی، …) داخل همان اسکرول پیام‌ها */
  inlineTimelineInserts?: EvaluationChatTimelineInlineInsert[];
  /** empty state در workspace جدا نمایش داده می‌شود */
  suppressEmptyState?: boolean;
  selfAssessmentStartCta?: {
    visible: boolean;
    label: string;
    busy: boolean;
    onStart: () => void;
    hint?: string;
  };
};

export function EvaluationAiMessageTimeline({
  messages,
  optimisticMessages = [],
  isLoading,
  isFetchingMore,
  hasMorePages,
  isAwaitingAi,
  onLoadMore,
  autoSyncPages = false,
  variant = "default",
  isChatBusy = false,
  posterRole = null,
  onFormSubmitReply,
  providerErrorHumanMessageId = null,
  onRetryProviderError,
  onRetryFinalAnalysis,
  showFormBuilderCta = false,
  onFormBuilderCta,
  formBuilderBusy = false,
  formBuilderCtaLabel = EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL,
  formBuilderEmptyHint,
  awaitingStatusLabel,
  suppressSelfAssessmentAiForm = false,
  suppressFinalEvaluationAiForm = false,
  assignmentPhaseBoundaries = [],
  inlineAfterMessages = null,
  inlineTimelineInserts = [],
  suppressEmptyState = false,
  selfAssessmentStartCta,
}: Props) {
  const immersive = variant === "immersive" || variant === "fullscreen";
  const fullscreen = variant === "fullscreen";
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [stickToBottom, setStickToBottom] = useState(true);
  const prevScrollHeightRef = useRef(0);
  const prevLengthRef = useRef(0);
  const loadingOlderRef = useRef(false);

  const merged = useMemo(
    () => [...messages, ...optimisticMessages],
    [messages, optimisticMessages],
  );

  useEffect(() => {
    if (!autoSyncPages || !hasMorePages || isFetchingMore) return;
    onLoadMore();
  }, [autoSyncPages, hasMorePages, isFetchingMore, onLoadMore]);

  const showLoadOlder = hasMorePages && !autoSyncPages;

  const loadOlder = useCallback(() => {
    if (isFetchingMore || loadingOlderRef.current) return;
    const el = scrollRef.current;
    if (el) prevScrollHeightRef.current = el.scrollHeight;
    loadingOlderRef.current = true;
    onLoadMore();
  }, [isFetchingMore, onLoadMore]);

  useEffect(() => {
    if (!isFetchingMore) {
      loadingOlderRef.current = false;
    }
  }, [isFetchingMore]);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
  const grew = merged.length > prevLengthRef.current;
    if (grew && stickToBottom) {
      el.scrollTop = el.scrollHeight;
    } else if (prevScrollHeightRef.current > 0) {
      const delta = el.scrollHeight - prevScrollHeightRef.current;
      el.scrollTop += delta;
      prevScrollHeightRef.current = 0;
    }
    prevLengthRef.current = merged.length;
  }, [merged.length, stickToBottom, isAwaitingAi, providerErrorHumanMessageId]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    setStickToBottom(nearBottom);
    if (
      el.scrollTop < SCROLL_TOP_LOAD_THRESHOLD &&
      showLoadOlder &&
      !isFetchingMore &&
      !loadingOlderRef.current
    ) {
      loadOlder();
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {showLoadOlder ? (
        <MotionButtonLoadOlder
          isFetching={isFetchingMore}
          onClick={loadOlder}
        />
      ) : null}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className={`min-h-0 flex-1 basis-0 overflow-y-auto overscroll-contain scrollbar-hide ${
          fullscreen
            ? "space-y-4 px-3 py-3 sm:px-6"
            : immersive
              ? "space-y-3 bg-transparent p-1 sm:p-2"
              : "space-y-3 rounded-xl border border-border bg-background/40 p-3"
        }`}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
      >
        {isLoading && merged.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-text-secondary">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            در حال بارگذاری پیام‌ها…
          </div>
        ) : null}
        {!suppressEmptyState &&
        !isLoading &&
        merged.length === 0 &&
        !inlineAfterMessages &&
        inlineTimelineInserts.length === 0 ? (
          fullscreen ? (
            <div className="flex min-h-[min(52vh,28rem)] flex-col items-center justify-center px-2 py-6 text-center">
              {selfAssessmentStartCta?.visible ? (
                <>
                  {selfAssessmentStartCta.hint ? (
                    <p className="max-w-md text-xs leading-6 text-text-secondary">
                      {selfAssessmentStartCta.hint}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    disabled={selfAssessmentStartCta.busy}
                    onClick={selfAssessmentStartCta.onStart}
                    className="evaluation-immersive-form-cta mt-5"
                  >
                    {selfAssessmentStartCta.busy ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : null}
                    {selfAssessmentStartCta.label}
                  </button>
                </>
              ) : (
                <>
              <EvaluationAiAssistantMascot />
              {showFormBuilderCta && formBuilderEmptyHint ? (
                <p className="mt-4 max-w-lg text-xs leading-6 text-text-secondary">
                  {formBuilderEmptyHint}
                </p>
              ) : showFormBuilderCta ? (
                <p className="mt-4 max-w-lg text-xs leading-6 text-text-secondary">
                  برای ساخت فرم و نمایش معیارها، دکمهٔ خودارزیابی را بزنید.
                </p>
              ) : null}
              {showFormBuilderCta && onFormBuilderCta ? (
                <button
                  type="button"
                  disabled={formBuilderBusy}
                  onClick={onFormBuilderCta}
                  className="evaluation-immersive-form-cta mt-5"
                >
                  {formBuilderBusy ? (
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Wand2 className="size-4 text-primary" aria-hidden="true" />
                  )}
                  {formBuilderCtaLabel}
                </button>
              ) : null}
                </>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-4 py-10 text-center sm:py-14">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Bot className="size-6" aria-hidden="true" />
              </span>
              <p className="mt-4 text-sm font-semibold text-text-primary">
                گفت‌وگوی ارزیابی شما
              </p>
              <p className="mt-2 max-w-md text-xs leading-6 text-text-secondary">
                درباره عملکرد، اهداف و خودارزیابی با دستیار هوشمند صحبت کنید.
              </p>
            </div>
          )
        ) : null}
        <EvaluationAiMessageList
          merged={merged}
          messages={messages}
          isChatBusy={isChatBusy}
          posterRole={posterRole}
          onFormSubmitReply={onFormSubmitReply}
          onRetryProviderError={onRetryProviderError}
          onRetryFinalAnalysis={onRetryFinalAnalysis}
          providerErrorHumanMessageId={providerErrorHumanMessageId}
          suppressSelfAssessmentAiForm={suppressSelfAssessmentAiForm}
          suppressFinalEvaluationAiForm={suppressFinalEvaluationAiForm}
          assignmentPhaseBoundaries={assignmentPhaseBoundaries}
          inlineTimelineInserts={inlineTimelineInserts}
          stackedLayout={fullscreen}
        />
        {selfAssessmentStartCta?.visible && merged.length > 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            {selfAssessmentStartCta.hint ? (
              <p className="max-w-md text-xs leading-6 text-text-secondary">
                {selfAssessmentStartCta.hint}
              </p>
            ) : null}
            <button
              type="button"
              disabled={selfAssessmentStartCta.busy}
              onClick={selfAssessmentStartCta.onStart}
              className="evaluation-immersive-form-cta mt-4"
            >
              {selfAssessmentStartCta.busy ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : null}
              {selfAssessmentStartCta.label}
            </button>
          </div>
        ) : null}
        {optimisticMessages.some((m) => m.senderRole !== "AI") && isAwaitingAi ? (
          <div className="flex w-full justify-end py-1" aria-busy="true">
            <div className="inline-flex w-fit max-w-[min(42rem,92%)] items-center gap-2 text-xs leading-5 text-text-secondary">
              <LoaderCircle
                className="size-4 shrink-0 animate-spin text-primary"
                aria-hidden="true"
              />
              <span>
                {awaitingStatusLabel ?? "دستیار در حال آماده‌سازی پاسخ است…"}
              </span>
            </div>
          </div>
        ) : null}
        {inlineAfterMessages}
        {!isLoading &&
        merged.length > 0 &&
        showFormBuilderCta &&
        onFormBuilderCta ? (
          <div className="mt-4 flex justify-center px-1 pb-2">
            <button
              type="button"
              disabled={formBuilderBusy}
              onClick={onFormBuilderCta}
              className="evaluation-immersive-form-cta flex w-full max-w-lg justify-center"
            >
              {formBuilderBusy ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Wand2 className="size-4 text-primary" aria-hidden="true" />
              )}
              {formBuilderCtaLabel}
            </button>
          </div>
        ) : null}
      </div>
      {hasMorePages && autoSyncPages && isFetchingMore ? (
        <p className="mt-2 text-center text-xs text-text-secondary">
          در حال همگام‌سازی تاریخچه…
        </p>
      ) : null}
    </div>
  );
}

function EvaluationAiMessageList({
  merged,
  messages,
  isChatBusy,
  posterRole,
  onFormSubmitReply,
  onRetryProviderError,
  onRetryFinalAnalysis,
  providerErrorHumanMessageId,
  suppressSelfAssessmentAiForm,
  suppressFinalEvaluationAiForm,
  assignmentPhaseBoundaries = [],
  inlineTimelineInserts = [],
  stackedLayout = false,
}: {
  merged: EvaluationAssignmentAiMessage[];
  messages: EvaluationAssignmentAiMessage[];
  isChatBusy?: boolean;
  posterRole?: AssignmentAiPosterRole | null;
  onFormSubmitReply?: (
    replyToAiMessageId: string,
    submission: FormSubmission,
  ) => Promise<boolean>;
  onRetryProviderError?: (humanMessageId: string) => void;
  onRetryFinalAnalysis?: (aiMessageId: string) => void;
  providerErrorHumanMessageId?: string | null;
  suppressSelfAssessmentAiForm?: boolean;
  suppressFinalEvaluationAiForm?: boolean;
  assignmentPhaseBoundaries?: PhaseBoundary[];
  inlineTimelineInserts?: EvaluationChatTimelineInlineInsert[];
  /** تمام‌صفحه: پیام‌ها زیر هم و تمام‌عرض، بدون چپ/راست مثل چت */
  stackedLayout?: boolean;
}) {
  const nodes: ReactNode[] = [];
  const insertedInlineKeys = new Set<string>();

  const wrapInlineInsert = (insert: EvaluationChatTimelineInlineInsert) => (
    <div
      key={`inline-${insert.key}`}
      className="w-full py-1"
      data-evaluation-timeline-block={insert.key}
    >
      <div className="mx-auto w-full max-w-6xl">{insert.content}</div>
    </div>
  );

  let lastPhaseLabel: string | null = null;

  for (const message of merged) {
    const messagePhase = phaseForMessageCreatedAt(
      assignmentPhaseBoundaries,
      message.createdAt,
    );
    if (messagePhase) {
      const boundary = assignmentPhaseBoundaries.find(
        (b) => b.phase === messagePhase,
      );
      const label = boundary?.label ?? messagePhase;
      if (label !== lastPhaseLabel) {
        lastPhaseLabel = label;
        nodes.push(
          <div
            key={`phase-${messagePhase}-${message.id}`}
            className="flex w-full justify-center py-2"
          >
            <span className="rounded-full border border-border bg-surface/80 px-3 py-1 text-[11px] font-semibold text-text-secondary">
              {label}
            </span>
          </div>,
        );
      }
    }

    for (const insert of inlineTimelineInserts) {
      if (insertedInlineKeys.has(insert.key)) {
        continue;
      }
      if (insert.before && matchesInlineInsertAnchor(message, insert.before)) {
        nodes.push(wrapInlineInsert(insert));
        insertedInlineKeys.add(insert.key);
      }
    }
    nodes.push(
      <MotionFragment
        key={message.id}
        message={message}
        allMessages={merged}
        isChatBusy={isChatBusy}
        posterRole={posterRole}
        onFormSubmitReply={onFormSubmitReply}
        onRetryHumanMessage={onRetryProviderError}
        onRetryFinalAnalysis={onRetryFinalAnalysis}
        providerErrorHumanMessageId={providerErrorHumanMessageId}
        showEphemeralProviderError={
          Boolean(providerErrorHumanMessageId) &&
          message.id === providerErrorHumanMessageId &&
          !messages.some(
            (stored) =>
              stored.humanMessageId === providerErrorHumanMessageId &&
              stored.senderRole === "AI",
          )
        }
        onRetryEphemeral={() => {
          if (providerErrorHumanMessageId && onRetryProviderError) {
            onRetryProviderError(providerErrorHumanMessageId);
          }
        }}
        suppressSelfAssessmentAiForm={suppressSelfAssessmentAiForm}
        suppressFinalEvaluationAiForm={suppressFinalEvaluationAiForm}
        stackedLayout={stackedLayout}
      />,
    );

    for (const insert of inlineTimelineInserts) {
      if (insertedInlineKeys.has(insert.key)) {
        continue;
      }
      if (insert.after && matchesInlineInsertAnchor(message, insert.after)) {
        nodes.push(wrapInlineInsert(insert));
        insertedInlineKeys.add(insert.key);
      }
    }
  }

  for (const insert of inlineTimelineInserts) {
    if (!insertedInlineKeys.has(insert.key) && insert.before) {
      nodes.push(wrapInlineInsert(insert));
      insertedInlineKeys.add(insert.key);
    }
  }

  return <>{nodes}</>;
}

function MotionFragment({
  message,
  allMessages,
  isChatBusy,
  posterRole,
  onFormSubmitReply,
  onRetryHumanMessage,
  onRetryFinalAnalysis,
  showEphemeralProviderError,
  onRetryEphemeral,
  suppressSelfAssessmentAiForm,
  suppressFinalEvaluationAiForm = false,
  stackedLayout = false,
}: {
  message: EvaluationAssignmentAiMessage;
  allMessages: EvaluationAssignmentAiMessage[];
  isChatBusy?: boolean;
  posterRole?: AssignmentAiPosterRole | null;
  onFormSubmitReply?: (
    replyToAiMessageId: string,
    submission: FormSubmission,
  ) => Promise<boolean>;
  onRetryHumanMessage?: (humanMessageId: string) => void;
  onRetryFinalAnalysis?: (aiMessageId: string) => void;
  providerErrorHumanMessageId?: string | null;
  showEphemeralProviderError: boolean;
  onRetryEphemeral: () => void;
  suppressSelfAssessmentAiForm?: boolean;
  suppressFinalEvaluationAiForm?: boolean;
  stackedLayout?: boolean;
}) {
  const ephemeralContextLine =
    showEphemeralProviderError &&
    (message.senderRole === "EVALUATEE" || message.senderRole === "EVALUATOR")
      ? `این خطا در پاسخ به پیام ${
          message.senderRole === "EVALUATEE" ? "ارزیابی‌شونده" : "ارزیاب"
        }${message.senderName ? ` (${message.senderName})` : ""} رخ داد.`
      : null;
  const allowEphemeralRetry =
    showEphemeralProviderError &&
    posterRole != null &&
    message.senderRole === posterRole;

  const bubble = (
    <EvaluationAiChatMessageBubble
      message={message}
      allMessages={allMessages}
      isChatBusy={isChatBusy}
      posterRole={posterRole}
      onFormSubmitReply={onFormSubmitReply}
      onRetryHumanMessage={onRetryHumanMessage}
      onRetryFinalAnalysis={onRetryFinalAnalysis}
      suppressSelfAssessmentAiForm={suppressSelfAssessmentAiForm}
      suppressFinalEvaluationAiForm={suppressFinalEvaluationAiForm}
    />
  );

  return (
    <>
      {stackedLayout ? (
        <div className="w-full py-1">
          <div className="mx-auto w-full max-w-6xl">{bubble}</div>
        </div>
      ) : (
        <div
          className={`flex w-full ${
            message.senderRole === "EVALUATEE" ||
            message.senderRole === "EVALUATOR"
              ? "justify-start"
              : "justify-end"
          }`}
        >
          <div className="w-full max-w-[min(42rem,92%)]">{bubble}</div>
        </div>
      )}
      {showEphemeralProviderError ? (
        <div
          className={
            stackedLayout ? "mx-auto w-full max-w-6xl py-1" : undefined
          }
        >
          <EvaluationAiChatProviderError
            isChatBusy={isChatBusy}
            contextLine={
              ephemeralContextLine ??
              (message.senderRole === "EVALUATEE" ||
              message.senderRole === "EVALUATOR"
                ? `این خطا در پاسخ به پیام ${
                    message.senderRole === "EVALUATEE"
                      ? "ارزیابی‌شونده"
                      : "ارزیاب"
                  }${message.senderName ? ` (${message.senderName})` : ""} رخ داد.`
                : null)
            }
            onRetry={allowEphemeralRetry ? onRetryEphemeral : undefined}
          />
        </div>
      ) : null}
    </>
  );
}

function MotionButtonLoadOlder({
  isFetching,
  onClick,
}: {
  isFetching: boolean;
  onClick: () => void;
}) {
  return (
    <div className="mb-2 flex justify-center">
      <Button
        type="button"
        onClick={onClick}
        disabled={isFetching}
        className="h-9 rounded-full border border-border bg-surface px-4 text-xs font-semibold text-text-primary disabled:opacity-50"
      >
        {isFetching ? (
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
        ) : null}
        بارگذاری پیام‌های قدیمی‌تر
      </Button>
    </div>
  );
}