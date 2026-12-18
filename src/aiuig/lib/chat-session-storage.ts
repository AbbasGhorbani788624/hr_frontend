import { z } from "zod";
import { generativeUIResponseSchema } from "@/core/schema";
import { chatApiRequestSchema } from "@/lib/schemas/chat-api.schema";
import type { ChatMessage } from "@/types/message";

export const CHAT_SESSION_STORAGE_KEY = "ai-studio.chat-session.v1";

const chatMessageSchema = z
  .object({
    id: z.string().min(1).max(128),
    role: z.enum(["user", "assistant"]),
    content: generativeUIResponseSchema,
    createdAt: z.string().datetime(),
    status: z
      .enum([
        "pending",
        "streaming",
        "complete",
        "error",
        "cancelled",
        "interrupted",
      ])
      .optional(),
    errorMessage: z.string().max(500).optional(),
    errorCode: z.string().max(100).optional(),
    retryable: z.boolean().optional(),
  })
  .strict();

const storedChatApiRequestSchema = chatApiRequestSchema.superRefine(
  (request, ctx) => {
    if (
      request.conversationId &&
      !z.string().uuid().safeParse(request.conversationId).success
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["conversationId"],
        message: "Stored Conversation ID must be a Backend UUID",
      });
    }
  }
);

const chatAttemptSchema = z
  .object({
    idempotencyKey: z.string().min(1).max(128).regex(/^[A-Za-z0-9._:-]+$/),
    request: storedChatApiRequestSchema.optional(),
  })
  .strict();

export const chatSessionSnapshotSchema = z
  .object({
    version: z.literal(1),
    conversationId: z.string().uuid().nullable(),
    messages: z.array(chatMessageSchema).max(500),
    attempts: z.record(z.string().min(1).max(128), chatAttemptSchema),
    updatedAt: z.string().datetime(),
  })
  .strict()
  .superRefine((snapshot, ctx) => {
    for (const [messageId, attempt] of Object.entries(snapshot.attempts)) {
      if (
        attempt.request?.conversationId &&
        snapshot.conversationId !== attempt.request.conversationId
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["attempts", messageId, "request", "conversationId"],
          message: "Attempt Conversation ID must match the active Conversation",
        });
      }
    }
  });

export type ChatSessionAttempt = z.infer<typeof chatAttemptSchema>;
export type ChatSessionSnapshot = {
  version: 1;
  conversationId: string | null;
  messages: ChatMessage[];
  attempts: Record<string, ChatSessionAttempt>;
  updatedAt: string;
};
export type ChatSessionStorage = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;
export type ChatSessionStorageOptions = {
  ownerId?: string | null;
  /** Isolates chat persistence (e.g. per evaluation assignment). */
  scope?: string | null;
  storage?: ChatSessionStorage;
};

export function getChatSessionStorageKey(
  ownerId?: string | null,
  scope?: string | null,
): string {
  const ownerSegment = ownerId
    ? `${CHAT_SESSION_STORAGE_KEY}.${encodeURIComponent(ownerId)}`
    : CHAT_SESSION_STORAGE_KEY;
  if (!scope) {
    return ownerSegment;
  }
  return `${ownerSegment}.${encodeURIComponent(scope)}`;
}

function resolveStorageKey({
  ownerId,
  scope,
}: ChatSessionStorageOptions): string {
  return getChatSessionStorageKey(ownerId, scope);
}

function getSessionStorage(): ChatSessionStorage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.sessionStorage;
  } catch {
    console.warn("Chat session storage is unavailable; chat remains in memory.");
    return undefined;
  }
}

function warnStorageFailure(operation: string) {
  console.warn(
    `Could not ${operation} the local chat session; chat remains in memory.`
  );
}

export function loadChatSession(
  { ownerId, scope, storage }: ChatSessionStorageOptions = {},
): ChatSessionSnapshot | null {
  const sessionStore = storage ?? getSessionStorage();
  if (!sessionStore) return null;

  try {
    const stored = sessionStore.getItem(resolveStorageKey({ ownerId, scope }));
    if (!stored) return null;

    const parsed: unknown = JSON.parse(stored);
    const result = chatSessionSnapshotSchema.safeParse(parsed);
    if (!result.success) {
      warnStorageFailure("validate");
      return null;
    }
    return result.data;
  } catch {
    warnStorageFailure("load");
    return null;
  }
}

export function saveChatSession(
  snapshot: ChatSessionSnapshot,
  { ownerId, scope, storage }: ChatSessionStorageOptions = {},
): boolean {
  const sessionStore = storage ?? getSessionStorage();
  if (!sessionStore) return false;

  const parsed = chatSessionSnapshotSchema.safeParse(snapshot);
  if (!parsed.success) {
    warnStorageFailure("validate");
    return false;
  }

  try {
    sessionStore.setItem(
      resolveStorageKey({ ownerId, scope }),
      JSON.stringify(parsed.data),
    );
    return true;
  } catch {
    warnStorageFailure("save");
    return false;
  }
}

export function clearChatSession(
  { ownerId, scope, storage }: ChatSessionStorageOptions = {},
): boolean {
  const sessionStore = storage ?? getSessionStorage();
  if (!sessionStore) return false;

  try {
    sessionStore.removeItem(resolveStorageKey({ ownerId, scope }));
    return true;
  } catch {
    warnStorageFailure("clear");
    return false;
  }
}

export function markInterruptedMessages(
  messages: ChatMessage[]
): ChatMessage[] {
  return messages.map((message) =>
    message.role === "assistant" &&
    (message.status === "pending" || message.status === "streaming")
      ? {
          ...message,
          status: "interrupted",
          errorCode: "INTERRUPTED_STREAM",
          errorMessage:
            "پاسخ پیش از تکمیل قطع شد. برای جلوگیری از ارسال تکراری، بازیابی خودکار انجام نشد.",
          retryable: false,
        }
      : message
  );
}
