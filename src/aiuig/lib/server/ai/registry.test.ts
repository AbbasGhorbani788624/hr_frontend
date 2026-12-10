import { describe, expect, it } from "vitest";
import { createAIProvider } from "@/lib/server/ai/registry";
import { getAIProviderConfig } from "@/lib/server/ai/config";

describe("provider configuration", () => {
  it("defaults to the GapGPT-style ANTHROPIC_* env contract", () => {
    expect(getAIProviderConfig({})).toMatchObject({
      anthropicBaseURL: "https://api.gapgpt.ir/v1",
      anthropicModel: "qwen3.8-flash",
    });
  });

  it("reads ANTHROPIC credentials from server env only", () => {
    const config = getAIProviderConfig({
      ANTHROPIC_API_KEY: "sk-secret",
      ANTHROPIC_BASE_URL: "https://api.apinex.bond/",
      ANTHROPIC_MODEL: "qwen3.8-flash",
    });
    expect(config.anthropicApiKey).toBe("sk-secret");
    expect(config.anthropicBaseURL).toBe("https://api.apinex.bond");
    expect(config.anthropicModel).toBe("qwen3.8-flash");
  });
});

describe("createAIProvider", () => {
  it("returns the chat completions adapter", () => {
    const provider = createAIProvider({
      anthropicApiKey: "sk-test",
      anthropicBaseURL: "https://api.gapgpt.ir/v1",
      anthropicModel: "qwen3.8-flash",
    });
    expect(provider.id).toBe("chat");
  });
});