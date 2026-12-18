import { LoaderCircle, Send } from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "../ui/Button";
import { Textarea } from "../ui/Textarea";

type Props = {
  canPost: boolean;
  isSending: boolean;
  onSend: (content: string) => void;
  disabledReason?: string;
  variant?: "default" | "sticky";
};

export function EvaluationAiMessageComposer({
  canPost,
  isSending,
  onSend,
  disabledReason,
  variant = "default",
}: Props) {
  const sticky = variant === "sticky";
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

  if (!canPost) {
    return (
      <div
        className={`shrink-0 text-xs leading-6 text-text-secondary ${
          sticky
            ? "border-t border-border/60 bg-surface/95 px-1 py-3 backdrop-blur-sm"
            : ""
        }`}
      >
        <p className="rounded-xl bg-background/70 px-3 py-2.5">
          {disabledReason ??
            "در این مرحله ارسال پیام جدید مجاز نیست؛ تاریخچه برای مشاهده در دسترس است."}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 flex-col gap-2 sm:flex-row sm:items-end ${
        sticky
          ? " border-border/60 pt-3 backdrop-blur-sm"
          : "border-t border-border pt-3"
      }`}
    >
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
  );
}