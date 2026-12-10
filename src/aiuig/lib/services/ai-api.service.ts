import axios from "axios";
import { z } from "zod";
import {
  SUPPORTED_AI_RESPONSE_SCHEMA_VERSIONS,
  aiResponseBlockSchema,
  aiResponseMessageSchema,
  chatApiErrorResponseSchema,
  type ChatApiRequest,
} from "@/lib/schemas/chat-api.schema";
import {
  adaptChatApiResponse,
  type AdaptedChatResponse,
} from "@/lib/adapters/chat-response.adapter";
import { api } from "../../../lib/api";
import { getChatErrorMessage } from "@/lib/chat-errors";

const streamEventFields = {
  schemaVersion: z.enum(SUPPORTED_AI_RESPONSE_SCHEMA_VERSIONS),
  requestId: z.string().min(1).max(128),
  messageId: z.string().min(1).max(128),
  sequence: z.number().int().positive(),
};

const streamErrorSchema = z.object({
  code: z.string().min(1).max(100),
  message: z.string().min(1).max(500),
  retryable: z.boolean(),
});

const streamEventSchema = z.discriminatedUnion("event", [
  z.object({
    ...streamEventFields,
    event: z.literal("message.started"),
    payload: z.object({
      status: z.literal("streaming"),
      metadata: z.record(z.string(), z.unknown()),
    }),
  }),
  z.object({
    ...streamEventFields,
    event: z.literal("block.started"),
    payload: z.object({
      blockId: z.string().min(1).max(128),
      type: z.string().min(1).max(64),
      status: z.literal("streaming"),
    }),
  }),
  z.object({
    ...streamEventFields,
    event: z.literal("block.delta"),
    payload: z.object({
      blockId: z.string().min(1).max(128),
      offset: z.number().int().nonnegative(),
      delta: z.object({ text: z.string() }),
    }),
  }),
  z.object({
    ...streamEventFields,
    event: z.literal("block.completed"),
    payload: z.object({ block: aiResponseBlockSchema }),
  }),
  z.object({
    ...streamEventFields,
    event: z.literal("block.invalid"),
    payload: z.object({ block: aiResponseBlockSchema }),
  }),
  z.object({
    ...streamEventFields,
    event: z.literal("message.completed"),
    payload: z.object({ message: aiResponseMessageSchema }),
  }),
  z.object({
    ...streamEventFields,
    event: z.literal("message.error"),
    payload: z.object({
      status: z.literal("error").optional(),
      message: aiResponseMessageSchema.optional(),
      error: streamErrorSchema,
    }),
  }),
  z.object({
    ...streamEventFields,
    event: z.literal("message.cancelled"),
    payload: z.object({ status: z.literal("cancelled") }),
  }),
]);

export type AIStreamEvent = z.infer<typeof streamEventSchema>;

function getApiErrorMessage(
  message: string | undefined,
  status: number,
  code?: string
): string {
  return getChatErrorMessage({ code, message, httpStatus: status });
}

export class ChatApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly retryable?: boolean;

  constructor(
    message: string,
    status: number,
    details?: { code?: string; retryable?: boolean }
  ) {
    super(message);
    this.name = "ChatApiError";
    this.status = status;
    this.code = details?.code;
    this.retryable = details?.retryable ?? false;
  }
}

const chatConversationResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    conversationId: z.string().uuid(),
    createdAt: z.string().datetime(),
  }),
});

export async function createChatConversation(options?: {
  signal?: AbortSignal;
}): Promise<string> {
  try {
    const response = await api.post<unknown>(
      "/chat/conversations",
      {},
      { signal: options?.signal }
    );
    const parsed = chatConversationResponseSchema.safeParse(response.data);
    if (!parsed.success) {
      throw new ChatApiError("شناسه گفت‌وگو از سرور معتبر نیست.", 502, {
        code: "INVALID_CONVERSATION_RESPONSE",
      });
    }
    return parsed.data.data.conversationId;
  } catch (error) {
    if (error instanceof ChatApiError) throw error;
    if (options?.signal?.aborted) {
      throw new DOMException("The operation was aborted.", "AbortError");
    }
    if (!axios.isAxiosError(error)) throw error;

    const parsed = chatApiErrorResponseSchema.safeParse(error.response?.data);
    const structuredError =
      parsed.success && "schemaVersion" in parsed.data
        ? parsed.data.error
        : undefined;
    const message =
      parsed.success && "schemaVersion" in parsed.data
        ? parsed.data.error.message
        : undefined;
    const status = error.response?.status ?? 500;
    throw new ChatApiError(
      getChatErrorMessage({
        code: structuredError?.code,
        message,
        httpStatus: status,
      }),
      status,
      structuredError
        ? {
            code: structuredError.code,
            retryable: structuredError.retryable,
          }
        : undefined
    );
  }
}

