import { MessageSquare, Sparkles } from "lucide-react";
import { Button } from "../ui/Button";

type FullscreenChatLauncherProps = {
  onOpen: () => void;
  title?: string;
  description?: string;
  label?: string;
  disabled?: boolean;
  messagePreview?: string;
};

export function FullscreenChatLauncher({
  onOpen,
  title = "دستیار هوشمند",
  description = "گفتگو با هوش مصنوعی در محیط تمام‌صفحه؛ تاریخچهٔ مکالمه حفظ می‌شود.",
  label = "باز کردن دستیار هوشمند",
  disabled = false,
  messagePreview,
}: FullscreenChatLauncherProps) {
  return (
    <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-surface to-surface p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Sparkles className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-text-primary">{title}</h3>
            <p className="mt-1 text-xs leading-6 text-text-secondary">
              {description}
            </p>
            {messagePreview ? (
              <p className="mt-2 line-clamp-2 text-xs text-text-secondary/90">
                {messagePreview}
              </p>
            ) : null}
          </div>
        </div>
        <Button
          type="button"
          disabled={disabled}
          onClick={onOpen}
          className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50 sm:w-auto"
        >
          <MessageSquare className="size-4" aria-hidden="true" />
          {label}
        </Button>
      </div>
    </div>
  );
}