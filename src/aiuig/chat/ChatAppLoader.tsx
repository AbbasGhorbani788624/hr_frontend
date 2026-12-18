"use client";

import { lazy, Suspense } from "react";
import { LoaderCircle } from "lucide-react";

const ChatApp = lazy(() =>
  import("@/chat/ChatApp").then((module) => ({
    default: module.ChatApp,
  })),
);

export type ChatAppLoaderProps = import("@/chat/ChatApp").ChatAppProps;

export function ChatAppLoader(props: ChatAppLoaderProps = {}) {
  return (
    <Suspense
      fallback={
        <div
          className="ai-studio flex h-full min-h-0 items-center justify-center gap-2 text-sm text-muted-foreground"
          dir="rtl"
          role="status"
          aria-live="polite"
          aria-busy="true"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          در حال بارگذاری رابط گفت‌وگو…
        </div>
      }
    >
      <ChatApp {...props} />
    </Suspense>
  );
}
