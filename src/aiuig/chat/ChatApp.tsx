"use client";

import "../ai-studio.css";
import { useEffect, useState } from "react";
import { isMockChatMode } from "@/lib/config/chat-mode";
import { useAuth } from "../../auth/auth-context";
import { ChatHeader } from "@/layout/ChatHeader";
import { ChatInput } from "@/layout/ChatInput";
import { ChatSidebar } from "@/layout/ChatSidebar";
import { ChatConversation } from "@/chat/ChatConversation";
import {
  useChatSession,
  type UseChatSessionOptions,
} from "@/chat/use-chat-session";
import type { FormSubmission } from "../core/forms/types";

export type ChatAppProps = {
  title?: string;
  conversationId?: string | null;
  storageScope?: string | null;
  lockConversation?: boolean;
  hideSidebarNewChat?: boolean;
};

export function ChatApp(props: ChatAppProps = {}) {
  const { user } = useAuth();
  const sessionKey = [
    user?.id ?? "anonymous",
    props.storageScope ?? "",
    props.conversationId ?? "",
  ].join(":");
  return (
    <ChatAppSession
      key={sessionKey}
      ownerId={user?.id ?? null}
      title={props.title}
      conversationId={props.conversationId}
      storageScope={props.storageScope}
      lockConversation={props.lockConversation}
      hideSidebarNewChat={props.hideSidebarNewChat}
    />
  );
}

function ChatAppSession({
  ownerId,
  title = "گفت‌وگو با هوش مصنوعی",
  conversationId,
  storageScope,
  lockConversation,
  hideSidebarNewChat = false,
}: {
  ownerId: string | null;
  title?: string;
  conversationId?: string | null;
  storageScope?: string | null;
  lockConversation?: boolean;
  hideSidebarNewChat?: boolean;
}) {
  const chatSessionOptions: UseChatSessionOptions = {
    conversationId,
    storageScope,
    lockConversation,
  };
  const [input, setInput] = useState("");
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark")
      ? "dark"
      : "light",
  );
  const {
    isLoading,
    isHydrated,
    messages,
    cancelRequest,
    retryAssistant,
    sendMessage,
    startNewChat,
  } = useChatSession(ownerId, chatSessionOptions);
  const mockMode = isMockChatMode();

  useEffect(() => {
    const root = document.documentElement;
    const syncTheme = () =>
      setTheme(root.classList.contains("dark") ? "dark" : "light");
    const observer = new MutationObserver(syncTheme);

    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    syncTheme();

    return () => observer.disconnect();
  }, []);

  async function handleSend() {
    const message = input;
    if (!message.trim() || isLoading || !isHydrated) return;
    setInput("");
    await sendMessage(message);
  }

  async function handleFormSubmit({ title, answers }: FormSubmission) {
    if (isLoading || !isHydrated || answers.length === 0) return false;
    const answerLines = answers
      .map(
        ({ name, label, value }) =>
          `- ${label} (${name}): ${JSON.stringify(value)}`
      )
      .join("\n");
    return sendMessage(
      `پاسخ‌های فرم «${title}» را برای ادامهٔ گفت‌وگو در نظر بگیر:\n${answerLines}`
    );
  }

  function handleClearChat() {
    startNewChat();
    setInput("");
  }

  function handleSidebarNewChat() {
    handleClearChat();
    if (window.innerWidth < 1024) setSidebarExpanded(false);
  }

  return (
    <div
      className={`ai-studio relative flex h-full min-h-0 min-w-0 w-full flex-col overflow-hidden bg-background text-foreground${theme === "dark" ? " dark" : ""}`}
      dir="rtl"
    >
      <ChatHeader title={title} mockMode={mockMode} />
      <div className="relative flex min-h-0 min-w-0 flex-1">
        {!hideSidebarNewChat ? (
          <ChatSidebar
            expanded={sidebarExpanded}
            onToggleExpanded={() => setSidebarExpanded((open) => !open)}
            onClose={() => setSidebarExpanded(false)}
            onNewChat={handleSidebarNewChat}
          />
        ) : null}
        <main className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <ChatConversation
            messages={messages}
            isLoading={isLoading}
            mockMode={mockMode}
            theme={theme}
            onRetry={(id) => void retryAssistant(id)}
            onFormSubmit={handleFormSubmit}
          />
          <ChatInput
            value={input}
            onChange={setInput}
            disabled={isLoading || !isHydrated}
            isLoading={isLoading}
            onSend={() => void handleSend()}
            onCancel={cancelRequest}
          />
        </main>
      </div>
    </div>
  );
}
