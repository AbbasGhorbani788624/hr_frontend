import { LoaderCircle, Sparkles, X } from "lucide-react";
import { Button } from "../ui/Button";
import { Textarea } from "../ui/Textarea";

const textareaClassName =
  "mt-2 min-h-[9rem] w-full resize-y rounded-xl border border-border bg-background px-3 py-3 text-sm leading-6 text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

type AiChatFormBuilderPanelProps = {
  open: boolean;
  onClose: () => void;
  prompt: string;
  onPromptChange: (value: string) => void;
  onGenerate: () => void;
  isGenerating: boolean;
  title?: string;
  description?: string;
  placeholder?: string;
  generateLabel?: string;
};

export function AiChatFormBuilderPanel({
  open,
  onClose,
  prompt,
  onPromptChange,
  onGenerate,
  isGenerating,
  title = "تولید فرم با هوش مصنوعی",
  description = "موضوع و نیازمندی‌های فرم موردنظرت را توضیح بده تا هوش مصنوعی ساختار پیشنهادی آن را ایجاد کند.",
  placeholder = "مثلاً فرمی برای ارزیابی عملکرد کارکنان طراحی کن که شامل ارزیابی کیفیت کار، مسئولیت‌پذیری، همکاری تیمی و میزان تحقق اهداف باشد…",
  generateLabel = "تولید فرم",
}: AiChatFormBuilderPanelProps) {
  if (!open) {
    return null;
  }

  const canGenerate = Boolean(prompt.trim()) && !isGenerating;

  return (
    <section
      className="mb-3 shrink-0 rounded-2xl border border-primary/30 bg-surface/90 p-4 shadow-lg shadow-primary/5 backdrop-blur-md"
      aria-label={title}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-text-primary">{title}</h2>
            <p className="mt-1 text-xs leading-6 text-text-secondary">
              {description}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border text-text-secondary hover:bg-background"
          aria-label="بستن پنل تولید فرم"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <label className="mt-4 block text-xs font-semibold text-text-secondary">
        توضیحات فرم
        <Textarea
          value={prompt}
          maxLength={4000}
          onChange={(event) => onPromptChange(event.currentTarget.value)}
          className={textareaClassName}
          placeholder={placeholder}
          disabled={isGenerating}
        />
      </label>
      <div className="mt-3 flex justify-end">
        <Button
          type="button"
          disabled={!canGenerate}
          onClick={onGenerate}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {isGenerating ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="size-4" aria-hidden="true" />
          )}
          {isGenerating ? "در حال تولید…" : generateLabel}
        </Button>
      </div>
    </section>
  );
}