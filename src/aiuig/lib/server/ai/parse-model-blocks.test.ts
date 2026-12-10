import { describe, expect, it } from "vitest";
import {
  extractJsonObject,
  parseModelBlocksPayload,
} from "@/lib/server/ai/parse-model-blocks";

describe("parseModelBlocksPayload", () => {
  it("accepts valid blocks", () => {
    const result = parseModelBlocksPayload({
      blocks: [{ type: "text", content: "Hello" }],
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.blocks[0]?.type).toBe("text");
    }
  });

  it("rejects empty blocks", () => {
    const result = parseModelBlocksPayload({ blocks: [] });
    expect(result.ok).toBe(false);
  });

  it("rejects invalid block shapes", () => {
    const result = parseModelBlocksPayload({
      blocks: [{ type: "image", url: "javascript:alert(1)", alt: "x" }],
    });
    expect(result.ok).toBe(false);
  });
});

describe("extractJsonObject", () => {
  it("parses fenced JSON", () => {
    const value = extractJsonObject('Here:\n```json\n{"blocks":[]}\n```');
    expect(value).toEqual({ blocks: [] });
  });
});
