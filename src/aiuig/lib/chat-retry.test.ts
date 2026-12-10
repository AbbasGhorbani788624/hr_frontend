import { describe, expect, it } from "vitest";
import {
  canRetryAssistantMessage,
  createChatIdempotencyKey,
} from "@/lib/chat-retry";
import type { ChatMessage } from "@/types/message";

const assistantBase: ChatMessage = {
  id: "assistant_1",
  role: "assistant",
  createdAt: "2026-01-01T00:00:00.000Z",
  content: { version: 1, blocks: [] },
};

describe("createChatIdempotencyKey", () => {
  it("creates distinct keys that are valid Idempotency-Key header values", () => {
    const first = createChatIdempotencyKey();
    const second = createChatIdempotencyKey();
    expect(first).toMatch(/^chat_[A-Za-z0-9-]+$/);
    expect(first).not.toBe(second);
  });
});

describe("canRetryAssistantMessage", () => {
  it("allows retry for retryable error and cancelled assistant messages", () => {
    expect(
      canRetryAssistantMessage(
        { ...assistantBase, status: "error", retryable: true },
        false
      )
    ).toBe(true);
    expect(
      canRetryAssistantMessage(
        { ...assistantBase, status: "cancelled", retryable: true },
        false
      )
    ).toBe(true);
  });

  it("blocks retry while chat is busy or message is not retryable", () => {
    expect(
      canRetryAssistantMessage(
        { ...assistantBase, status: "error", retryable: true },
        true
      )
    ).toBe(false);
    expect(
      canRetryAssistantMessage(
        { ...assistantBase, status: "interrupted", retryable: true },
        false
      )
    ).toBe(false);
    expect(
      canRetryAssistantMessage(
        { ...assistantBase, status: "error", retryable: false },
        false
      )
    ).toBe(false);
    expect(
      canRetryAssistantMessage(
        { ...assistantBase, status: "complete" },
        false
      )
    ).toBe(false);
  });
});