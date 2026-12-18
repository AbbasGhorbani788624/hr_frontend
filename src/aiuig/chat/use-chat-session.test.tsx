import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { fetchAssistantResponseMock } = vi.hoisted(() => ({
  fetchAssistantResponseMock: vi.fn(),
}));

vi.mock("@/lib/services/chat-response.service", () => ({
  fetchAssistantResponse: fetchAssistantResponseMock,
}));

import { useChatSession } from "@/chat/use-chat-session";
import { ChatApiError } from "@/lib/services/ai-api.service";
import { ASSISTANT_ERROR_HISTORY_STUB } from "@/lib/utils/chat-history";
import { CHAT_REQUEST_TIMEOUT_MS, UPSTREAM_TIMEOUT_CODE } from "@/lib/chat-timeout";
import {
  CHAT_SESSION_STORAGE_KEY,
  loadChatSession,
  saveChatSession,
} from "@/lib/chat-session-storage";
import type { ChatApiRequest } from "@/lib/schemas/chat-api.schema";

const TEST_CONVERSATION_ID = "00000000-0000-4000-8000-000000000001";

function prepareMockRequest(
  args: {
    latestUserMessage: string;
    history: ChatApiRequest["messages"];
  },
  options: {
    preparedRequest?: ChatApiRequest;
    onConversationId?: (id: string) => void;
    onRequestPrepared?: (request: ChatApiRequest) => void;
  }
): ChatApiRequest {
  const request: ChatApiRequest = options.preparedRequest ?? {
    messages:
      args.history.length > 0
        ? args.history
        : [{ role: "user", content: args.latestUserMessage }],
    conversationId: TEST_CONVERSATION_ID,
  };
  if (request.conversationId) {
    options.onConversationId?.(request.conversationId);
  }
  options.onRequestPrepared?.(request);
  return request;
}

