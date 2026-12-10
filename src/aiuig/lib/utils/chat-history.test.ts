import { describe, expect, it } from "vitest";
import {
  ASSISTANT_ERROR_HISTORY_STUB,
  buildChatApiHistory,
  finalizeChatApiRequestMessages,
} from "@/lib/utils/chat-history";
import type { ChatMessage } from "@/types/message";
import { USER_CANCELLED_MESSAGE } from "@/lib/chat-cancellation";

const createdAt = new Date().toISOString();

function userMessage(id: string, content: string): ChatMessage {
  return {
    id,
    role: "user",
    createdAt,
    status: "complete",
    content: { version: 1, blocks: [{ type: "text", content }] },
  };
}

function assistantMessage(
  id: string,
  status: NonNullable<ChatMessage["status"]>,
  blocks: ChatMessage["content"]["blocks"] = []
): ChatMessage {
  return {
    id,
    role: "assistant",
    createdAt,
    status,
    content: { version: 1, blocks },
  };
}

describe("buildChatApiHistory", () => {
  it("preserves role ordering as plain text", () => {
    const messages: ChatMessage[] = [
      userMessage("1", "First"),
      assistantMessage("2", "complete", [
        { type: "text", content: "Second" },
      ]),
    ];

    const history = buildChatApiHistory(messages);
    expect(history.map((m) => m.content)).toEqual(["First", "Second"]);
  });

  it("stubs failed assistant turns instead of dropping them", () => {
    const messages: ChatMessage[] = [
      userMessage("u1", "تحلیل اقتصاد ترکیه"),
      assistantMessage("a1", "error"),
      userMessage("u2", "زندگی نامه کریس رونالدو رو بده"),
      assistantMessage("a2", "error"),
      userMessage("u3", "sdfsdfds"),
    ];

    const history = buildChatApiHistory(messages);
    expect(history).toEqual([
      { role: "user", content: "تحلیل اقتصاد ترکیه" },
      { role: "assistant", content: ASSISTANT_ERROR_HISTORY_STUB },
      { role: "user", content: "زندگی نامه کریس رونالدو رو بده" },
      { role: "assistant", content: ASSISTANT_ERROR_HISTORY_STUB },
      { role: "user", content: "sdfsdfds" },
    ]);
  });

  it("uses partial assistant text before falling back to cancel stub", () => {
    const messages: ChatMessage[] = [
      userMessage("u1", "Hi"),
      assistantMessage("a1", "cancelled", [
        { type: "text", content: "Partial answer" },
      ]),
    ];

    const history = buildChatApiHistory(messages);
    expect(history[1]).toEqual({
      role: "assistant",
      content: "Partial answer",
    });
  });

  it("stubs empty cancelled turns", () => {
    const messages: ChatMessage[] = [
      userMessage("u1", "Hi"),
      assistantMessage("a1", "cancelled"),
    ];

    const history = buildChatApiHistory(messages);
    expect(history[1]).toEqual({
      role: "assistant",
      content: USER_CANCELLED_MESSAGE,
    });
  });

  it("does not pass partial interrupted assistant output as completed history", () => {
    const messages: ChatMessage[] = [
      userMessage("u1", "Hi"),
      assistantMessage("a1", "interrupted", [
        { type: "text", content: "Incomplete answer" },
      ]),
    ];

    expect(buildChatApiHistory(messages)[1]).toEqual({
      role: "assistant",
      content: ASSISTANT_ERROR_HISTORY_STUB,
    });
  });

  it("keeps user turns in UI chronological order in API history", () => {
    const messages: ChatMessage[] = [
      userMessage("u1", "First"),
      assistantMessage("a1", "error"),
      userMessage("u2", "Second"),
      assistantMessage("a2", "complete", [
        { type: "text", content: "Answer two" },
      ]),
      userMessage("u3", "Third"),
    ];

    expect(buildChatApiHistory(messages).map((entry) => entry.content)).toEqual(
      [
        "First",
        ASSISTANT_ERROR_HISTORY_STUB,
        "Second",
        "Answer two",
        "Third",
      ]
    );
  });

  it("omits pending and streaming messages", () => {
    const messages: ChatMessage[] = [
      userMessage("u1", "Done"),
      assistantMessage("a1", "pending"),
      userMessage("u2", "Next"),
    ];

    expect(buildChatApiHistory(messages).map((m) => m.content)).toEqual([
      "Done",
      "Next",
    ]);
  });
});

describe("finalizeChatApiRequestMessages", () => {
  it("leaves history unchanged when the last user already matches", () => {
    const history = [{ role: "user" as const, content: "sdfsdfds" }];
    expect(finalizeChatApiRequestMessages(history, "sdfsdfds")).toBe(history);
  });

  it("replaces a mismatched trailing user message", () => {
    const history = [{ role: "user" as const, content: "old" }];
    expect(finalizeChatApiRequestMessages(history, "sdfsdfds")).toEqual([
      { role: "user", content: "sdfsdfds" },
    ]);
  });

  it("appends the active user message when history ends with assistant", () => {
    const history = [
      { role: "user" as const, content: "Q" },
      { role: "assistant" as const, content: ASSISTANT_ERROR_HISTORY_STUB },
    ];
    expect(finalizeChatApiRequestMessages(history, "new")).toEqual([
      { role: "user", content: "Q" },
      { role: "assistant", content: ASSISTANT_ERROR_HISTORY_STUB },
      { role: "user", content: "new" },
    ]);
  });
});