type StreamOptions = {
  signal?: AbortSignal;
  idempotencyKey: string;
  fetchImpl?: typeof fetch;
  onEvent?: (event: AIStreamEvent) => void;
};

type SSEFrame = {
  id?: string;
  event?: string;
  data: string;
};

async function* readSSEFrames(
  body: ReadableStream<Uint8Array>,
  signal?: AbortSignal
): AsyncGenerator<SSEFrame> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let ended = false;
  let streamError: unknown;
  let cleanupError: unknown;

  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      if (done) {
        ended = true;
        if (buffer.trim() && !signal?.aborted) {
          throw new ChatApiError("پاسخ جریانی ناقص دریافت شد.", 502, {
            code: "TRUNCATED_STREAM",
          });
        }
        break;
      }

      let separatorIndex = buffer.search(/\r?\n\r?\n/);
      while (separatorIndex >= 0) {
        const separator = buffer.slice(separatorIndex).match(/^\r?\n\r?\n/)?.[0];
        if (!separator) break;
        const frameText = buffer.slice(0, separatorIndex);
        buffer = buffer.slice(separatorIndex + separator.length);
        const frame: SSEFrame = { data: "" };
        const dataLines: string[] = [];

        for (const line of frameText.split(/\r?\n/)) {
          if (!line || line.startsWith(":")) continue;
          const colon = line.indexOf(":");
          const field = colon < 0 ? line : line.slice(0, colon);
          const fieldValue =
            colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
          if (field === "id" && !fieldValue.includes("\0")) frame.id = fieldValue;
          if (field === "event") frame.event = fieldValue;
          if (field === "data") dataLines.push(fieldValue);
        }
        frame.data = dataLines.join("\n");
        if (dataLines.length) yield frame;
        separatorIndex = buffer.search(/\r?\n\r?\n/);
      }
    }
  } catch (error) {
    streamError = error;
  } finally {
    if (!ended) {
      try {
        await reader.cancel();
      } catch (error) {
        cleanupError = error;
      }
    }
    reader.releaseLock();
  }

  if (streamError !== undefined) {
    if (
      streamError instanceof ChatApiError ||
      signal?.aborted ||
      (streamError instanceof Error && streamError.name === "AbortError")
    ) {
      throw streamError;
    }
    throw new ChatApiError("اتصال به سرویس گفت‌وگو برقرار نشد.", 500, {
      code: "STREAM_CONNECTION_FAILURE",
      retryable: true,
    });
  }
  if (cleanupError !== undefined && !signal?.aborted) {
    if (cleanupError instanceof ChatApiError) throw cleanupError;
    throw new ChatApiError("اتصال به سرویس گفت‌وگو برقرار نشد.", 500, {
      code: "STREAM_CONNECTION_FAILURE",
      retryable: true,
    });
  }

  if (signal?.aborted) {
    throw new DOMException("The operation was aborted.", "AbortError");
  }
}

function getStreamErrorStatus(code: string | undefined): number {
  switch (code) {
    case "RATE_LIMITED":
      return 429;
    case "UPSTREAM_TIMEOUT":
      return 504;
    case "AI_SERVICE_NOT_CONFIGURED":
      return 503;
    case "CANCELLED":
      return 499;
    default:
      return 502;
  }
}

function getStreamErrorMessage(
  code: string,
  message: string,
  status: number
): string {
  return getChatErrorMessage({ code, message, httpStatus: status });
}

function getRequestHeaders(idempotencyKey: string): Headers {
  const headers = new Headers({
    Accept: "text/event-stream",
    "Content-Type": "application/json",
    "Idempotency-Key": idempotencyKey,
  });
  if (typeof window !== "undefined") {
    const companyId = window.localStorage.getItem("hr.selectedCompanyId");
    if (companyId?.trim()) headers.set("X-Company-Id", companyId.trim());
  }
  return headers;
}

async function requestChatStream(
  request: ChatApiRequest,
  options: StreamOptions,
  allowSessionRefresh: boolean
): Promise<Response> {
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const response = await fetchImpl(api.getUri({ url: "/chat/stream" }), {
    method: "POST",
    credentials: "include",
    headers: getRequestHeaders(options.idempotencyKey),
    body: JSON.stringify(request),
    signal: options.signal,
  });
  if (response.status === 401 && allowSessionRefresh) {
    await api.post("/auth/refresh");
    return requestChatStream(request, options, false);
  }
  return response;
}

