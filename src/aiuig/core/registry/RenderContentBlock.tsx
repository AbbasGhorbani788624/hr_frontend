"use client";

import { Fragment, type ReactNode } from "react";
import type { ContentBlock, JsonValue } from "../types/content";
import {
  parseComposableBlockShell,
  parseContentBlock,
} from "../schema/content.schema";
import {
  MAX_COMPOSITION_DEPTH,
  MAX_COMPOSITION_NODES,
} from "../schema/composition-limits";
import { BlockRenderErrorBoundary } from "../renderer/BlockRenderErrorBoundary";
import { UnsupportedContentRenderer } from "../renderer/UnsupportedContentRenderer";
import { defaultBlockRendererRegistry } from "./default-block-renderers";
import {
  useBlockRendererRegistry,
  type BlockRenderer,
  type BlockRendererRegistry,
} from "./block-renderer-registry";

export type RenderContentBlockProps = {
  block: ContentBlock;
  /** Stable path prefix for React keys (e.g. "0", "0-1"). */
  keyPath: string;
  registry?: BlockRendererRegistry;
  renderedChildren?: ReactNode[];
};

type RenderBudget = {
  nodeCount: number;
  limitFallbackShown: boolean;
};

export function createRenderBudget(): RenderBudget {
  return { nodeCount: 0, limitFallbackShown: false };
}

export function RenderContentBlock({
  block,
  keyPath,
  registry,
  renderedChildren,
}: RenderContentBlockProps) {
  const activeRegistry = useBlockRendererRegistry(
    registry ?? defaultBlockRendererRegistry
  );
  const renderer =
    activeRegistry.get(block.type) ??
    (block.type === "generic"
      ? defaultBlockRendererRegistry.get("generic")
      : undefined);

  if (!renderer) {
    return (
      <UnsupportedContentRenderer
        message="نوع محتوای پشتیبانی‌نشده"
        details={block.type}
        raw={block}
      />
    );
  }

  return (
    <BlockRenderErrorBoundary
      key={`${keyPath}:${block.type}`}
      blockType={block.type}
      raw={block}
    >
      <BlockRendererContent
        renderer={renderer}
        block={block}
        keyPath={keyPath}
        renderedChildren={renderedChildren}
      />
    </BlockRenderErrorBoundary>
  );
}

function BlockRendererContent({
  renderer,
  block,
  keyPath,
  renderedChildren,
}: {
  renderer: BlockRenderer;
  block: ContentBlock;
  keyPath: string;
  renderedChildren?: ReactNode[];
}) {
  return renderer(block, keyPath, renderedChildren);
}

export function renderRawContentBlock(
  raw: unknown,
  keyPath: string,
  registry?: BlockRendererRegistry,
  budget: RenderBudget = createRenderBudget(),
  parentDepth = 0
) {
  if (budget.nodeCount >= MAX_COMPOSITION_NODES) {
    if (budget.limitFallbackShown) return null;
    budget.limitFallbackShown = true;
    return (
      <UnsupportedContentRenderer
        key={keyPath}
        message="تعداد بلوک‌های پاسخ از حد مجاز بیشتر است."
      />
    );
  }
  budget.nodeCount += 1;

  const composable = parseComposableBlockShell(raw);
  if (composable) {
    if (!composable.success) {
      return unsupportedBlock(raw, keyPath, composable.error);
    }

    const depth = parentDepth + 1;
    if (depth > MAX_COMPOSITION_DEPTH) {
      return unsupportedBlock(
        raw,
        keyPath,
        "عمق ساختار از حد مجاز بیشتر است."
      );
    }

    const childNodes = composable.data.children.map((child, index) => {
      const childType = getRawBlockType(child);
      const childKeyPath = `${keyPath}-${childType}-${index}`;
      return (
        <Fragment key={childKeyPath}>
          {renderRawContentBlock(child, childKeyPath, registry, budget, depth)}
        </Fragment>
      );
    });

    return (
      <RenderContentBlock
        block={composable.data.block}
        keyPath={keyPath}
        registry={registry}
        renderedChildren={childNodes}
      />
    );
  }

  const parsed = parseContentBlock(raw);
  if (parsed.success) {
    return (
      <RenderContentBlock
        block={parsed.data}
        keyPath={keyPath}
        registry={registry}
      />
    );
  }

  return unsupportedBlock(raw, keyPath, parsed.error);
}

function unsupportedBlock(raw: unknown, keyPath: string, details?: string) {
  const type = getRawBlockType(raw);
  const isUnknown = type !== "unknown" && !SUPPORTED_BLOCK_TYPES.has(type);
  return (
    <RenderContentBlock
      block={{
        type: "generic",
        title: `جزئیات بلوک ${type}`,
        sourceType: type,
        status: isUnknown ? "unsupported" : "invalid",
        data: toSafeRawValue(raw),
        diagnostics: [{
          code: isUnknown ? "UNKNOWN_BLOCK_TYPE" : "INVALID_BLOCK_CONTENT",
          message:
            details ??
            (isUnknown
              ? "برای این نوع بلوک، نمایشگر اختصاصی موجود نیست."
              : "ساختار بلوک قابل اصلاح نبود."),
        }],
      }}
      keyPath={keyPath}
    />
  );
}

const SUPPORTED_BLOCK_TYPES = new Set([
  "text", "table", "chart", "image", "video", "code", "math", "json",
  "form", "action_button", "pdf", "map", "tool_result", "custom",
  "layout", "grid", "card",
]);
const SENSITIVE_KEY =
  /(?:password|passwd|secret|token|api[_-]?key|authorization|credential)/i;
const SECRET_VALUE_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi,
  /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bAIza[A-Za-z0-9_-]{30,}\b/g,
  /\bAKIA[A-Z0-9]{16}\b/g,
];

function toSafeRawValue(
  value: unknown,
  state: { nodes: number } = { nodes: 0 },
  depth = 0,
): JsonValue {
  state.nodes += 1;
  if (state.nodes > 500 || depth > 8) return "[truncated]";
  if (typeof value === "string") {
    return SECRET_VALUE_PATTERNS.reduce(
      (result, pattern) => result.replace(pattern, "[redacted]"),
      value.slice(0, 10_000),
    );
  }
  if (
    value === null ||
    typeof value === "boolean" ||
    (typeof value === "number" && Number.isFinite(value))
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .slice(0, 100)
      .map((item) => toSafeRawValue(item, state, depth + 1));
  }
  if (typeof value !== "object") return String(value);

  const result: Record<string, JsonValue> = {};
  for (const [key, item] of Object.entries(value).slice(0, 100)) {
    if (
      key === "__proto__" ||
      key === "constructor" ||
      key === "prototype"
    ) {
      continue;
    }
    result[key.slice(0, 200)] = SENSITIVE_KEY.test(key)
      ? "[redacted]"
      : toSafeRawValue(item, state, depth + 1);
  }
  return result;
}

function getRawBlockType(raw: unknown): string {
  if (
    typeof raw === "object" &&
    raw !== null &&
    "type" in raw &&
    typeof (raw as { type: unknown }).type === "string"
  ) {
    return (raw as { type: string }).type.slice(0, 40);
  }
  return "unknown";
}

export function renderContentBlockChildren(
  children: ContentBlock[],
  parentKeyPath: string
) {
  return children.map((child, index) => {
    const keyPath = `${parentKeyPath}-${child.type}-${index}`;
    return (
      <Fragment key={keyPath}>
        <RenderContentBlock block={child} keyPath={keyPath} />
      </Fragment>
    );
  });
}
