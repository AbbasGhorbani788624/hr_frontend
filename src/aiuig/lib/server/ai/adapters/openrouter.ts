import "server-only";

import { ProviderError } from "@/lib/server/ai/errors";
import { getAIProviderConfig, type AIProviderConfig } from "@/lib/server/ai/config";
import { extractJsonObject } from "@/lib/server/ai/parse-model-blocks";
import {
  SUBMIT_BLOCKS_TOOL_NAME,
  submitBlocksToolSpec,
} from "@/lib/server/ai/submit-blocks-tool";
import type {
  AIProvider,
  GenerateInput,
  ProviderRawResult,
} from "@/lib/server/ai/types";

const MAX_OUTPUT_TOKENS = 4096;
const REQUEST_TIMEOUT_MS = 60_000;

type OpenRouterResponse = {
  id?: string;
  choices?: Array<{
    finish_reason?: string | null;
    message?: {
      content?: string | null;
      tool_calls?: Array<{
        type?: string;
        function?: {
          name?: string;
          arguments?: string;
        };
      }>;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
};

type OpenRouterMessage = NonNullable<
  NonNullable<OpenRouterResponse["choices"]>[number]["message"]
>;

export type OpenRouterAdapterDeps = {
  config?: AIProviderConfig;
  fetch?: typeof globalThis.fetch;
};

function getChatCompletionsURL(baseURL: string): string {
  const normalized = baseURL.replace(/\/+$/, "");
  if (normalized.endsWith("/chat/completions")) return normalized;
  if (normalized.endsWith("/v1")) return `${normalized}/chat/completions`;
  if (normalized.endsWith("/api")) {
    return `${normalized}/v1/chat/completions`;
  }
  return `${normalized}/api/v1/chat/completions`;
}

function mapHTTPError(
  status: number,
  providerMessage?: string
): ProviderError {
  if (status === 401 || status === 403) {
    return new ProviderError(
      "OpenRouter authentication failed.",
      "PROVIDER_AUTH_ERROR",
      undefined,
      status,
      providerMessage
    );
  }
  if (status === 429) {
    return new ProviderError(
      "OpenRouter rate limit exceeded.",
      "PROVIDER_RATE_LIMIT",
      undefined,
      status,
      providerMessage
    );
  }
  if (status === 404) {
    return new ProviderError(
      "Configured OpenRouter model is not available.",
      "PROVIDER_UNAVAILABLE",
      "invalid_model",
      status,
      providerMessage
    );
  }
  return new ProviderError(
    "OpenRouter request failed.",
    "PROVIDER_UNAVAILABLE",
    "provider",
    status,
    providerMessage
  );
}

function sanitizeProviderMessage(message: string, apiKey: string): string {
  return message
    .split(apiKey)
    .join("[redacted]")
    .replace(/\bBearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/\bsk-(?:or-v1-)?[A-Za-z0-9_-]{8,}\b/g, "[redacted]")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, 400);
}

async function readProviderErrorMessage(
  response: Response,
  apiKey: string
): Promise<string | undefined> {
  let responseText: string;
  try {
    responseText = await response.text();
  } catch {
    return undefined;
  }

  let message: string;
  try {
    const body: unknown = JSON.parse(responseText);
    if (typeof body !== "object" || body === null || !("error" in body)) {
      return undefined;
    }
    const providerError = (body as { error?: unknown }).error;
    if (
      typeof providerError === "object" &&
      providerError !== null &&
      "message" in providerError &&
      typeof (providerError as { message?: unknown }).message === "string"
    ) {
      message = (providerError as { message: string }).message;
    } else if (typeof providerError === "string") {
      message = providerError;
    } else {
      return undefined;
    }
  } catch {
    message = responseText;
  }

  const sanitized = sanitizeProviderMessage(message, apiKey);
  return sanitized || undefined;
}

function parseResponse(value: unknown): OpenRouterResponse {
  if (typeof value !== "object" || value === null) {
    throw new ProviderError(
      "OpenRouter returned an invalid response.",
      "INVALID_MODEL_RESPONSE"
    );
  }
  return value as OpenRouterResponse;
}

function extractPayload(message: OpenRouterMessage | undefined): unknown | null {
  if (!message) return null;

  const toolCall = message.tool_calls?.find(
    (call) =>
      call.type === "function" &&
      call.function?.name === SUBMIT_BLOCKS_TOOL_NAME
  );
  if (toolCall?.function?.arguments) {
    try {
      return JSON.parse(toolCall.function.arguments) as unknown;
    } catch {
      return null;
    }
  }

  return message.content ? extractJsonObject(message.content) : null;
}

function toOpenRouterTool() {
  return {
    type: "function",
    function: {
      name: submitBlocksToolSpec.name,
      description: submitBlocksToolSpec.description,
      parameters: submitBlocksToolSpec.parameters,
    },
  };
}

export function createOpenRouterAdapter(
  deps: OpenRouterAdapterDeps = {}
): AIProvider {
  const config = deps.config ?? getAIProviderConfig();
  const fetchImpl = deps.fetch ?? globalThis.fetch;

  return {
    id: "chat",
    async generate(input: GenerateInput): Promise<ProviderRawResult> {
      if (input.signal?.aborted) {
        throw new ProviderError("Request aborted.", "REQUEST_ABORTED");
      }
      if (!config.anthropicApiKey) {
        throw new ProviderError(
          "ANTHROPIC_API_KEY is not configured.",
          "PROVIDER_UNAVAILABLE",
          "missing_credentials"
        );
      }

      const model = input.options?.model ?? config.anthropicModel;
      const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
      const signal = input.signal
        ? AbortSignal.any([input.signal, timeoutSignal])
        : timeoutSignal;

      try {
        const response = await fetchImpl(getChatCompletionsURL(config.anthropicBaseURL), {
          method: "POST",
          headers: {
            Authorization: `Bearer ${config.anthropicApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            max_tokens: input.options?.maxOutputTokens ?? MAX_OUTPUT_TOKENS,
            messages: [
              { role: "system", content: input.systemPrompt },
              ...input.messages,
            ],
            tools: [toOpenRouterTool()],
            tool_choice: {
              type: "function",
              function: { name: SUBMIT_BLOCKS_TOOL_NAME },
            },
          }),
          signal,
        });

        if (!response.ok) {
          const providerMessage = await readProviderErrorMessage(
            response,
            config.anthropicApiKey
          );
          throw mapHTTPError(response.status, providerMessage);
        }

        let body: OpenRouterResponse;
        try {
          body = parseResponse(await response.json());
        } catch (error) {
          if (error instanceof ProviderError) throw error;
          throw new ProviderError(
            "OpenRouter returned an invalid response.",
            "INVALID_MODEL_RESPONSE"
          );
        }

        const choice = body.choices?.[0];
        const payload = extractPayload(choice?.message);
        if (!payload) {
          throw new ProviderError(
            "Model did not return structured blocks.",
            "INVALID_MODEL_RESPONSE"
          );
        }

        return {
          payload,
          usage: {
            inputTokens: body.usage?.prompt_tokens,
            outputTokens: body.usage?.completion_tokens,
          },
          metadata: {
            provider: "chat",
            model,
            id: body.id,
            stopReason: choice?.finish_reason,
            baseURL: config.anthropicBaseURL,
          },
        };
      } catch (error) {
        if (error instanceof ProviderError) throw error;
        if (input.signal?.aborted) {
          throw new ProviderError("Request aborted.", "REQUEST_ABORTED");
        }
        if (
          timeoutSignal.aborted ||
          (error instanceof Error &&
            (error.name === "TimeoutError" ||
              error.message.toLowerCase().includes("timeout")))
        ) {
          throw new ProviderError(
            "OpenRouter request timed out.",
            "PROVIDER_TIMEOUT"
          );
        }
        if (
          error instanceof TypeError ||
          (error instanceof Error && error.message.includes("fetch failed"))
        ) {
          throw new ProviderError(
            "Network error contacting OpenRouter.",
            "PROVIDER_UNAVAILABLE",
            "network"
          );
        }
        throw new ProviderError(
          "Unexpected OpenRouter error.",
          "PROVIDER_UNAVAILABLE",
          "provider"
        );
      }
    },
  };
}