async function throwStreamHttpError(response: Response): Promise<never> {
  let message: string | undefined;
  let code: string | undefined;
  let retryable: boolean | undefined;
  try {
    const parsed = chatApiErrorResponseSchema.safeParse(await response.json());
    if (parsed.success) {
      if ("schemaVersion" in parsed.data) {
        message = parsed.data.error.message;
        code = parsed.data.error.code;
        retryable = parsed.data.error.retryable;
      } else {
        message = parsed.data.error;
      }
    }
  } catch {
    message = undefined;
  }
  throw new ChatApiError(
    getApiErrorMessage(message, response.status, code),
    response.status,
    { code, retryable }
  );
}

export async function fetchChatApiStreamResponse(
  request: ChatApiRequest,
  options: StreamOptions
): Promise<AdaptedChatResponse> {
  let response: Response;
  try {
    response = await requestChatStream(request, options, true);
  } catch (error) {
    if (options.signal?.aborted || (error instanceof Error && error.name === "AbortError")) {
      throw error;
    }
    if (error instanceof ChatApiError) throw error;
    if (axios.isAxiosError(error)) {
      const parsed = chatApiErrorResponseSchema.safeParse(error.response?.data);
      const structuredError =
        parsed.success && "schemaVersion" in parsed.data
          ? parsed.data.error
          : undefined;
      const message = parsed.success
        ? "schemaVersion" in parsed.data
          ? parsed.data.error.message
          : parsed.data.error
        : undefined;
      const status = error.response?.status ?? 500;
      throw new ChatApiError(
        getChatErrorMessage({
          code: structuredError?.code,
          message,
          httpStatus: status,
        }),
        status,
        structuredError
          ? {
              code: structuredError.code,
              retryable: structuredError.retryable,
            }
          : undefined
      );
    }
    throw new ChatApiError("اتصال به سرویس گفت‌وگو برقرار نشد.", 500, {
      code: "STREAM_CONNECTION_FAILURE",
      retryable: true,
    });
  }
  if (!response.ok) return throwStreamHttpError(response);
  if (!response.headers.get("content-type")?.includes("text/event-stream")) {
    throw new ChatApiError("قالب پاسخ جریانی معتبر نیست.", 502, {
      code: "INVALID_STREAM_CONTENT_TYPE",
    });
  }
  if (!response.body) {
    throw new ChatApiError("جریان پاسخ خالی است.", 502, {
      code: "EMPTY_STREAM",
    });
  }

  let requestId: string | undefined;
  let messageId: string | undefined;
  let lastSequence = 0;
  let started = false;
  const blockTypes = new Map<string, string>();
  const blockTextOffsets = new Map<string, number>();

  for await (const frame of readSSEFrames(response.body, options.signal)) {
    let raw: unknown;
    try {
      raw = JSON.parse(frame.data);
    } catch {
      throw new ChatApiError("رویداد جریانی معتبر نیست.", 502, {
        code: "INVALID_STREAM_EVENT",
      });
    }
    const parsed = streamEventSchema.safeParse(raw);
    if (!parsed.success) {
      throw new ChatApiError("ساختار رویداد جریانی معتبر نیست.", 502, {
        code: "INVALID_STREAM_EVENT",
      });
    }
    const event = parsed.data;
    if (frame.event !== event.event) {
      throw new ChatApiError("نام رویداد جریانی ناسازگار است.", 502, {
        code: "STREAM_EVENT_MISMATCH",
      });
    }
    if (event.sequence <= lastSequence) continue;
    if (event.sequence !== lastSequence + 1) {
      throw new ChatApiError("ترتیب رویدادهای جریانی ناقص است.", 502, {
        code: "STREAM_SEQUENCE_GAP",
      });
    }
    if (frame.id !== `${event.requestId}:${event.sequence}`) {
      throw new ChatApiError("شناسه رویداد جریانی معتبر نیست.", 502, {
        code: "INVALID_STREAM_EVENT_ID",
      });
    }
    if (!started) {
      if (event.event !== "message.started" || event.sequence !== 1) {
        throw new ChatApiError("شروع جریان پاسخ دریافت نشد.", 502, {
          code: "MISSING_MESSAGE_START",
        });
      }
      requestId = event.requestId;
      messageId = event.messageId;
      started = true;
    } else if (
      event.requestId !== requestId ||
      event.messageId !== messageId
    ) {
      throw new ChatApiError("شناسه پیام در جریان تغییر کرد.", 502, {
        code: "STREAM_MESSAGE_MISMATCH",
      });
    }

    lastSequence = event.sequence;
    if (event.event === "block.started") {
      if (blockTypes.has(event.payload.blockId)) {
        throw new ChatApiError("بلوک تکراری در جریان پاسخ دریافت شد.", 502, {
          code: "DUPLICATE_BLOCK",
        });
      }
      blockTypes.set(event.payload.blockId, event.payload.type);
    }
    if (event.event === "block.delta") {
      const { blockId, offset, delta } = event.payload;
      const expectedOffset = blockTextOffsets.get(blockId) ?? 0;
      if (blockTypes.get(blockId) !== "text" || offset !== expectedOffset) {
        throw new ChatApiError("ترتیب بخش‌های متن جریانی معتبر نیست.", 502, {
          code: "INVALID_BLOCK_DELTA",
        });
      }
      blockTextOffsets.set(blockId, expectedOffset + Array.from(delta.text).length);
    }
    if (
      event.event === "block.completed" ||
      event.event === "block.invalid"
    ) {
      const block = event.payload.block;
      if (blockTypes.get(block.id) !== block.type) {
        throw new ChatApiError("شناسه بلوک نهایی با جریان سازگار نیست.", 502, {
          code: "STREAM_BLOCK_MISMATCH",
        });
      }
      if (
        event.event === "block.completed" &&
        block.type === "text" &&
        typeof block.content === "string" &&
        blockTextOffsets.has(block.id) &&
        blockTextOffsets.get(block.id) !== Array.from(block.content).length
      ) {
        throw new ChatApiError("متن نهایی با بخش‌های دریافتی سازگار نیست.", 502, {
          code: "STREAM_TEXT_MISMATCH",
        });
      }
    }
    options.onEvent?.(event);

    if (event.event === "message.error") {
      const errorValue = event.payload.error;
      const status = getStreamErrorStatus(errorValue.code);
      throw new ChatApiError(
        getStreamErrorMessage(errorValue.code, errorValue.message, status),
        status,
        { code: errorValue.code, retryable: errorValue.retryable }
      );
    }
    if (event.event === "message.cancelled") {
      throw new ChatApiError("پاسخ توسط سرویس لغو شد.", 499, {
        code: "CANCELLED",
        retryable: false,
      });
    }
    if (event.event === "message.completed") {
      const finalMessage = aiResponseMessageSchema.safeParse(
        event.payload.message
      );
      if (
        !finalMessage.success ||
        finalMessage.data.status !== "complete" ||
        finalMessage.data.requestId !== requestId ||
        finalMessage.data.messageId !== messageId
      ) {
        throw new ChatApiError("پاسخ نهایی جریان معتبر نیست.", 502, {
          code: "INVALID_FINAL_MESSAGE",
        });
      }
      const adapted = adaptChatApiResponse(finalMessage.data);
      if (!adapted.success) throw new ChatApiError(adapted.error, 502);
      return adapted.data;
    }
  }

  if (options.signal?.aborted) {
    throw new DOMException("The operation was aborted.", "AbortError");
  }

  throw new ChatApiError("جریان پاسخ پیش از تکمیل پایان یافت.", 502, {
    code: "INCOMPLETE_STREAM",
  });
}

export async function fetchChatApiResponse(
  request: ChatApiRequest,
  options?: { signal?: AbortSignal }
): Promise<AdaptedChatResponse> {
  try {
    const response = await api.post<unknown>("/chat", request, {
      signal: options?.signal,
    });
    const adapted = adaptChatApiResponse(response.data);
    if (!adapted.success) throw new ChatApiError(adapted.error, 502);
    return adapted.data;
  } catch (error) {
    if (error instanceof ChatApiError) {
      throw error;
    }
    if (!axios.isAxiosError(error)) {
      throw error;
    }

    const err = chatApiErrorResponseSchema.safeParse(error.response?.data);
    const structuredError =
      err.success && typeof err.data.error !== "string" ? err.data.error : undefined;
    const message = error.response
      ? getChatErrorMessage({
          code: structuredError?.code,
          message: err.success
            ? typeof err.data.error === "string"
              ? err.data.error
              : err.data.error.message
            : undefined,
          httpStatus: error.response.status,
        })
      : "اتصال به سرویس گفت‌وگو برقرار نشد.";
    throw new ChatApiError(message, error.response?.status ?? 500, {
      code: structuredError?.code,
      retryable: structuredError?.retryable,
    });
  }
}
