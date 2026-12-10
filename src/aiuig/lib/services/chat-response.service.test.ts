import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../lib/api";
import { fetchAssistantResponse } from "@/lib/services/chat-response.service";

function makeCompletedStreamResponse(events: Array<Record<string, unknown>>) {
  const body = events
    .map((event) => {
      const envelope = event as {
        requestId: string;
        sequence: number;
        event: string;
      };
      return [
        `id: ${envelope.requestId}:${envelope.sequence}`,
        `event: ${envelope.event}`,
        `data: ${JSON.stringify(event)}`,
        "",
        "",
      ].join("\n");
    })
    .join("");
  return new Response(body, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8" },
  });
}

describe("fetchAssistantResponse mock mode", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("uses mock fixtures when VITE_CHAT_MODE=mock", async () => {
    vi.stubEnv("VITE_CHAT_MODE", "mock");
    const { fetchAssistantResponse } = await import("@/lib/services/chat-response.service");

    const result = await fetchAssistantResponse({
      latestUserMessage: "show a sales chart",
      history: [{ role: "user", content: "show a sales chart" }],
    });

    expect(result.response.blocks.some((b) => b.type === "chart")).toBe(true);
    expect(result.messageId.startsWith("mock_")).toBe(true);
  });
});

describe("fetchAssistantResponse API mode", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("creates and sends a Backend Conversation ID on the first stream", async () => {
    vi.stubEnv("VITE_CHAT_MODE", "api");
    const conversationId = "00000000-0000-4000-8000-000000000001";
    vi.spyOn(api, "post").mockResolvedValue({
      data: {
        success: true,
        data: {
          conversationId,
          createdAt: "2026-12-08T00:00:00.000Z",
        },
      },
    } as never);
    const fetchMock = vi.fn(async () =>
      makeCompletedStreamResponse([
        {
          schemaVersion: "1.1",
          requestId: "request-1",
          messageId: "message-1",
          sequence: 1,
          event: "message.started",
          payload: {
            status: "streaming",
            metadata: { createdAt: "2026-12-08T00:00:00.000Z", conversationId },
          },
        },
        {
          schemaVersion: "1.1",
          requestId: "request-1",
          messageId: "message-1",
          sequence: 2,
          event: "message.completed",
          payload: {
            message: {
              schemaVersion: "1.1",
              messageId: "message-1",
              requestId: "request-1",
              status: "complete",
              blocks: [
                {
                  id: "block-1",
                  type: "text",
                  status: "complete",
                  content: "Hello",
                  metadata: {},
                },
              ],
              metadata: { createdAt: "2026-12-08T00:00:00.000Z" },
            },
          },
        },
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);
    const onConversationId = vi.fn();

    await fetchAssistantResponse(
      {
        latestUserMessage: "Hello",
        history: [{ role: "user", content: "Hello" }],
      },
      { idempotencyKey: "conversation-first-stream", onConversationId },
    );

    expect(api.post).toHaveBeenCalledWith(
      "/chat/conversations",
      {},
      { signal: undefined },
    );
    expect(onConversationId).toHaveBeenCalledWith(conversationId);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual({
      messages: [{ role: "user", content: "Hello" }],
      conversationId,
    });
  });

  it("reuses the exact prepared request for the same Attempt", async () => {
    vi.stubEnv("VITE_CHAT_MODE", "api");
    const conversationId = "00000000-0000-4000-8000-000000000002";
    const preparedRequest = {
      messages: [
        { role: "user" as const, content: "Earlier question" },
        { role: "assistant" as const, content: "Earlier answer" },
        { role: "user" as const, content: "Retry this request" },
      ],
      conversationId,
    };
    const apiPost = vi.spyOn(api, "post");
    const fetchMock = vi.fn(async () =>
      makeCompletedStreamResponse([
        {
          schemaVersion: "1.1",
          requestId: "request-retry",
          messageId: "message-retry",
          sequence: 1,
          event: "message.started",
          payload: {
            status: "streaming",
            metadata: {
              createdAt: "2026-12-08T00:00:00.000Z",
              conversationId,
            },
          },
        },
        {
          schemaVersion: "1.1",
          requestId: "request-retry",
          messageId: "message-retry",
          sequence: 2,
          event: "message.completed",
          payload: {
            message: {
              schemaVersion: "1.1",
              messageId: "message-retry",
              requestId: "request-retry",
              status: "complete",
              blocks: [
                {
                  id: "block-retry",
                  type: "text",
                  status: "complete",
                  content: "OK",
                  metadata: {},
                },
              ],
              metadata: { createdAt: "2026-12-08T00:00:00.000Z" },
            },
          },
        },
      ]),
    );
    vi.stubGlobal("fetch", fetchMock);
    const onRequestPrepared = vi.fn();

    await fetchAssistantResponse(
      {
        latestUserMessage: "Changed input must not replace the Attempt payload",
        history: [{ role: "user", content: "Changed input" }],
      },
      {
        idempotencyKey: "chat-retry-same-attempt",
        preparedRequest,
        onRequestPrepared,
      },
    );

    expect(apiPost).not.toHaveBeenCalled();
    expect(onRequestPrepared).toHaveBeenCalledWith(preparedRequest);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual(
      preparedRequest
    );
    expect(
      new Headers(fetchMock.mock.calls[0][1].headers).get("Idempotency-Key")
    ).toBe("chat-retry-same-attempt");
  });
});
