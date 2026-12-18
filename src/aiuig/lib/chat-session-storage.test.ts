import { beforeEach, describe, expect, it } from "vitest";
import {
  CHAT_SESSION_STORAGE_KEY,
  clearChatSession,
  getChatSessionStorageKey,
  loadChatSession,
  markInterruptedMessages,
  saveChatSession,
  type ChatSessionSnapshot,
  type ChatSessionStorage,
} from "@/lib/chat-session-storage";

const snapshot: ChatSessionSnapshot = {
  version: 1,
  conversationId: "00000000-0000-4000-8000-000000000001",
  messages: [
    {
      id: "user-1",
      role: "user",
      createdAt: "2026-12-09T12:00:00.000Z",
      status: "complete",
      content: { version: 1, blocks: [{ type: "text", content: "Hello" }] },
    },
    {
      id: "assistant-1",
      role: "assistant",
      createdAt: "2026-12-09T12:00:01.000Z",
      status: "streaming",
      content: { version: 1, blocks: [{ type: "text", content: "Partial" }] },
    },
  ],
  attempts: {
    "assistant-1": {
      idempotencyKey: "chat_attempt-1",
      request: {
        messages: [{ role: "user", content: "Hello" }],
        conversationId: "00000000-0000-4000-8000-000000000001",
      },
    },
  },
  updatedAt: "2026-12-09T12:00:01.000Z",
};

describe("chat session storage", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("uses a distinct storage key per scope", () => {
    const scopedKey = getChatSessionStorageKey("owner-1", "evaluation-self-assessment:asg-1");
    expect(scopedKey).toContain("owner-1");
    expect(scopedKey).toContain("evaluation-self-assessment%3Aasg-1");
    expect(saveChatSession(snapshot, { ownerId: "owner-1", scope: "evaluation-self-assessment:asg-1" })).toBe(true);
    expect(loadChatSession({ ownerId: "owner-1" })).toBeNull();
    expect(loadChatSession({ ownerId: "owner-1", scope: "evaluation-self-assessment:asg-1" })?.conversationId).toBe(
      snapshot.conversationId,
    );
  });

  it("round-trips a validated snapshot through sessionStorage", () => {
    expect(saveChatSession(snapshot)).toBe(true);
    expect(loadChatSession()).toEqual(snapshot);
  });

  it("isolates persisted conversations by authenticated owner", () => {
    expect(saveChatSession(snapshot, { ownerId: "user-1" })).toBe(true);
    expect(
      loadChatSession({ ownerId: "user-2" })
    ).toBeNull();
    expect(loadChatSession({ ownerId: "user-1" })).toEqual(snapshot);
    expect(getChatSessionStorageKey("user-1")).not.toBe(
      getChatSessionStorageKey("user-2")
    );
  });

  it("ignores malformed or incompatible persisted data", () => {
    window.sessionStorage.setItem(CHAT_SESSION_STORAGE_KEY, "{");
    expect(loadChatSession()).toBeNull();

    window.sessionStorage.setItem(
      CHAT_SESSION_STORAGE_KEY,
      JSON.stringify({ ...snapshot, version: 2 })
    );
    expect(loadChatSession()).toBeNull();
  });

  it("marks pending assistant messages interrupted without losing partial content", () => {
    const interrupted = markInterruptedMessages(snapshot.messages);
    expect(interrupted[1]).toMatchObject({
      status: "interrupted",
      errorCode: "INTERRUPTED_STREAM",
      retryable: false,
      content: snapshot.messages[1].content,
    });
  });

  it("does not fail chat persistence when storage access throws", () => {
    const failingStorage: ChatSessionStorage = {
      getItem() {
        throw new Error("storage denied");
      },
      setItem() {
        throw new Error("quota exceeded");
      },
      removeItem() {
        throw new Error("storage denied");
      },
    };

    expect(loadChatSession({ storage: failingStorage })).toBeNull();
    expect(saveChatSession(snapshot, { storage: failingStorage })).toBe(false);
    expect(clearChatSession({ storage: failingStorage })).toBe(false);
  });
});
