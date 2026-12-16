"use client";

import { lazy, Suspense, type ReactNode } from "react";
import { Copy, RotateCcw } from "lucide-react";
import { Button } from "@/ui/button";
import type { ChatMessage as ChatMessageType } from "@/types/message";
import { blocksToPlainText } from "@/core/utils/format-content";
import { useClipboard } from "@/core/utils/use-clipboard";
import type { GenerativeUIThemeConfig } from "@/core/theme/types";
import { cn } from "@/lib/utils/cn";
import { canRetryAssistantMessage } from "@/lib/chat-retry";
import { USER_CANCELLED_MESSAGE } from "@/lib/chat-cancellation";
import type { FormSubmissionHandler } from "../core/forms/types";

const AIResponseRenderer = lazy(() =>
  import("@/core/renderer/AIResponseRenderer").then((module) => ({
    default: module.AIResponseRenderer,
  }))
);

const appBlockColors: NonNullable<GenerativeUIThemeConfig["light"]> = {
  background: "var(--app-background)",
  foreground: "var(--app-text-primary)",
  surface: "var(--app-surface)",
  surfaceForeground: "var(--app-text-primary)",
  muted: "var(--app-sidebar)",
  mutedForeground: "var(--app-text-secondary)",
  border: "var(--app-border)",
  input: "var(--app-border)",
  ring: "var(--app-primary)",
  primary: "var(--app-primary)",
  primaryForeground: "var(--app-surface)",
  secondary: "var(--app-sidebar)",
  secondaryForeground: "var(--app-text-primary)",
  accent: "var(--app-sidebar)",
  accentForeground: "var(--app-text-primary)",
  destructive: "var(--app-danger)",
  destructiveForeground: "var(--app-surface)",
  warning: "var(--app-warning)",
  warningForeground: "var(--app-text-primary)",
  warningSurface: "color-mix(in srgb, var(--app-warning) 14%, var(--app-surface))",
  warningBorder: "var(--app-warning)",
  success: "var(--app-success)",
  successForeground: "var(--app-text-primary)",
  successSurface: "color-mix(in srgb, var(--app-success) 14%, var(--app-surface))",
  error: "var(--app-danger)",
  errorForeground: "var(--app-danger)",
  errorSurface: "color-mix(in srgb, var(--app-danger) 14%, var(--app-surface))",
  chart1: "var(--app-primary)",
  chart2: "var(--app-success)",
  chart3: "var(--app-danger)",
  chart4: "var(--app-warning)",
  code: "color-mix(in srgb, var(--app-sidebar) 60%, var(--app-surface))",
};

const chatGenerativeTheme: GenerativeUIThemeConfig = {
  light: appBlockColors,
  dark: {
    ...appBlockColors,
    primaryForeground: "var(--app-background)",
    destructiveForeground: "var(--app-background)",
  },
  typography: { fontFamily: "inherit" },
};

type Props = {
  message: ChatMessageType;
  theme: "light" | "dark";
  isChatBusy?: boolean;
  onRetry?: (messageId: string) => void;
  onFormSubmit?: FormSubmissionHandler;
};

type MessageActionButtonProps = {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
};

function MessageActionButton({
  label,
  onClick,
  disabled,
  children,
}: MessageActionButtonProps) {
  return (
    <div className="group/action relative">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={cn(
          "size-8 rounded-lg text-muted-foreground transition-colors",
          "hover:bg-muted/80 hover:text-foreground",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          "disabled:pointer-events-none disabled:opacity-40",
        )}
      >
        {children}
      </Button>
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium",
          "bg-foreground text-background shadow-md",
          "opacity-0 transition-opacity group-hover/action:opacity-100 group-focus-within/action:opacity-100",
        )}
      >
        {label}
      </span>
    </div>
  );
}

