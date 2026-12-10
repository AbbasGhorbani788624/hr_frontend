"use client";

import { useEffect, useRef } from "react";
import type { ChatMessage } from "@/types/message";
import { ChatMessage as ChatMessageRow } from "@/chat/ChatMessage";
import { WelcomeScreen } from "@/chat/WelcomeScreen";
import { LoadingIndicator } from "@/chat/LoadingIndicator";
import type { FormSubmissionHandler } from "../core/forms/types";

type Props = {
  messages: ChatMessage[];
  isLoading: boolean;
  mockMode?: boolean;
  theme: "light" | "dark";
  onRetry: (assistantMessageId: string) => void;
  onFormSubmit?: FormSubmissionHandler;
};

export function ChatConversation({
  messages,
  isLoading,
  mockMode = false,
  theme,
  onRetry,
  onFormSubmit,
}: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const isAtBottom = useRef(true);
  const lastUserMessageId = useRef<string | null>(null);

  useEffect(() => {
    const latestUserMessage = [...messages]
      .reverse()
      .find((message) => message.role === "user");
    const newUserMessage =
      latestUserMessage !== undefined &&
      latestUserMessage.id !== lastUserMessageId.current;
    if (latestUserMessage) {
      lastUserMessageId.current = latestUserMessage.id;
    }
    if (!isAtBottom.current && !newUserMessage) return;

    const viewport = viewportRef.current;
    if (!viewport) return;
    const frameId = window.requestAnimationFrame(() => {
      viewport.scrollTo({
        top: viewport.scrollHeight,
        behavior: newUserMessage ? "smooth" : "auto",
      });
      isAtBottom.current = true;
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [messages, isLoading]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const content = contentRef.current;
    if (!viewport || !content || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => {
      if (isAtBottom.current) viewport.scrollTop = viewport.scrollHeight;
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={viewportRef}
      className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain bg-gradient-to-b from-background via-background to-muted/20"
      onScroll={(event) => {
        const viewport = event.currentTarget;
        isAtBottom.current =
          viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <
          120;
      }}
      aria-label="پیام‌های گفت‌وگو"
    >
      <div
        ref={contentRef}
        className="mx-auto flex min-h-full w-full max-w-7xl flex-col gap-2 px-2 pb-36 pt-5 sm:px-4 sm:pb-40 sm:pt-8"
      >
        {messages.length === 0 && !isLoading ? (
          <WelcomeScreen mockMode={mockMode} />
        ) : (
          <>
            <div role="log" aria-live="polite" aria-label="پیام‌ها">
              {messages
                .filter((message) => message.status !== "pending")
                .map((message) => (
                  <ChatMessageRow
                    key={message.id}
                    message={message}
                    theme={theme}
                    isChatBusy={isLoading}
                    onRetry={onRetry}
                    onFormSubmit={onFormSubmit}
                  />
                ))}
            </div>
            {isLoading ? (
              <div className="px-4 py-2">
                <LoadingIndicator mockMode={mockMode} />
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
