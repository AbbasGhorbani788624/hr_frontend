import { LoaderCircle, Send, Sparkles } from "lucide-react";
import { useCallback, useState } from "react";
import { EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL } from "../../evaluation/evaluationFormBuilderLabels";
import { Button } from "../ui/Button";
import { Textarea } from "../ui/Textarea";

type Props = {
  canPost: boolean;
  isSending: boolean;
  onSend: (content: string) => void;
  disabledReason?: string;
  variant?: "default" | "sticky" | "fullscreen";
  formBuilderOpen?: boolean;
  onToggleFormBuilder?: () => void;
  showFormBuilderButton?: boolean;
  formBuilderPanel?: React.ReactNode;
  formBuilderButtonLabel?: string;
};

export function EvaluationAiMessageComposer({
  canPost,
  isSending,
  onSend,
  disabledReason,
  variant = "default",
  formBuilderOpen = false,
  onToggleFormBuilder,
  showFormBuilderButton = false,
  formBuilderPanel,
  formBuilderButtonLabel = EVALUATION_SELF_ASSESSMENT_FORM_BUTTON_LABEL,
}: Props) {
  const sticky = variant === "sticky" || variant === "fullscreen";
  const fullscreen = variant === "fullscreen";
  const [draft, setDraft] = useState("");

  const submit = useCallback(() => {
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;
    onSend(trimmed);
    setDraft("");
  }, [draft, isSending, onSend]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  if (!canPost && !showFormBuilderButton) {
    return (
      <div
        className={`shrink-0 text-xs leading-6 text-text-secondary ${
          sticky ? "px-1 py-3" : ""
        }`}
      >
        <p
          className={`px-3 py-2.5 ${
            fullscreen
              ? "rounded-2xl border border-border/60 bg-surface/60 backdrop-blur-sm"
              : "rounded-xl bg-background/70"
          }`}
        >
          {disabledReason ??
            "در این مرحله ارسال پیام جدید مجاز نیست؛ تاریخچه برای مشاهده در دسترس است."}
        </p>
      </div>
    );
  }

  if (!canPost && showFormBuilderButton && onToggleFormBuilder) {
    return (
      <div className="relative z-20 shrink-0 space-y-2 pb-2 pt-1">
        {disabledReason ? (
          <p className="rounded-2xl border border-border/60 bg-surface/60 px-3 py-2.5 text-xs leading-6 text-text-secondary backdrop-blur-sm">
            {disabledReason}
          </p>
        ) : null}
        <MotionFormBuilderChip
          label={formBuilderButtonLabel}
          busy={isSending}
          onClick={onToggleFormBuilder}
        />
      </div>
    );
  }

  if (fullscreen) {
    return (
      <div className="relative z-20 shrink-0 pb-2 pt-1">
        {formBuilderPanel}
        {showFormBuilderButton && onToggleFormBuilder && !formBuilderOpen ? (
          <MotionFormBuilderChip
            label={formBuilderButtonLabel}
            busy={isSending}
            onClick={onToggleFormBuilder}
          />
        ) : null}
        <div className="evaluation-immersive-composer-bar evaluation-immersive-composer-bar--plain mx-auto w-full max-w-3xl">
          <textarea
            value={draft}
            maxLength={8000}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={onKeyDown}
            placeholder="پیام خود را بنویسید…"
            aria-label="متن پیام برای دستیار هوشمند"
            rows={1}
            dir="rtl"
          />
          <Button
            type="button"
            disabled={!draft.trim() || isSending}
            onClick={submit}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-primary p-0 text-white shadow-md hover:bg-primary/90 disabled:opacity-40"
            aria-label="ارسال پیام"
          >
            {isSending ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="size-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 flex-col gap-2 ${
        sticky
          ? "border-t border-border/60 bg-surface/95 pt-3 backdrop-blur-sm"
          : "border-t border-border pt-3"
      }`}
    >
      {formBuilderPanel}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        {showFormBuilderButton && onToggleFormBuilder ? (
          <Button
            type="button"
            onClick={onToggleFormBuilder}
            disabled={isSending}
            className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold sm:order-first ${
              formBuilderOpen
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border bg-surface text-text-primary hover:bg-background"
            }`}
          >
            <Sparkles className="size-4" aria-hidden="true" />
            {formBuilderButtonLabel}
          </Button>
        ) : null}
        <Textarea
          value={draft}
          maxLength={8000}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={onKeyDown}
          placeholder="پیام خود را بنویسید…"
          className={`max-h-40 flex-1 resize-none text-sm leading-6 ${
            sticky
              ? "min-h-[52px] rounded-2xl border border-border/80 bg-background/80 px-4 py-3 shadow-sm focus:border-primary/50"
              : "min-h-[80px] rounded-xl border border-border bg-surface"
          }`}
          aria-label="متن پیام برای دستیار هوشمند"
        />
        <Button
          type="button"
          disabled={!draft.trim() || isSending}
          onClick={submit}
          className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white disabled:opacity-50 ${
            sticky ? "h-11 w-full sm:h-11 sm:w-11 sm:px-0" : "h-10 px-4"
          }`}
          aria-label="ارسال پیام"
        >
          {isSending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
          {sticky ? (
            <span className="sm:sr-only">ارسال</span>
          ) : (
            "ارسال"
          )}
        </Button>
      </div>
    </div>
  );
}

function MotionFormBuilderChip({
  label,
  busy,
  onClick,
}: {
  label: string;
  busy: boolean;
  onClick: () => void;
}) {
  return (
    <div className="mb-2 flex justify-center">
      <button
        type="button"
        disabled={busy}
        onClick={onClick}
        className="evaluation-immersive-form-cta text-xs"
      >
        <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
        {label}
      </button>
    </div>
  );
}