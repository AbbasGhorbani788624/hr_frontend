import "server-only";

import { randomUUID } from "node:crypto";
import {
  chatApiErrorResponseSchema,
  chatApiRequestSchema,
  chatApiSuccessResponseSchema,
  type ChatApiSuccessResponse,
} from "@/lib/schemas/chat-api.schema";
import { isProviderError, type ProviderError } from "@/lib/server/ai/errors";
import {
  generateContentBlocks,
  type GenerateContentBlocksOptions,
} from "@/lib/server/ai/generate";

const MAX_BODY_BYTES = 100_000;

export type ChatHandlerResult = {
  status: number;
  body: ChatApiSuccessResponse | { error: string };
};

function safeError(message: string, status: number): ChatHandlerResult {
  return {
    status,
    body: chatApiErrorResponseSchema.parse({ error: message }),
  };
}

function mapProviderError(error: ProviderError): ChatHandlerResult {
  console.error("[chat] provider error:", {
    code: error.code,
    httpStatus: error.httpStatus,
    providerMessage: error.providerMessage,
  });

  switch (error.code) {
    case "PROVIDER_UNAVAILABLE":
      if (error.reason === "missing_credentials") {
        return safeError(
          "AI service is not configured. Set ANTHROPIC_API_KEY on the server.",
          503
        );
      }
      if (error.reason === "unimplemented") {
        return safeError(error.message, 503);
      }
      if (error.reason === "invalid_model") {
        return safeError(
          "Configured AI model is unavailable. Check ANTHROPIC_MODEL.",
          502
        );
      }
      if (error.reason === "network") {
        return safeError("Could not reach AI service.", 502);
      }
      return safeError("AI service error.", 502);
    case "PROVIDER_AUTH_ERROR":
      return safeError("AI service authentication failed.", 502);
    case "PROVIDER_RATE_LIMIT":
      return safeError(
        "AI service is temporarily busy. Please retry shortly.",
        429
      );
    case "PROVIDER_TIMEOUT":
    case "REQUEST_ABORTED":
      return safeError("AI service timed out. Please retry.", 504);
    case "INVALID_MODEL_RESPONSE":
    case "INVALID_CONTENT_BLOCKS":
      return safeError(
        "AI returned an invalid structured response. Please retry.",
        502
      );
    default:
      return safeError("AI service error.", 502);
  }
}

export async function handleChatRequest(
  req: Request,
  options?: Omit<GenerateContentBlocksOptions, "signal">
): Promise<ChatHandlerResult> {
  const contentLength = req.headers.get("content-length");
  if (contentLength && Number(contentLength) > MAX_BODY_BYTES) {
    return safeError("Request body is too large.", 413);
  }

  let json: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) {
      return safeError("Request body is too large.", 413);
    }
    json = text ? JSON.parse(text) : null;
  } catch {
    return safeError("Invalid JSON body.", 400);
  }

  const parsed = chatApiRequestSchema.safeParse(json);
  if (!parsed.success) {
    return safeError("Invalid request body.", 400);
  }

  try {
    const { blocks } = await generateContentBlocks(parsed.data, {
      ...options,
      signal: req.signal,
    });

    const body = chatApiSuccessResponseSchema.parse({
      messageId: randomUUID(),
      blocks,
    });

    return { status: 200, body };
  } catch (error) {
    if (isProviderError(error)) {
      return mapProviderError(error);
    }

    console.error("[chat] unexpected error");
    return safeError("Internal server error.", 500);
  }
}
