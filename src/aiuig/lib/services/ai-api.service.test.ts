import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../../../lib/api";
import {
  ChatApiError,
  createChatConversation,
  fetchChatApiResponse,
  fetchChatApiStreamResponse,
} from "@/lib/services/ai-api.service";

function makeStreamResponse(events: Array<Record<string, unknown>>) {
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
  const bytes = new TextEncoder().encode(body);
  return new Response(
    new ReadableStream({
      start(controller) {
        for (let index = 0; index < bytes.length; index += 7) {
          controller.enqueue(bytes.slice(index, index + 7));
        }
        controller.close();
      },
    }),
    { headers: { "Content-Type": "text/event-stream; charset=utf-8" } }
  );
}

describe("fetchChatApiResponse", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("createChatConversation", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("returns an opaque Backend-issued Conversation ID", async () => {
      const conversationId = "00000000-0000-4000-8000-000000000001";
      const post = vi.spyOn(api, "post").mockResolvedValue({
        data: {
          success: true,
          data: {
            conversationId,
            createdAt: "2026-12-08T00:00:00.000Z",
          },
        },
      } as never);

      await expect(createChatConversation()).resolves.toBe(conversationId);
      expect(post).toHaveBeenCalledWith(
        "/chat/conversations",
        {},
        { signal: undefined },
      );
    });

    it("rejects malformed Conversation responses", async () => {
      vi.spyOn(api, "post").mockResolvedValue({
        data: { success: true, data: { conversationId: "client-generated-id" } },
      } as never);

      await expect(createChatConversation()).rejects.toMatchObject({
        name: "ChatApiError",
        status: 502,
        code: "INVALID_CONVERSATION_RESPONSE",
      });
    });
  });

  it("adapts validated API blocks to the internal response envelope", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({
      data: {
        messageId: "msg_1",
        blocks: [{ type: "text", content: "OK" }],
      },
    } as never);

    const result = await fetchChatApiResponse({
      messages: [{ role: "user", content: "Hi" }],
    });

    expect(result.messageId).toBe("msg_1");
    expect(result.response).toEqual({
      version: 1,
      blocks: [{ type: "text", content: "OK" }],
    });
    expect(post).toHaveBeenCalledWith(
      "/chat",
      { messages: [{ role: "user", content: "Hi" }] },
      { signal: undefined },
    );
  });

  it("throws ChatApiError for HTTP errors", async () => {
    vi.spyOn(api, "post").mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 503,
        data: { error: "AI service is not configured." },
      },
    });

    await expect(
      fetchChatApiResponse({
        messages: [{ role: "user", content: "Hi" }],
      })
    ).rejects.toBeInstanceOf(ChatApiError);
  });

  it("reads errors from the versioned API error envelope", async () => {
    vi.spyOn(api, "post").mockRejectedValue({
      isAxiosError: true,
      response: {
        status: 503,
        data: {
          schemaVersion: "1.0",
          requestId: "request-1",
          status: "error",
          error: {
            code: "AI_SERVICE_NOT_CONFIGURED",
            message: "AI service is not configured.",
            retryable: false,
          },
        },
      },
    });

    await expect(
      fetchChatApiResponse({
        messages: [{ role: "user", content: "Hi" }],
      }),
    ).rejects.toMatchObject({
      name: "ChatApiError",
      status: 503,
      code: "AI_SERVICE_NOT_CONFIGURED",
      retryable: false,
      message: "سرویس هوش مصنوعی پیکربندی نشده است.",
    });
  });

  it("translates known and unknown HTTP errors to Persian messages", async () => {
    vi.spyOn(api, "post")
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 502,
          data: { error: "AI returned invalid structured content. Please retry." },
        },
      })
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 503,
          data: { error: "An unrecognized server error." },
        },
      });

    await expect(
      fetchChatApiResponse({
        messages: [{ role: "user", content: "Hi" }],
      })
    ).rejects.toMatchObject({
      name: "ChatApiError",
      status: 502,
      message: "ساختار پاسخ هوش مصنوعی معتبر نبود. لطفاً دوباره تلاش کنید.",
    });

    await expect(
      fetchChatApiResponse({
        messages: [{ role: "user", content: "Hi" }],
      })
    ).rejects.toMatchObject({
      name: "ChatApiError",
      status: 503,
      message: "سرویس هوش مصنوعی در دسترس نیست.",
    });
  });

  it("shows a Persian message when the API cannot be reached", async () => {
    vi.spyOn(api, "post").mockRejectedValue({
      isAxiosError: true,
      request: {},
    });

    await expect(
      fetchChatApiResponse({
        messages: [{ role: "user", content: "Hi" }],
      })
    ).rejects.toMatchObject({
      name: "ChatApiError",
      status: 500,
      message: "اتصال به سرویس گفت‌وگو برقرار نشد.",
    });
  });

  it("isolates malformed blocks while retaining valid siblings", async () => {
    vi.spyOn(api, "post").mockResolvedValue({
      data: {
        messageId: "msg_1",
        blocks: [
          { type: "image", url: "javascript:x", alt: "bad" },
          { type: "text", content: "Healthy block" },
        ],
      },
    } as never);

    const result = await fetchChatApiResponse({
      messages: [{ role: "user", content: "Hi" }],
    });

    expect(result.response.blocks).toEqual([
      {
        type: "generic",
        title: "جزئیات بلوک image",
        sourceType: "image",
        status: "invalid",
        diagnostics: [
          {
            code: "INVALID_BLOCK_FALLBACK",
            message: "ساختار بلوک با قرارداد نمایش سازگار نیست.",
          },
        ],
        data: {
          blockType: "image",
          compact: false,
          message: "ساختار بلوک با قرارداد نمایش سازگار نیست.",
          summary: "پاسخ بلوک از اعتبارسنجی عبور نکرد.",
          raw: {
            type: "image",
            url: "javascript:x",
            alt: "bad",
          },
        },
      },
      { type: "text", content: "Healthy block" },
    ]);
  });

  it("parses chunk-split SSE events and returns the completed contract message", async () => {
    const requestId = "request-stream-1";
    const messageId = "message-stream-1";
    const events = [
      {
        schemaVersion: "1.0",
        requestId,
        messageId,
        sequence: 1,
        event: "message.started",
        payload: { status: "streaming", metadata: { createdAt: "2026-01-01T00:00:00.000Z" } },
      },
      {
        schemaVersion: "1.0",
        requestId,
        messageId,
        sequence: 2,
        event: "block.started",
        payload: { blockId: "block-1", type: "text", status: "streaming" },
      },
      {
        schemaVersion: "1.0",
        requestId,
        messageId,
        sequence: 3,
        event: "block.delta",
        payload: { blockId: "block-1", offset: 0, delta: { text: "سلام" } },
      },
      {
        schemaVersion: "1.0",
        requestId,
        messageId,
        sequence: 4,
        event: "block.completed",
        payload: {
          block: {
            id: "block-1",
            type: "text",
            status: "complete",
            content: "سلام",
            metadata: {},
          },
        },
      },
      {
        schemaVersion: "1.0",
        requestId,
        messageId,
        sequence: 5,
        event: "message.completed",
        payload: {
          message: {
            schemaVersion: "1.0",
            messageId,
            requestId,
            status: "complete",
            blocks: [
              {
                id: "block-1",
                type: "text",
                status: "complete",
                content: "سلام",
                metadata: {},
              },
            ],
            metadata: { createdAt: "2026-01-01T00:00:00.000Z" },
          },
        },
      },
    ];
    const onEvent = vi.fn();
    const fetchImpl = vi.fn(async () => makeStreamResponse(events));

    const result = await fetchChatApiStreamResponse(
      { messages: [{ role: "user", content: "Hi" }] },
      { idempotencyKey: "attempt-1", fetchImpl, onEvent }
    );

    expect(result.messageId).toBe(messageId);
    expect(result.response.blocks).toEqual([{ type: "text", content: "سلام" }]);
    expect(onEvent).toHaveBeenCalledTimes(events.length);
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/chat\/stream$/),
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        headers: expect.any(Headers),
      })
    );
    expect(
      fetchImpl.mock.calls[0][1]?.headers.get("Idempotency-Key")
    ).toBe("attempt-1");
  });

  it("ignores duplicate sequence numbers and rejects a disconnected stream", async () => {
    const started = {
      schemaVersion: "1.0",
      requestId: "request-disconnect",
      messageId: "message-disconnect",
      sequence: 1,
      event: "message.started",
      payload: { status: "streaming", metadata: {} },
    };
    const duplicate = {
      ...started,
      payload: { status: "streaming", metadata: { duplicate: true } },
    };

    await expect(
      fetchChatApiStreamResponse(
        { messages: [{ role: "user", content: "Hi" }] },
        {
          idempotencyKey: "attempt-disconnect",
          fetchImpl: async () => makeStreamResponse([started, duplicate]),
        }
      )
    ).rejects.toMatchObject({
      name: "ChatApiError",
      code: "INCOMPLETE_STREAM",
    });
  });

  it("propagates cancellation without converting it into an API error", async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      fetchChatApiStreamResponse(
        { messages: [{ role: "user", content: "Hi" }] },
        {
          idempotencyKey: "attempt-cancel",
          signal: controller.signal,
          fetchImpl: async (_url, { signal }) => {
            if (signal?.aborted) {
              throw new DOMException("Aborted", "AbortError");
            }
            return makeStreamResponse([]);
          },
        }
      )
    ).rejects.toMatchObject({ name: "AbortError" });
  });

  it("translates terminal stream errors into the existing Persian API error", async () => {
    const requestId = "request-stream-error";
    const messageId = "message-stream-error";
    const events = [
      {
        schemaVersion: "1.0",
        requestId,
        messageId,
        sequence: 1,
        event: "message.started",
        payload: { status: "streaming", metadata: {} },
      },
      {
        schemaVersion: "1.0",
        requestId,
        messageId,
        sequence: 2,
        event: "message.error",
        payload: {
          status: "error",
          message: {
            schemaVersion: "1.0",
            messageId,
            requestId,
            status: "error",
            blocks: [],
            metadata: { createdAt: "2026-01-01T00:00:00.000Z" },
            error: {
              code: "UPSTREAM_UNAVAILABLE",
              message: "AI service is temporarily unavailable.",
              retryable: true,
            },
          },
          error: {
            code: "UPSTREAM_UNAVAILABLE",
            message: "AI service is temporarily unavailable.",
            retryable: true,
          },
        },
      },
    ];

    await expect(
      fetchChatApiStreamResponse(
        { messages: [{ role: "user", content: "Hi" }] },
        {
          idempotencyKey: "attempt-error",
          fetchImpl: async () => makeStreamResponse(events),
        }
      )
    ).rejects.toMatchObject({
      name: "ChatApiError",
      status: 502,
      code: "UPSTREAM_UNAVAILABLE",
      message: "سرویس هوش مصنوعی موقتاً در دسترس نیست.",
      retryable: true,
    });
  });

  it("translates upstream timeout stream errors with 504 semantics", async () => {
    const requestId = "request-stream-timeout";
    const messageId = "message-stream-timeout";
    const events = [
      {
        schemaVersion: "1.0",
        requestId,
        messageId,
        sequence: 1,
        event: "message.started",
        payload: { status: "streaming", metadata: {} },
      },
      {
        schemaVersion: "1.0",
        requestId,
        messageId,
        sequence: 2,
        event: "message.error",
        payload: {
          status: "error",
          error: {
            code: "UPSTREAM_TIMEOUT",
            message: "AI service timed out. Please retry.",
            retryable: true,
          },
        },
      },
    ];

    await expect(
      fetchChatApiStreamResponse(
        { messages: [{ role: "user", content: "Hi" }] },
        {
          idempotencyKey: "attempt-timeout",
          fetchImpl: async () => makeStreamResponse(events),
        }
      )
    ).rejects.toMatchObject({
      name: "ChatApiError",
      status: 504,
      code: "UPSTREAM_TIMEOUT",
      message: "زمان دریافت پاسخ هوش مصنوعی به پایان رسید. دوباره تلاش کنید.",
      retryable: true,
    });
  });

  it("translates stream connection failures without exposing fetch errors", async () => {
    await expect(
      fetchChatApiStreamResponse(
        { messages: [{ role: "user", content: "Hi" }] },
        {
          idempotencyKey: "attempt-network",
          fetchImpl: async () => {
            throw new TypeError("private network detail");
          },
        }
      )
    ).rejects.toMatchObject({
      name: "ChatApiError",
      message: "اتصال به سرویس گفت‌وگو برقرار نشد.",
    });
  });

  it("reports a connection loss after streaming has started", async () => {
    const event = {
      schemaVersion: "1.0",
      requestId: "request-interrupted",
      messageId: "message-interrupted",
      sequence: 1,
      event: "message.started",
      payload: { status: "streaming", metadata: {} },
    };
    const frame = [
      `id: ${event.requestId}:${event.sequence}`,
      `event: ${event.event}`,
      `data: ${JSON.stringify(event)}`,
      "",
      "",
    ].join("\n");
    const bytes = new TextEncoder().encode(frame);
    let sent = false;

    await expect(
      fetchChatApiStreamResponse(
        { messages: [{ role: "user", content: "Hi" }] },
        {
          idempotencyKey: "attempt-interrupted",
          fetchImpl: async () =>
            new Response(
              new ReadableStream({
                pull(controller) {
                  if (sent) {
                    controller.error(new TypeError("private disconnect detail"));
                    return;
                  }
                  sent = true;
                  controller.enqueue(bytes);
                },
              }),
              { headers: { "Content-Type": "text/event-stream" } }
            ),
        }
      )
    ).rejects.toMatchObject({
      name: "ChatApiError",
      code: "STREAM_CONNECTION_FAILURE",
      message: "اتصال به سرویس گفت‌وگو برقرار نشد.",
    });
  });
});
