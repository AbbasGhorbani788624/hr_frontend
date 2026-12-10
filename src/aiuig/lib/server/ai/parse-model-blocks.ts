import { contentBlocksSchema } from "@/core/schema";

export type ParseModelBlocksResult =
  | { ok: true; blocks: ReturnType<typeof contentBlocksSchema.parse> }
  | { ok: false; reason: string };

export function parseModelBlocksPayload(raw: unknown): ParseModelBlocksResult {
  if (raw === null || typeof raw !== "object") {
    return { ok: false, reason: "Model output was not an object." };
  }

  const record = raw as Record<string, unknown>;
  const blocksRaw = record.blocks;

  if (!Array.isArray(blocksRaw)) {
    return { ok: false, reason: "Model output missing blocks array." };
  }

  if (blocksRaw.length === 0) {
    return { ok: false, reason: "Model returned an empty blocks array." };
  }

  const parsed = contentBlocksSchema.safeParse(blocksRaw);
  if (!parsed.success) {
    return {
      ok: false,
      reason: "Model blocks failed schema validation.",
    };
  }

  return { ok: true, blocks: parsed.data };
}

/** Extract JSON object from a plain-text model reply (fallback). */
export function extractJsonObject(text: string): unknown | null {
  const trimmed = text.trim();
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      return JSON.parse(trimmed) as unknown;
    } catch {
      /* fall through */
    }
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim()) as unknown;
    } catch {
      return null;
    }
  }

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) {
    try {
      return JSON.parse(trimmed.slice(start, end + 1)) as unknown;
    } catch {
      return null;
    }
  }

  return null;
}
