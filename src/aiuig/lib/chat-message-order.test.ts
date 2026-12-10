import { describe, expect, it } from "vitest";
import type { ChatMessage } from "@/types/message";
import {
  canReceiveAssistantStreamUpdate,
  canReceiveAssistantTerminalUpdate,
  isActiveRequestGeneration,
  isConversationTurnOrderValid,
  mapAssistantMessageUpdate,
  nextRequestGeneration,
} from "@/lib/chat-message-order";

const createdAt = new Date().toISOString();

function assistant(
  id: string,
  status: NonNullable<ChatMessage["status"]>
): ChatMessage {
  return {
    id,
    role: "assistant",
    createdAt,
    status,
    content: { version: 1, blocks: [] },
  };
}

describe("conversation turn order", () => {
  it("accepts alternating user and assistant turns", () => {
    expect(
      isConversationTurnOrderValid([
        { id: "u1", role: "user", createdAt, content: { version: 1, blocks: [] } },
        assistant("a1", "complete"),
      ])
    ).toBe(true);
  });

  it("rejects threads that do not start with a user message", () => {
    expect(isConversationTurnOrderValid([assistant("a1", "complete")])).toBe(
      false
    );
  });
});

describe("assistant update guards", () => {
  it("blocks stream updates on terminal assistant messages", () => {
    const message = assistant("a1", "cancelled");
    expect(canReceiveAssistantStreamUpdate(message, "a1")).toBe(false);
    expect(canReceiveAssistantTerminalUpdate(message, "a1")).toBe(false);
  });

  it("does not resurrect a cancelled assistant via mapAssistantMessageUpdate", () => {
    const messages = [
      assistant("a1", "cancelled"),
      {
        id: "u1",
        role: "user" as const,
        createdAt,
        status: "complete" as const,
        content: { version: 1, blocks: [] },
      },
    ];
    const next = mapAssistantMessageUpdate(messages, "a1", "terminal", (m) => ({
      ...m,
      status: "complete",
      content: { version: 1, blocks: [{ type: "text", content: "Late" }] },
    }));
    expect(next[0].status).toBe("cancelled");
  });
});

describe("request generation", () => {
  it("tracks the latest in-flight generation", () => {
    const first = nextRequestGeneration();
    const second = nextRequestGeneration();
    expect(isActiveRequestGeneration(second, second)).toBe(true);
    expect(isActiveRequestGeneration(first, second)).toBe(false);
  });
});