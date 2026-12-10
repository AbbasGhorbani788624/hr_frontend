import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/ai/generate", () => ({
  generateContentBlocks: vi.fn(),
}));

import { handleChatRequest } from "@/lib/server/chat/handle-chat-request";
import { ProviderError } from "@/lib/server/ai/errors";
import { generateContentBlocks } from "@/lib/server/ai/generate";

const generateMock = vi.mocked(generateContentBlocks);

function post(body: unknown) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("handleChatRequest", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it("returns 400 for invalid request bodies", async () => {
    const result = await handleChatRequest(post({ messages: [] }));
    expect(result.status).toBe(400);
    expect(result.body).toEqual(
      expect.objectContaining({ error: expect.any(String) })
    );
  });

  it("returns 503 when API key is missing", async () => {
    generateMock.mockRejectedValueOnce(
      new ProviderError("missing", "PROVIDER_UNAVAILABLE", "missing_credentials")
    );

    const result = await handleChatRequest(
      post({
        messages: [{ role: "user", content: "Hello" }],
      })
    );

    expect(result.status).toBe(503);
  });

  it("logs provider status and message while keeping the response generic", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    generateMock.mockRejectedValueOnce(
      new ProviderError(
        "auth failed",
        "PROVIDER_AUTH_ERROR",
        undefined,
        401,
        "Invalid API key"
      )
    );

    const result = await handleChatRequest(
      post({
        messages: [{ role: "user", content: "Hello" }],
      })
    );

    expect(result).toEqual({
      status: 502,
      body: { error: "AI service authentication failed." },
    });
    expect(log).toHaveBeenCalledWith("[chat] provider error:", {
      code: "PROVIDER_AUTH_ERROR",
      httpStatus: 401,
      providerMessage: "Invalid API key",
    });
    log.mockRestore();
  });

  it("returns validated blocks for valid provider output", async () => {
    generateMock.mockResolvedValueOnce({
      blocks: [{ type: "text", content: "Hi there" }],
    });

    const result = await handleChatRequest(
      post({
        messages: [{ role: "user", content: "Hello" }],
      })
    );

    expect(result.status).toBe(200);
    if ("blocks" in result.body) {
      expect(result.body.blocks[0]?.type).toBe("text");
      expect(result.body.messageId).toBeTruthy();
    }
  });

  it("forwards host prompt configuration to the generator", async () => {
    generateMock.mockResolvedValueOnce({
      blocks: [{ type: "text", content: "Configured" }],
    });
    const promptConfig = { domainInstructions: "Host domain rules." };

    await handleChatRequest(
      post({
        messages: [{ role: "user", content: "Hello" }],
      }),
      { promptConfig }
    );

    expect(generateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        messages: [{ role: "user", content: "Hello" }],
      }),
      expect.objectContaining({
        promptConfig,
        signal: expect.any(AbortSignal),
      })
    );
  });

  it("returns 502 for malformed model output", async () => {
    generateMock.mockRejectedValueOnce(
      new ProviderError("bad output", "INVALID_MODEL_RESPONSE")
    );

    const result = await handleChatRequest(
      post({
        messages: [{ role: "user", content: "Chart please" }],
      })
    );

    expect(result.status).toBe(502);
  });

  it("returns 502 when content blocks fail Zod validation", async () => {
    generateMock.mockRejectedValueOnce(
      new ProviderError("invalid blocks", "INVALID_CONTENT_BLOCKS")
    );

    const result = await handleChatRequest(
      post({
        messages: [{ role: "user", content: "Chart please" }],
      })
    );

    expect(result.status).toBe(502);
  });

  it("returns 429 for rate limits", async () => {
    generateMock.mockRejectedValueOnce(
      new ProviderError("rate", "PROVIDER_RATE_LIMIT")
    );

    const result = await handleChatRequest(
      post({
        messages: [{ role: "user", content: "Hello" }],
      })
    );

    expect(result.status).toBe(429);
  });

  it("returns 504 for timeouts and aborted requests", async () => {
    generateMock.mockRejectedValueOnce(
      new ProviderError("timeout", "PROVIDER_TIMEOUT")
    );
    const timeout = await handleChatRequest(
      post({ messages: [{ role: "user", content: "Hello" }] })
    );
    expect(timeout.status).toBe(504);

    generateMock.mockRejectedValueOnce(
      new ProviderError("aborted", "REQUEST_ABORTED")
    );
    const aborted = await handleChatRequest(
      post({ messages: [{ role: "user", content: "Hello" }] })
    );
    expect(aborted.status).toBe(504);
  });
});
