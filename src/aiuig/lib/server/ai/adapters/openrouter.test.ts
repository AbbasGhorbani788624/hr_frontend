import { describe, expect, it, vi } from "vitest";
import {
  createOpenRouterAdapter,
} from "@/lib/server/ai/adapters/openrouter";
import type { AIProviderConfig } from "@/lib/server/ai/config";
import type { GenerateInput } from "@/lib/server/ai/types";

const config: AIProviderConfig = {
  anthropicApiKey: "test-chat-key",
  anthropicBaseURL: "https://api.gapgpt.ir/v1",
  anthropicModel: "qwen3.8-flash",
};

const input: GenerateInput = {
  messages: [{ role: "user", content: "Create a greeting" }],
  systemPrompt: "Return content blocks.",
};

const payload = { blocks: [{ type: "text", content: "Hello" }] };

describe("createOpenRouterAdapter", () => {
  it("uses Chat Completions with Bearer auth and extracts the function payload", async () => {
    let requestedURL: RequestInfo | URL | undefined;
    let requestedInit: RequestInit | undefined;
    const fetchImpl = vi.fn(
      async (url: RequestInfo | URL, init?: RequestInit) => {
        requestedURL = url;
        requestedInit = init;
        return new Response(
          JSON.stringify({
            id: "chatcmpl_test",
            choices: [
              {
                finish_reason: "tool_calls",
                message: {
                  tool_calls: [
                    {
                      type: "function",
                      function: {
                        name: "submit_content_blocks",
                        arguments: JSON.stringify(payload),
                      },
                    },
                  ],
                },
              },
            ],
            usage: { prompt_tokens: 10, completion_tokens: 8 },
          }),
          { status: 200 }
        );
      }
    );
    const adapter = createOpenRouterAdapter({ config, fetch: fetchImpl });

    const result = await adapter.generate(input);

    expect(requestedURL).toBe("https://api.gapgpt.ir/v1/chat/completions");
    expect(requestedInit).toEqual(
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-chat-key",
          "Content-Type": "application/json",
        }),
      })
    );
    const requestBody = JSON.parse(String(requestedInit?.body)) as {
      model: string;
      messages: Array<{ role: string; content: string }>;
      tools: Array<{ type: string; function: { parameters: object } }>;
      tool_choice: { type: string; function: { name: string } };
    };
    expect(requestBody.model).toBe("qwen3.8-flash");
    expect(requestBody.messages).toEqual([
      { role: "system", content: input.systemPrompt },
      ...input.messages,
    ]);
    expect(requestBody.tools[0]?.type).toBe("function");
    expect(requestBody.tool_choice.function.name).toBe(
      "submit_content_blocks"
    );
    expect(result.payload).toEqual(payload);
    expect(result.usage).toEqual({ inputTokens: 10, outputTokens: 8 });
    expect(result.metadata?.provider).toBe("chat");
  });

  it("accepts a complete Chat Completions endpoint in the base URL", async () => {
    let requestedURL: RequestInfo | URL | undefined;
    const fetchImpl = vi.fn(async (url: RequestInfo | URL) => {
      requestedURL = url;
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify(payload),
              },
            },
          ],
        }),
        { status: 200 }
      );
    });
    const adapter = createOpenRouterAdapter({
      config: {
        ...config,
        anthropicBaseURL: "https://api.gapgpt.ir/v1/chat/completions",
      },
      fetch: fetchImpl,
    });

    await adapter.generate(input);

    expect(requestedURL).toBe("https://api.gapgpt.ir/v1/chat/completions");
  });

  it.each([
    { status: 401, code: "PROVIDER_AUTH_ERROR" },
    { status: 403, code: "PROVIDER_AUTH_ERROR" },
    { status: 404, code: "PROVIDER_UNAVAILABLE" },
  ])("preserves HTTP $status and sanitized provider message", async ({
    status,
    code,
  }) => {
    const adapter = createOpenRouterAdapter({
      config,
      fetch: async () =>
        new Response(
          JSON.stringify({
            error: {
              message: "Invalid API key sk-or-v1-test-secret-value",
            },
          }),
          { status }
        ),
    });

    await expect(adapter.generate(input)).rejects.toMatchObject({
      code,
      httpStatus: status,
      providerMessage: "Invalid API key [redacted]",
    });
  });

  it("does not log arbitrary JSON when the provider message is absent", async () => {
    const adapter = createOpenRouterAdapter({
      config,
      fetch: async () =>
        new Response(JSON.stringify({ diagnostic: "not for logs" }), {
          status: 401,
        }),
    });

    await expect(adapter.generate(input)).rejects.toMatchObject({
      httpStatus: 401,
      providerMessage: undefined,
    });
  });

  it("fails before making a request when the server key is missing", async () => {
    const fetchImpl = vi.fn();
    const adapter = createOpenRouterAdapter({
      config: { ...config, anthropicApiKey: undefined },
      fetch: fetchImpl,
    });

    await expect(adapter.generate(input)).rejects.toMatchObject({
      code: "PROVIDER_UNAVAILABLE",
      reason: "missing_credentials",
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
