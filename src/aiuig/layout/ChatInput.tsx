"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { Send, Sparkles, Square } from "lucide-react";
import { AiChatFormBuilderPanel } from "../../components/ai/AiChatFormBuilderPanel";
import { AI_STUDIO_FORM_BUILDER_BUTTON_LABEL } from "../../evaluation/evaluationFormBuilderLabels";
import { Button } from "@/ui/button";
import { Textarea } from "@/ui/textarea";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
  isLoading?: boolean;
  onCancel?: () => void;
  showFormBuilderToggle?: boolean;
  formBuilderOpen?: boolean;
  onToggleFormBuilder?: () => void;
  formBuilderPrompt?: string;
  onFormBuilderPromptChange?: (value: string) => void;
  onFormBuilderGenerate?: () => void;
  formBuilderButtonLabel?: string;
};

export function ChatInput({
  value,
  onChange,
  onSend,
  disabled,
  isLoading = false,
  onCancel,
  showFormBuilderToggle = false,
  formBuilderOpen = false,
  onToggleFormBuilder,
  formBuilderPrompt = "",
  onFormBuilderPromptChange,
  onFormBuilderGenerate,
  formBuilderButtonLabel = AI_STUDIO_FORM_BUILDER_BUTTON_LABEL,
}: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const composerControlPx = 36;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = `${composerControlPx}px`;
    const height = Math.min(
      Math.max(textarea.scrollHeight, composerControlPx),
      144,
    );
    textarea.style.height = `${height}px`;
    textarea.style.overflowY = textarea.scrollHeight > 144 ? "auto" : "hidden";
  }, [value]);

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape" && isLoading && onCancel) {
      event.preventDefault();
      onCancel();
      return;
    }
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (!disabled && value.trim()) {
        onSend();
      }
    }
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-background via-background/95 to-transparent px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-10 sm:px-6 sm:pb-5">
      <div className="pointer-events-auto mx-auto flex w-full max-w-3xl flex-col gap-2">
        {showFormBuilderToggle ? (
          <AiChatFormBuilderPanel
            open={formBuilderOpen}
            onClose={() => onToggleFormBuilder?.()}
            prompt={formBuilderPrompt}
            onPromptChange={(next) => onFormBuilderPromptChange?.(next)}
            onGenerate={() => onFormBuilderGenerate?.()}
            isGenerating={isLoading}
          />
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          {showFormBuilderToggle && onToggleFormBuilder ? (
            <Button
              type="button"
              variant="secondary"
              className="h-9 shrink-0 rounded-xl px-3 text-xs font-semibold"
              onClick={onToggleFormBuilder}
            >
              <Sparkles className="size-4" aria-hidden="true" />
              {formBuilderButtonLabel}
            </Button>
          ) : null}
        </div>
        <div className="chat-composer-bar flex min-w-0 gap-1.5 rounded-[1.75rem] border border-border/80 bg-card/95 p-1.5 shadow-lg shadow-black/10 backdrop-blur transition-colors focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10">
          <Textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="پیام خود را بنویسید…"
            disabled={disabled}
            dir="rtl"
            rows={1}
            style={{ height: composerControlPx, minHeight: composerControlPx }}
            className="max-h-36 min-h-9 min-w-0 flex-1 resize-none overflow-y-hidden rounded-full border-0 bg-transparent px-3 py-1.5 text-sm leading-6 text-start shadow-none focus-visible:ring-0"
            aria-label="متن پیام"
          />
          <div className="chat-composer-action flex shrink-0 items-center justify-center">
            {isLoading ? (
              <Button
                type="button"
                size="icon"
                variant="destructive"
                className="chat-composer-cancel size-9 shrink-0 rounded-xl"
                onClick={onCancel}
                aria-label="توقف تولید پاسخ"
                title="توقف تولید پاسخ"
              >
                <Square className="size-4" />
              </Button>
            ) : (
              <Button
                type="button"
                size="icon"
                className="chat-composer-send size-9 shrink-0 rounded-xl"
                disabled={disabled || !value.trim()}
                onClick={onSend}
                aria-label="ارسال پیام"
              >
                <Send className="size-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