describe("useChatSession", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    fetchAssistantResponseMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllTimers();
    cleanup();
  });

  it("persists and restores the completed Conversation after refresh without resending", async () => {
    fetchAssistantResponseMock.mockImplementationOnce(async (args, options) => {
      prepareMockRequest(args, options);
      return {
        messageId: "assistant-response",
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Hello back" }],
        },
      };
    });

    const firstSession = renderHook(() => useChatSession());
    await act(async () => {
      await firstSession.result.current.sendMessage("Hello");
    });

    await waitFor(() => {
      expect(firstSession.result.current.messages).toHaveLength(2);
      expect(firstSession.result.current.messages[1].status).toBe("complete");
    });

    expect(loadChatSession()?.conversationId).toBe(TEST_CONVERSATION_ID);
    firstSession.unmount();

    const newSession = renderHook(() => useChatSession());
    await waitFor(() => {
      expect(newSession.result.current.isHydrated).toBe(true);
      expect(newSession.result.current.messages).toHaveLength(2);
    });
    expect(newSession.result.current.messages[1].status).toBe("complete");
    expect(fetchAssistantResponseMock).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem(CHAT_SESSION_STORAGE_KEY)).not.toBeNull();
  });

  it("restores an in-flight assistant as interrupted without retrying it", async () => {
    saveChatSession({
      version: 1,
      conversationId: TEST_CONVERSATION_ID,
      messages: [
        {
          id: "user-restored",
          role: "user",
          createdAt: "2026-12-09T12:00:00.000Z",
          status: "complete",
          content: {
            version: 1,
            blocks: [{ type: "text", content: "Question" }],
          },
        },
        {
          id: "assistant-restored",
          role: "assistant",
          createdAt: "2026-12-09T12:00:01.000Z",
          status: "streaming",
          content: {
            version: 1,
            blocks: [{ type: "text", content: "Partial answer" }],
          },
        },
      ],
      attempts: {
        "assistant-restored": {
          idempotencyKey: "chat_restored",
          request: {
            messages: [{ role: "user", content: "Question" }],
            conversationId: TEST_CONVERSATION_ID,
          },
        },
      },
      updatedAt: "2026-12-09T12:00:01.000Z",
    });

    const { result } = renderHook(() => useChatSession());
    await waitFor(() => expect(result.current.isHydrated).toBe(true));

    expect(result.current.messages[1]).toMatchObject({
      status: "interrupted",
      content: {
        blocks: [{ type: "text", content: "Partial answer" }],
      },
    });
    await act(async () => {
      expect(
        await result.current.retryAssistant("assistant-restored")
      ).toBe(false);
    });
    expect(fetchAssistantResponseMock).not.toHaveBeenCalled();
  });

  it("reuses the Backend Conversation ID for retries and resets it for a new chat", async () => {
    const conversationId = "00000000-0000-4000-8000-000000000001";
    fetchAssistantResponseMock
      .mockImplementationOnce(async (args, options) => {
        const request = prepareMockRequest(args, options);
        request.conversationId = conversationId;
        options.onConversationId?.(conversationId);
        options.onRequestPrepared?.(request);
        throw new Error("Temporary API failure");
      })
      .mockImplementationOnce(async (args, options) => {
        prepareMockRequest(args, options);
        return {
          messageId: "assistant-response",
          response: {
            version: 1,
            blocks: [{ type: "text", content: "Recovered" }],
          },
        };
      })
      .mockImplementationOnce(async (args, options) => {
        prepareMockRequest(args, options);
        return {
          messageId: "new-assistant-response",
          response: {
            version: 1,
            blocks: [{ type: "text", content: "New conversation" }],
          },
        };
      });

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("Hello");
    });
    const failedAssistant = result.current.messages[1];
    await act(async () => {
      await result.current.retryAssistant(failedAssistant.id);
    });

    expect(fetchAssistantResponseMock.mock.calls[0][0].conversationId).toBeUndefined();
    expect(fetchAssistantResponseMock.mock.calls[1][0].conversationId).toBe(
      conversationId
    );

    act(() => result.current.startNewChat());
    await act(async () => {
      await result.current.sendMessage("New chat");
    });
    expect(fetchAssistantResponseMock.mock.calls[2][0].conversationId).toBeUndefined();
  });

  it("retries a failed response and clears loading after completion", async () => {
    fetchAssistantResponseMock
      .mockImplementationOnce((args, options) => {
        prepareMockRequest(args, options);
        return Promise.reject(new Error("Temporary API failure"));
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveRetry = resolve;
          }),
      );
    let resolveRetry: (value: {
      messageId: string;
      response: {
        version: 1;
        blocks: { type: "text"; content: string }[];
      };
    }) => void = () => {
      throw new Error("Retry response resolver was not initialized.");
    };

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("Retry this");
    });

    const failedAssistant = result.current.messages[1];
    expect(failedAssistant.status).toBe("error");
    expect(result.current.isLoading).toBe(false);

    let retryPromise: Promise<void> | undefined;
    act(() => {
      retryPromise = result.current.retryAssistant(failedAssistant.id);
    });
    await waitFor(() => {
      expect(result.current.isLoading).toBe(true);
      expect(result.current.messages[1].status).toBe("pending");
    });

    await act(async () => {
      resolveRetry({
        messageId: "retry-response",
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Recovered" }],
        },
      });
      await retryPromise;
    });

    expect(result.current.messages[1].status).toBe("complete");
    expect(result.current.messages[1].content.blocks).toEqual([
      { type: "text", content: "Recovered" },
    ]);
    expect(result.current.isLoading).toBe(false);
    expect(fetchAssistantResponseMock).toHaveBeenCalledTimes(2);
  });

  it("maps a soft assistant error response with retryable metadata", async () => {
    fetchAssistantResponseMock.mockResolvedValueOnce({
      messageId: "assistant-soft-error",
      status: "error",
      error: {
        code: "INVALID_MODEL_OUTPUT",
        message: "پاسخ مدل شامل محتوای قابل‌نمایش معتبر نبود.",
        retryable: true,
      },
      response: { version: 1, blocks: [] },
    });

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("Soft error");
    });

    expect(result.current.messages[1]).toMatchObject({
      status: "error",
      errorCode: "INVALID_MODEL_OUTPUT",
      retryable: true,
      errorMessage:
        "پاسخ ساختاریافته‌ی هوش مصنوعی قابل نمایش نبود. می‌توانید دوباره تلاش کنید.",
    });
  });

  it("does not retry a soft error marked non-retryable", async () => {
    fetchAssistantResponseMock.mockResolvedValueOnce({
      messageId: "assistant-soft-non-retryable",
      status: "error",
      error: {
        code: "INVALID_PROVIDER_RESPONSE",
        message: "AI service returned an invalid response.",
        retryable: false,
      },
      response: { version: 1, blocks: [] },
    });

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("No soft retry");
    });

    const assistant = result.current.messages[1];
    expect(assistant.retryable).toBe(false);
    await act(async () => {
      await result.current.retryAssistant(assistant.id);
    });
    expect(fetchAssistantResponseMock).toHaveBeenCalledTimes(1);
  });

  it("does not retry a non-retryable backend error", async () => {
    fetchAssistantResponseMock.mockRejectedValueOnce(
      new ChatApiError("Invalid output", 502, {
        code: "INVALID_PROVIDER_RESPONSE",
        retryable: false,
      })
    );

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("Do not retry");
    });

    const assistant = result.current.messages[1];
    expect(assistant).toMatchObject({
      status: "error",
      retryable: false,
    });
    await act(async () => {
      await result.current.retryAssistant(assistant.id);
    });
    expect(fetchAssistantResponseMock).toHaveBeenCalledTimes(1);
  });

  it("renders validated streaming progress before the final response", async () => {
    let resolveResponse: (value: {
      messageId: string;
      response: {
        version: 1;
        blocks: { type: "text"; content: string }[];
      };
    }) => void = () => {
      throw new Error("Streaming response resolver was not initialized.");
    };
    fetchAssistantResponseMock.mockImplementationOnce((_args, options) => {
      options.onProgress({
        messageId: "stream-message",
        status: "streaming",
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Partial response" }],
        },
      });
      return new Promise((resolve) => {
        resolveResponse = resolve;
      });
    });

    const { result } = renderHook(() => useChatSession());
    let sendPromise: Promise<void> | undefined;
    act(() => {
      sendPromise = result.current.sendMessage("Stream this");
    });

    await waitFor(() => {
      expect(result.current.messages[1]).toMatchObject({
        status: "streaming",
        content: {
          blocks: [{ type: "text", content: "Partial response" }],
        },
      });
    });

    await act(async () => {
      resolveResponse({
        messageId: "stream-message",
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Complete response" }],
        },
      });
      await sendPromise;
    });
    expect(result.current.messages[1].status).toBe("complete");
    expect(result.current.messages[1].content.blocks).toEqual([
      { type: "text", content: "Complete response" },
    ]);
  });

  it("aborts an active streaming request when cancelled", async () => {
    fetchAssistantResponseMock.mockImplementationOnce(
      (_args, options) =>
        new Promise((_resolve, reject) => {
          options.signal.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        })
    );

    const { result } = renderHook(() => useChatSession());
    let sendPromise: Promise<void> | undefined;
    act(() => {
      sendPromise = result.current.sendMessage("Cancel this");
    });
    await waitFor(() => expect(result.current.isLoading).toBe(true));

    act(() => result.current.cancelRequest());
    await act(async () => {
      await sendPromise;
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.messages).toHaveLength(2);
    expect(result.current.messages[1]).toMatchObject({
      role: "assistant",
      status: "cancelled",
      errorCode: "USER_CANCELLED",
      errorMessage: "تولید پاسخ متوقف شد.",
      retryable: true,
    });
  });

  it("keeps streamed partial text when the user stops generation", async () => {
    fetchAssistantResponseMock.mockImplementationOnce((_args, options) => {
      options.onProgress?.({
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Partial text" }],
        },
      });
      return new Promise((_resolve, reject) => {
        options.signal.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
      });
    });

    const { result } = renderHook(() => useChatSession());
    let sendPromise: Promise<void> | undefined;
    act(() => {
      sendPromise = result.current.sendMessage("Stop mid stream");
    });
    await waitFor(() =>
      expect(result.current.messages[1]?.content.blocks).toEqual([
        { type: "text", content: "Partial text" },
      ])
    );

    act(() => result.current.cancelRequest());
    await act(async () => {
      await sendPromise;
    });

    expect(result.current.messages[1]).toMatchObject({
      status: "cancelled",
      content: {
        version: 1,
        blocks: [{ type: "text", content: "Partial text" }],
      },
    });
  });

  it("marks in-band server cancellation as cancelled instead of error", async () => {
    fetchAssistantResponseMock.mockRejectedValueOnce(
      new ChatApiError("پاسخ توسط سرویس لغو شد.", 499, {
        code: "CANCELLED",
        retryable: false,
      })
    );

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("Server cancels");
    });

    expect(result.current.messages[1]).toMatchObject({
      status: "cancelled",
      errorCode: "CANCELLED",
      retryable: false,
    });
    expect(result.current.isLoading).toBe(false);
  });

  it("allows sending a new message after cancellation", async () => {
    fetchAssistantResponseMock
      .mockImplementationOnce((_args, options) => {
        return new Promise((_resolve, reject) => {
          options.signal.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        });
      })
      .mockResolvedValueOnce({
        messageId: "after-cancel",
        response: {
          version: 1,
          blocks: [{ type: "text", content: "After cancel" }],
        },
      });

    const { result } = renderHook(() => useChatSession());
    act(() => {
      void result.current.sendMessage("First");
    });
    await waitFor(() => expect(result.current.isLoading).toBe(true));
    act(() => result.current.cancelRequest());
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.sendMessage("Second");
    });

    expect(result.current.messages).toHaveLength(4);
    expect(result.current.messages[3]).toMatchObject({
      status: "complete",
      content: {
        version: 1,
        blocks: [{ type: "text", content: "After cancel" }],
      },
    });
  });

  it("reuses the same idempotency key and prepared payload for the same attempt", async () => {
    const keys: string[] = [];
    const requests: ChatApiRequest[] = [];
    fetchAssistantResponseMock.mockImplementation((args, options) => {
      keys.push(options.idempotencyKey);
      requests.push(prepareMockRequest(args, options));
      if (keys.length === 1) {
        return Promise.reject(new Error("Temporary API failure"));
      }
      return Promise.resolve({
        messageId: "retry-ok",
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Retried" }],
        },
      });
    });

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("Idempotency check");
    });
    const assistant = result.current.messages[1];
    await act(async () => {
      await result.current.retryAssistant(assistant.id);
    });

    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(/^chat_/);
    expect(keys[1]).toBe(keys[0]);
    expect(requests[1]).toEqual(requests[0]);
    expect(fetchAssistantResponseMock.mock.calls[1][1].preparedRequest).toEqual(
      requests[0]
    );
  });

  it("does not re-key or retry a duplicate-request 409", async () => {
    const keys: string[] = [];
    fetchAssistantResponseMock
      .mockImplementationOnce((args, options) => {
        prepareMockRequest(args, options);
        keys.push(options.idempotencyKey);
        return Promise.reject(
          new ChatApiError(
            "این درخواست جریانی قبلاً پذیرفته شده است.",
            409,
            {
              code: "DUPLICATE_STREAM_REQUEST",
              retryable: false,
            }
          )
        );
      })
      .mockImplementationOnce((args, options) => {
        prepareMockRequest(args, options);
        keys.push(options.idempotencyKey);
        return Promise.resolve({
          messageId: "new-message",
          response: {
            version: 1,
            blocks: [{ type: "text", content: "New attempt" }],
          },
        });
      });

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("Potential duplicate");
    });
    const duplicateAssistant = result.current.messages[1];
    expect(duplicateAssistant).toMatchObject({
      errorCode: "DUPLICATE_STREAM_REQUEST",
      retryable: false,
    });

    await act(async () => {
      expect(
        await result.current.retryAssistant(duplicateAssistant.id)
      ).toBe(false);
    });
    expect(fetchAssistantResponseMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.sendMessage("A new message");
    });
    expect(keys).toHaveLength(2);
    expect(keys[1]).not.toBe(keys[0]);
  });

  it("continues Chat when sessionStorage writes fail", async () => {
    const setItemSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("storage unavailable");
      });
    const warningSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchAssistantResponseMock.mockResolvedValue({
      messageId: "assistant-storage-failure",
      response: {
        version: 1,
        blocks: [{ type: "text", content: "Chat still works" }],
      },
    });

    try {
      const { result } = renderHook(() => useChatSession());
      await act(async () => {
        await result.current.sendMessage("Continue without persistence");
      });
      expect(result.current.messages[1].status).toBe("complete");
    } finally {
      setItemSpy.mockRestore();
      warningSpy.mockRestore();
    }
  });

  it("ignores a second retry while the first retry is still pending", async () => {
    let resolveRetry: (value: {
      messageId: string;
      response: { version: 1; blocks: { type: "text"; content: string }[] };
    }) => void = () => {
      throw new Error("Retry response resolver was not initialized.");
    };
    fetchAssistantResponseMock
      .mockImplementationOnce((args, options) => {
        prepareMockRequest(args, options);
        return Promise.reject(new Error("Temporary API failure"));
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveRetry = resolve;
          })
      );

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("Retry guard");
    });
    const failedAssistant = result.current.messages[1];

    let firstRetry: Promise<boolean> | undefined;
    act(() => {
      firstRetry = result.current.retryAssistant(failedAssistant.id);
    });
    await waitFor(() => expect(result.current.isLoading).toBe(true));

    let secondRetryResult = true;
    await act(async () => {
      secondRetryResult = await result.current.retryAssistant(
        failedAssistant.id
      );
    });
    expect(secondRetryResult).toBe(false);
    expect(fetchAssistantResponseMock).toHaveBeenCalledTimes(2);

    await act(async () => {
      resolveRetry({
        messageId: "retry-done",
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Recovered" }],
        },
      });
      await firstRetry;
    });
  });

  it("does not retry a completed assistant message", async () => {
    fetchAssistantResponseMock.mockResolvedValueOnce({
      messageId: "assistant-complete",
      response: {
        version: 1,
        blocks: [{ type: "text", content: "All good" }],
      },
    });

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("Complete message");
    });

    let retryResult = true;
    await act(async () => {
      retryResult = await result.current.retryAssistant(
        result.current.messages[1].id
      );
    });
    expect(retryResult).toBe(false);
    expect(fetchAssistantResponseMock).toHaveBeenCalledTimes(1);
  });

  it("marks a versioned response with message-level error as retryable UI state", async () => {
    fetchAssistantResponseMock.mockResolvedValue({
      messageId: "message-invalid",
      status: "error",
      error: {
        code: "INVALID_MODEL_OUTPUT",
        message: "پاسخ مدل معتبر نبود.",
        retryable: true,
      },
      response: {
        version: 1,
        blocks: [
          { type: "text", content: "بخش نامعتبر قابل نمایش نبود." },
        ],
      },
    });

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("Show the response status");
    });

    expect(result.current.messages[1]).toMatchObject({
      status: "error",
      errorCode: "INVALID_MODEL_OUTPUT",
      retryable: true,
      errorMessage:
        "پاسخ ساختاریافته‌ی هوش مصنوعی قابل نمایش نبود. می‌توانید دوباره تلاش کنید.",
      content: {
        version: 1,
        blocks: [
          { type: "text", content: "بخش نامعتبر قابل نمایش نبود." },
        ],
      },
    });
  });

  it("sends stubbed assistant turns for prior errors with the latest user message", async () => {
    fetchAssistantResponseMock
      .mockRejectedValueOnce(
        new ChatApiError("عدم جواب دهی سرویس هوش مصنوع لطفا دوباره امتحان کنید.", 500, {
          code: "INTERNAL_ERROR",
          retryable: false,
        })
      )
      .mockRejectedValueOnce(
        new ChatApiError("عدم جواب دهی سرویس هوش مصنوع لطفا دوباره امتحان کنید.", 500, {
          code: "INTERNAL_ERROR",
          retryable: false,
        })
      )
      .mockResolvedValueOnce({
        messageId: "after-gibberish",
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Gibberish reply" }],
        },
      });

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("تحلیل اقتصاد ترکیه");
    });
    await act(async () => {
      await result.current.sendMessage("زندگی نامه کریس رونالدو رو بده");
    });
    await act(async () => {
      await result.current.sendMessage("sdfsdfds");
    });

    expect(fetchAssistantResponseMock).toHaveBeenLastCalledWith(
      {
        latestUserMessage: "sdfsdfds",
        history: [
          { role: "user", content: "تحلیل اقتصاد ترکیه" },
          { role: "assistant", content: ASSISTANT_ERROR_HISTORY_STUB },
          { role: "user", content: "زندگی نامه کریس رونالدو رو بده" },
          { role: "assistant", content: ASSISTANT_ERROR_HISTORY_STUB },
          { role: "user", content: "sdfsdfds" },
        ],
      },
      expect.objectContaining({ idempotencyKey: expect.stringMatching(/^chat_/) })
    );
  });

  it("maps a stream timeout error to a retryable assistant error state", async () => {
    fetchAssistantResponseMock.mockRejectedValueOnce(
      new ChatApiError(
        "زمان دریافت پاسخ هوش مصنوعی به پایان رسید. دوباره تلاش کنید.",
        504,
        { code: UPSTREAM_TIMEOUT_CODE, retryable: true }
      )
    );

    const { result } = renderHook(() => useChatSession());
    await act(async () => {
      await result.current.sendMessage("Slow question");
    });

    expect(result.current.messages[1]).toMatchObject({
      status: "error",
      errorCode: UPSTREAM_TIMEOUT_CODE,
      retryable: true,
      errorMessage:
        "زمان دریافت پاسخ هوش مصنوعی به پایان رسید. دوباره تلاش کنید.",
    });
    expect(result.current.isLoading).toBe(false);
  });

  it("uses timeout state instead of user-cancelled when the client watchdog fires", async () => {
    vi.useFakeTimers();
    try {
      fetchAssistantResponseMock.mockImplementationOnce((_args, options) => {
        return new Promise((_resolve, reject) => {
          options.signal.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        });
      });

      const { result } = renderHook(() => useChatSession());
      let sendPromise!: Promise<boolean>;
      await act(async () => {
        sendPromise = result.current.sendMessage("Hang");
        await Promise.resolve();
      });
      expect(result.current.isLoading).toBe(true);

      await act(async () => {
        vi.advanceTimersByTime(CHAT_REQUEST_TIMEOUT_MS);
        await Promise.resolve();
      });
      await act(async () => {
        await sendPromise;
      });

      expect(result.current.messages[1]).toMatchObject({
        status: "error",
        errorCode: UPSTREAM_TIMEOUT_CODE,
        retryable: true,
      });
      expect(result.current.messages[1].status).not.toBe("cancelled");
    } finally {
      vi.useRealTimers();
    }
  });

  it("ignores a late completion after the assistant turn was cancelled", async () => {
    let resolveLate:
      | ((value: {
          messageId: string;
          response: {
            version: 1;
            blocks: { type: "text"; content: string }[];
          };
        }) => void)
      | undefined;

    fetchAssistantResponseMock.mockImplementationOnce((_args, options) => {
      return new Promise((resolve) => {
        resolveLate = resolve;
        options.signal.addEventListener("abort", () => {
          resolve({
            messageId: "aborted-late",
            response: { version: 1, blocks: [{ type: "text", content: "Too late" }] },
          });
        });
      });
    });

    const { result } = renderHook(() => useChatSession());
    let sendPromise!: Promise<boolean>;
    await act(async () => {
      sendPromise = result.current.sendMessage("Slow");
      await Promise.resolve();
    });
    expect(result.current.isLoading).toBe(true);

    act(() => result.current.cancelRequest());
    expect(result.current.messages[1]).toMatchObject({ status: "cancelled" });

    await act(async () => {
      resolveLate?.({
        messageId: "late",
        response: {
          version: 1,
          blocks: [{ type: "text", content: "Too late" }],
        },
      });
      await sendPromise;
    });

    expect(result.current.messages[1]).toMatchObject({ status: "cancelled" });
    expect(result.current.messages[1].content.blocks).toEqual([]);
  });

  it("ignores late Conversation and progress callbacks after starting a new chat", async () => {
    let finishOldRequest: (() => void) | undefined;
    fetchAssistantResponseMock
      .mockImplementationOnce((_args, options) => {
        return new Promise((resolve) => {
          finishOldRequest = () => {
            options.onConversationId?.(
              "00000000-0000-4000-8000-000000000099"
            );
            options.onProgress?.({
              response: {
                version: 1,
                blocks: [{ type: "text", content: "Late old response" }],
              },
            });
            resolve({
              messageId: "old-response",
              response: {
                version: 1,
                blocks: [{ type: "text", content: "Late old response" }],
              },
            });
          };
        });
      })
      .mockImplementationOnce(async (args, options) => {
        prepareMockRequest(args, options);
        return {
          messageId: "new-response",
          response: {
            version: 1,
            blocks: [{ type: "text", content: "Current response" }],
          },
        };
      });

    const { result } = renderHook(() => useChatSession());
    let oldRequest: Promise<boolean> | undefined;
    act(() => {
      oldRequest = result.current.sendMessage("Old conversation");
    });
    await waitFor(() => expect(result.current.isLoading).toBe(true));

    act(() => result.current.startNewChat());
    await act(async () => {
      await result.current.sendMessage("New conversation");
    });
    finishOldRequest?.();
    await act(async () => {
      await oldRequest;
    });

    expect(result.current.messages.map((message) => message.id)).toHaveLength(2);
    expect(result.current.messages[1].content.blocks).toEqual([
      { type: "text", content: "Current response" },
    ]);
    expect(loadChatSession()?.conversationId).toBe(TEST_CONVERSATION_ID);
  });

  it("pins an external conversationId and uses scoped session storage", async () => {
    const PINNED_ID = "00000000-0000-4000-8000-000000000099";
    const scope = "evaluation-self-assessment:assignment-1";

    fetchAssistantResponseMock.mockImplementationOnce(async (args, options) => {
      prepareMockRequest(args, {
        ...options,
        preparedRequest: {
          messages: [{ role: "user", content: args.latestUserMessage }],
          conversationId: PINNED_ID,
        },
      });
      return {
        messageId: "assistant-response",
        response: {
          version: 1,
          blocks: [{ type: "text", content: "OK" }],
        },
      };
    });

    const session = renderHook(() =>
      useChatSession("user-1", {
        conversationId: PINNED_ID,
        storageScope: scope,
        lockConversation: true,
      }),
    );

    await waitFor(() => {
      expect(session.result.current.isHydrated).toBe(true);
    });

    await act(async () => {
      await session.result.current.sendMessage("سلام");
    });

    await waitFor(() => {
      expect(session.result.current.messages).toHaveLength(2);
    });

    expect(
      loadChatSession({ ownerId: "user-1", scope })?.conversationId,
    ).toBe(PINNED_ID);
    expect(loadChatSession({ ownerId: "user-1" })?.conversationId).not.toBe(
      PINNED_ID,
    );

    await act(() => {
      session.result.current.startNewChat();
    });

    expect(
      loadChatSession({ ownerId: "user-1", scope })?.conversationId,
    ).toBe(PINNED_ID);
    expect(session.result.current.messages).toHaveLength(0);
  });
});
