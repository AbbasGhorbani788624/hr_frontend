import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  AIResponseRenderer,
  contentBlockSchema,
  createRegistry,
  defaultRegistry,
  isSafeHttpUrl,
  parseContentBlock,
} from "@/core";
import {
  contentBlocksSchema,
  MAX_COMPOSITION_DEPTH,
  type ContentBlock,
} from "@/core/schema";

const CORE_ROOT = path.dirname(fileURLToPath(import.meta.url));

const HOST_IMPORT =
  /from ["']@\/(components\/chat|components\/layout|components\/ui|lib\/|types\/|app\/)/;
const VENDOR_SDK = /@anthropic-ai\/sdk|from ["']openai(["'/])/;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) {
      out.push(...walk(full));
      continue;
    }
    if (/\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name)) {
      out.push(full);
    }
  }
  return out;
}

describe("core public API", () => {
  it("exports the renderer and schema helpers", () => {
    expect(typeof AIResponseRenderer).toBe("function");
    expect(typeof createRegistry).toBe("function");
    expect(defaultRegistry.has("StatCard")).toBe(true);
    expect(typeof parseContentBlock).toBe("function");
    expect(typeof contentBlockSchema.safeParse).toBe("function");
    expect(typeof contentBlocksSchema.safeParse).toBe("function");
    expect(MAX_COMPOSITION_DEPTH).toBe(4);
    expect(isSafeHttpUrl("https://example.com")).toBe(true);
  });

  it("parses a valid text block through the public API", () => {
    const parsed = parseContentBlock({ type: "text", content: "Hello" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      const block: ContentBlock = parsed.data;
      expect(block.type).toBe("text");
    }
  });
});

describe("core module boundary", () => {
  it("does not import host application modules", () => {
    const violations: string[] = [];
    for (const file of walk(CORE_ROOT)) {
      const text = readFileSync(file, "utf8");
      if (HOST_IMPORT.test(text)) {
        violations.push(path.relative(CORE_ROOT, file).replaceAll("\\", "/"));
      }
    }
    expect(violations).toEqual([]);
  });

  it("does not import AI vendor SDKs", () => {
    const violations: string[] = [];
    for (const file of walk(CORE_ROOT)) {
      const text = readFileSync(file, "utf8");
      if (VENDOR_SDK.test(text)) {
        violations.push(path.relative(CORE_ROOT, file).replaceAll("\\", "/"));
      }
    }
    expect(violations).toEqual([]);
  });
});
