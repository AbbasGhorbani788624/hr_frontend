import type { GenerativeUIResponse } from "../core/types/content";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: GenerativeUIResponse;
  createdAt: string;
  status?:
    | "pending"
    | "streaming"
    | "complete"
    | "error"
    | "cancelled"
    | "interrupted";
  errorMessage?: string;
  errorCode?: string;
  retryable?: boolean;
};