export function ChatMessage({
  message,
  theme,
  isChatBusy = false,
  onRetry,
  onFormSubmit,
}: Props) {
  const isUser = message.role === "user";
  const isError = !isUser && message.status === "error";
  const { status: copyStatus, copy } = useClipboard("ai-studio");

  async function copyMessage() {
    await copy(blocksToPlainText(message.content.blocks));
  }

  const canCopy =
    !isUser &&
    message.content.blocks.length > 0 &&
    (message.status === "complete" ||
      message.status === "cancelled" ||
      message.status === "interrupted" ||
      message.status === "error");
  const showRetry =
    !isUser && canRetryAssistantMessage(message, isChatBusy) && Boolean(onRetry);
  const showActionBar =
    !isUser && message.status !== "pending" && (canCopy || showRetry);

  return (
    <div
      dir="rtl"
      className={cn(
        "group/message flex min-w-0 w-full px-4 py-1.5 sm:px-6",
        isUser ? "justify-start" : "justify-end",
      )}
    >
      <div
        className={cn(
          "min-w-0 break-words text-right [overflow-wrap:anywhere]",
          isUser
            ? "chat-message-user max-w-[min(100%,38rem)] rounded-2xl rounded-tr-lg px-4 py-2.5"
            : isError
              ? "w-full max-w-[min(100%,48rem)]"
              : "chat-message-assistant w-full max-w-[min(100%,48rem)] rounded-2xl px-1 py-2 sm:px-2",
        )}
      >
        {isUser ? (
          message.content.blocks.map((block, index) =>
            block.type === "text" ? (
              <p
                key={`user-text-${index}`}
                dir="auto"
                className="whitespace-pre-wrap text-sm"
              >
                {block.content}
              </p>
            ) : null,
          )
        ) : message.status === "pending" ? null : (
          <div dir="auto" className="min-w-0">
            {message.status === "error" ? (
              <p role="alert" className="text-sm text-destructive">
                {message.errorMessage ?? "پاسخ با خطا روبه‌رو شد."}
              </p>
            ) : null}
            {message.status === "cancelled" ? (
              <p role="status" className="mb-2 text-sm text-muted-foreground">
                {message.errorMessage ?? USER_CANCELLED_MESSAGE}
              </p>
            ) : null}
            {message.status === "interrupted" ? (
              <p role="status" className="mb-2 text-sm text-muted-foreground">
                {message.errorMessage ??
                  "پاسخ پیش از تکمیل قطع شد و به‌طور خودکار بازیابی نمی‌شود."}
              </p>
            ) : null}
            {message.content.blocks.length > 0 ||
            (message.status !== "error" &&
              message.status !== "cancelled" &&
              message.status !== "interrupted") ? (
              <Suspense
                fallback={
                  <p className="text-sm text-muted-foreground">
                    در حال بارگذاری پاسخ…
                  </p>
                }
              >
                <AIResponseRenderer
                  response={message.content}
                  mode={theme}
                  theme={chatGenerativeTheme}
                  formContext={{
                    ...(onFormSubmit ? { onFormSubmit } : {}),
                    isChatBusy,
                  }}
                />
              </Suspense>
            ) : null}
          </div>
        )}

        {showActionBar ? (
          <div
            className={cn(
              "mt-1.5 flex items-center gap-0.5 transition-opacity duration-150",
              "opacity-100 max-sm:opacity-100 sm:opacity-0",
              "sm:group-hover/message:opacity-100 sm:group-focus-within/message:opacity-100",
            )}
          >
            {canCopy ? (
              <MessageActionButton
                label={
                  copyStatus === "success" ? "کپی شد" : "کپی پاسخ"
                }
                onClick={() => void copyMessage()}
              >
                <Copy className="size-4" strokeWidth={1.75} />
              </MessageActionButton>
            ) : null}
            {showRetry && onRetry ? (
              <MessageActionButton
                label="تلاش دوباره"
                disabled={isChatBusy}
                onClick={() => onRetry(message.id)}
              >
                <RotateCcw className="size-4" strokeWidth={1.75} />
              </MessageActionButton>
            ) : null}
          </div>
        ) : null}
        {copyStatus === "success" ? (
          <span role="status" className="sr-only">
            کپی شد
          </span>
        ) : copyStatus === "error" ? (
          <span role="status" className="sr-only">
            کپی انجام نشد؛ دسترسی Clipboard در مرورگر در دسترس نیست.
          </span>
        ) : null}
      </div>
    </div>
  );
}
