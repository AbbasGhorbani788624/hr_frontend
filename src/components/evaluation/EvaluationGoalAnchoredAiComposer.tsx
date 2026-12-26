import { LoaderCircle, Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "../ui/Button";

type SendInput = {
  content: string;
  goalChatContext: {
    goalId: string;
    criterionKind: "SUCCESS" | "LEVEL";
    levelScore?: number;
  };
};

type Props = {
  canPost: boolean;
  isSending: boolean;
  selectedGoalId: string;
  onSend: (input: SendInput) => void;
  disabledReason?: string;
  goalChatBlockedReason?: string;
  variant?: "sticky" | "fullscreen";
};

export function EvaluationGoalAnchoredAiComposer({
  canPost,
  isSending,
  selectedGoalId,
  onSend,
  disabledReason,
  goalChatBlockedReason,
  variant = "fullscreen",
}: Props) {
  const [draft, setDraft] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fullscreen = variant === "fullscreen";

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, []);

  useEffect(() => {
    resizeTextarea();
  }, [draft, resizeTextarea]);

  const blocked = Boolean(goalChatBlockedReason);
  const trimmed = draft.trim();
  const canSend =
    canPost &&
    !isSending &&
    !blocked &&
    Boolean(selectedGoalId) &&
    trimmed.length >= 2;

  const handleSubmit = () => {
    if (!canSend || !selectedGoalId) return;
    onSend({
      content: trimmed,
      goalChatContext: {
        goalId: selectedGoalId,
        criterionKind: "SUCCESS",
      },
    });
    setDraft("");
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  if (!canPost) {
    return (
      <div className="shrink-0 px-2 pb-2 pt-1">
        <p className="rounded-xl border border-border/60 bg-surface/60 px-3 py-2.5 text-xs leading-6 text-text-secondary">
          {disabledReason ??
            "در این مرحله ارسال پیام جدید مجاز نیست؛ تاریخچه برای مشاهده در دسترس است."}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`shrink-0  px-3 py-2 ${
        fullscreen ? "pb-[max(0.5rem,env(safe-area-inset-bottom))]" : ""
      }`}
      dir="rtl"
    >
      {goalChatBlockedReason ? (
        <p
          className="mb-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-xs leading-6 text-text-secondary"
          role="status"
        >
          {goalChatBlockedReason}
        </p>
      ) : null}
      {disabledReason ? (
        <p className="mb-2 text-xs text-text-secondary">{disabledReason}</p>
      ) : null}
      <div className="evaluation-immersive-composer-bar evaluation-immersive-composer-bar--plain mx-auto w-full max-w-3xl">
        <textarea
          ref={textareaRef}
          value={draft}
          maxLength={8000}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={onKeyDown}
          disabled={isSending || blocked}
          placeholder="پیام خود را بنویسید..."
          aria-label="متن پیام برای دستیار هوشمند"
          rows={1}
        />
        <Button
          type="button"
          disabled={!canSend}
          onClick={handleSubmit}
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-primary p-0 text-white shadow-md hover:bg-primary/90 disabled:opacity-40"
          aria-label="ارسال پیام"
        >
          {isSending ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
        </Button>
      </div>
      {!selectedGoalId && !blocked ? (
        <p className="mt-1.5 px-1 text-[11px] text-text-secondary">
          برای ارسال، از پنل اهداف یک هدف انتخاب کنید.
        </p>
      ) : null}
    </div>
  );
}