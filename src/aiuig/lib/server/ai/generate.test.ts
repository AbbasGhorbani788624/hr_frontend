import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createRegistry } from "@/core/registry/create-registry";
import { defineCustomComponent } from "@/core/registry/types";
import { generateContentBlocks } from "@/lib/server/ai/generate";
import { ProviderError } from "@/lib/server/ai/errors";
import { AI_STUDIO_SYSTEM_PROMPT } from "@/lib/server/ai/system-prompt";
import type { AIProvider } from "@/lib/server/ai/types";

const request = {
  messages: [{ role: "user" as const, content: "Hello" }],
};

describe("generateContentBlocks orchestrator", () => {
  it("accepts any AIProvider and validates payload with canonical Zod", async () => {
    let receivedSystemPrompt = "";
    const provider: AIProvider = {
      id: "chat",
      async generate(input) {
        receivedSystemPrompt = input.systemPrompt;
        return {
          payload: {
            blocks: [{ type: "text", content: "Normalized" }],
          },
          usage: { inputTokens: 2, outputTokens: 4 },
        };
      },
    };

    const result = await generateContentBlocks(request, { provider });
    expect(result.blocks).toEqual([{ type: "text", content: "Normalized" }]);
    expect(result.usage).toEqual({ inputTokens: 2, outputTokens: 4 });
    expect(receivedSystemPrompt).toBe(AI_STUDIO_SYSTEM_PROMPT);
  });

  it("composes host prompt sections and registered capabilities before provider I/O", async () => {
    function CustomerCard() {
      return null;
    }

    const componentRegistry = createRegistry(
      {
        CustomerCard: defineCustomComponent({
          component: CustomerCard,
          schema: z.object({ id: z.string() }),
          description: "Show one customer.",
        }),
      },
      { includeDefaults: false }
    );
    let receivedSystemPrompt = "";
    const provider: AIProvider = {
      id: "chat",
      async generate(input) {
        receivedSystemPrompt = input.systemPrompt;
        return { payload: { blocks: [{ type: "text", content: "OK" }] } };
      },
    };

    await generateContentBlocks(request, {
      provider,
      componentRegistry,
      promptConfig: { domainInstructions: "Use CRM terminology." },
    });

    expect(receivedSystemPrompt).toContain("Use CRM terminology.");
    expect(receivedSystemPrompt).toContain("CustomerCard: Show one customer.");
    expect(receivedSystemPrompt).not.toContain("StatCard");
    expect(receivedSystemPrompt).toContain(
      "No actions or tools can be executed by the host."
    );
  });

  it("does not trust adapter-shaped blocks that fail schema validation", async () => {
    const provider: AIProvider = {
      id: "chat",
      async generate() {
        return {
          payload: {
            blocks: [
              { type: "image", url: "javascript:alert(1)", alt: "x" },
            ],
          },
        };
      },
    };

    await expect(generateContentBlocks(request, { provider })).rejects.toEqual(
      expect.objectContaining({
        name: "ProviderError",
        code: "INVALID_CONTENT_BLOCKS",
      })
    );
  });

  it("rejects empty blocks arrays", async () => {
    const provider: AIProvider = {
      id: "chat",
      async generate() {
        return { payload: { blocks: [] } };
      },
    };

    await expect(generateContentBlocks(request, { provider })).rejects.toBeInstanceOf(
      ProviderError
    );
  });

  it("rejects missing blocks payload", async () => {
    const provider: AIProvider = {
      id: "chat",
      async generate() {
        return { payload: { notBlocks: true } };
      },
    };

    await expect(generateContentBlocks(request, { provider })).rejects.toMatchObject({
      code: "INVALID_CONTENT_BLOCKS",
    });
  });
});
