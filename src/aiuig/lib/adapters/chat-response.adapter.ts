import {
  AI_BLOCK_STATUSES,
  AI_MESSAGE_STATUSES,
  SUPPORTED_AI_RESPONSE_SCHEMA_VERSIONS,
  aiResponseBlockSchema,
  chatApiResponseSchema,
  responseErrorSchema,
  type AIResponseBlock,
  type AIResponseMessage,
} from "@/lib/schemas/chat-api.schema";
import {
  generativeUIResponseSchema,
  MAX_COMPOSITION_DEPTH,
  MAX_COMPOSITION_NODES,
  parseComposableBlockShell,
  parseContentBlock,
  type ContentBlock,
  type GenerativeUIResponse,
} from "@/core/schema";
import type { JsonValue } from "@/core/types/content";
import type { ParsedComposableBlock } from "@/core/schema/content.schema";

const LEGACY_SUPPORTED_TYPES = new Set([
  "text",
  "table",
  "chart",
  "image",
  "video",
  "code",
  "math",
  "json",
  "form",
  "action_button",
  "pdf",
  "map",
  "tool_result",
  "custom",
  "layout",
  "grid",
  "card",
]);
const SAFE_DIAGNOSTIC_KEYS = new Set([
  "action", "align", "alt", "caption", "center", "chartType", "children",
  "code", "columns", "component", "content", "data", "defaultValue",
  "description", "direction", "displayMode", "error", "expression", "fields",
  "fieldType", "filename", "gap", "id", "key", "label", "language", "lat",
  "lng", "markers", "max", "maxLength", "metadata", "min", "minLength",
  "name", "nameKey", "options", "poster", "props", "required", "rows",
  "series", "status", "step", "submitLabel", "summary", "title", "toolName",
  "trend", "type", "url", "value", "valueKey", "variant", "visibleWhen",
  "xKey", "yKey", "zoom",
]);
const SAFE_ENUM_VALUES: Record<string, Set<string>> = {
  align: new Set(["left", "center", "right", "start", "end"]),
  chartType: new Set(["bar", "line", "area", "pie", "column", "donut"]),
  component: new Set(["StatCard", "ProgressCard", "InfoCard"]),
  direction: new Set(["row", "column"]),
  fieldType: new Set([
    "text",
    "email",
    "number",
    "textarea",
    "select",
    "checkbox",
    "goal_rating",
  ]),
  gap: new Set(["sm", "md", "lg"]),
  status: new Set(["pending", "streaming", "complete", "error", "cancelled"]),
  type: LEGACY_SUPPORTED_TYPES,
  variant: new Set(["default", "muted", "outline", "warning"]),
};
const loggedInvalidBlocks = new WeakSet<object>();
const SENSITIVE_KEY =
  /(?:password|passwd|secret|token|api[_-]?key|authorization|credential)/i;
const SECRET_VALUE_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi,
  /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bAIza[A-Za-z0-9_-]{30,}\b/g,
  /\bAKIA[A-Z0-9]{16}\b/g,
];
const MAX_PRESERVED_FIELD_CHARS = 8_000;
const MAX_PRESERVED_FIELD_COUNT = 50;

export type AdaptedChatResponse = {
  messageId: string;
  requestId?: string;
  status?: AIResponseMessage["status"];
  error?: AIResponseMessage["error"];
  response: GenerativeUIResponse;
};

export type ChatResponseAdapterResult =
  | { success: true; data: AdaptedChatResponse }
  | { success: false; error: string };

export function adaptChatApiResponse(raw: unknown): ChatResponseAdapterResult {
  const parsed = chatApiResponseSchema.safeParse(raw);
  if (!parsed.success) {
    const tolerant = adaptTolerantApiResponse(raw);
    if (tolerant) return tolerant;
    return {
      success: false,
      error: "قالب پاسخ سرویس گفت‌وگو معتبر نیست.",
    };
  }

  if ("schemaVersion" in parsed.data) {
    parsed.data.blocks.forEach((block) => {
      if (
        block.status !== "complete" ||
        !LEGACY_SUPPORTED_TYPES.has(block.type)
      ) {
        logInvalidBlock(block);
      }
    });
    const adapted = adaptChatBlocks(
      parsed.data.messageId,
      parsed.data.blocks.map(toLegacyBlock),
      getPreservedFieldBlocks(parsed.data.blocks),
    );
    if (!adapted.success) return adapted;
    return {
      success: true,
      data: {
        ...adapted.data,
        requestId: parsed.data.requestId,
        status: parsed.data.status,
        error: parsed.data.error,
      },
    };
  }

  return adaptChatBlocks(parsed.data.messageId, parsed.data.blocks);
}

function adaptTolerantApiResponse(raw: unknown): ChatResponseAdapterResult | null {
  if (!isRecord(raw) || !Array.isArray(raw.blocks)) return null;

  const messageId =
    typeof raw.messageId === "string" &&
    raw.messageId.length > 0 &&
    raw.messageId.length <= 128
      ? raw.messageId
      : "invalid-response";
  const hasVersion = "schemaVersion" in raw;
  const versionSupported =
    typeof raw.schemaVersion === "string" &&
    SUPPORTED_AI_RESPONSE_SCHEMA_VERSIONS.some(
      (version) => version === raw.schemaVersion,
    );
  const cappedBlocks =
    raw.blocks.length > 100
      ? [
          ...raw.blocks.slice(0, 99),
          {
            type: "json",
            title: "بخشی از پاسخ نمایش داده نشد",
            data: {
              omittedBlockCount: raw.blocks.length - 99,
              reason: "تعداد بلوک‌ها از حد مجاز بیشتر است.",
            },
          },
        ]
      : raw.blocks;
  const blocks =
    hasVersion && !versionSupported
      ? cappedBlocks.map((block) =>
          invalidContentBlock(block, "نسخهٔ قرارداد پاسخ پشتیبانی نمی‌شود."),
        )
      : cappedBlocks.flatMap((block, index) =>
          hasVersion ? toTolerantLegacyBlock(block, index) : block,
        );
  const adapted = adaptChatBlocks(messageId, blocks);
  if (!adapted.success) return adapted;

  const status = AI_MESSAGE_STATUSES.find(
    (candidate) => candidate === raw.status,
  );
  const parsedError = responseErrorSchema.safeParse(raw.error);
  const requestId =
    typeof raw.requestId === "string" &&
    raw.requestId.length > 0 &&
    raw.requestId.length <= 128
      ? raw.requestId
      : undefined;

  return {
    success: true,
    data: {
      ...adapted.data,
      requestId,
      status,
      error: parsedError.success ? parsedError.data : undefined,
    },
  };
}

function toTolerantLegacyBlock(raw: unknown, index: number): unknown {
  if (!isRecord(raw) || !("content" in raw)) {
    return invalidContentBlock(raw);
  }

  const status = AI_BLOCK_STATUSES.find(
    (candidate) => candidate === raw.status,
  );
  const block = {
    id:
      typeof raw.id === "string" &&
      raw.id.length > 0 &&
      raw.id.length <= 128
        ? raw.id
        : `recovered-block-${index + 1}`,
    type:
      typeof raw.type === "string" &&
      raw.type.length > 0 &&
      raw.type.length <= 64
        ? raw.type
        : "unknown",
    status: status ?? "error",
    content: raw.content,
    metadata: isRecord(raw.metadata) ? raw.metadata : {},
    ...("error" in raw ? { error: raw.error } : {}),
  };
  const candidate =
    block.status === "error" && !block.error
      ? {
          ...block,
          error: {
            code: "INVALID_BLOCK_ENVELOPE",
            message: "The block envelope is invalid.",
            retryable: false,
          },
        }
      : block;
  const parsed = aiResponseBlockSchema.safeParse(candidate);
  return parsed.success
    ? toLegacyBlock(parsed.data)
    : invalidContentBlock(raw);
}

export function adaptMockBlocks(
  messageId: string,
  blocks: unknown[]
): ChatResponseAdapterResult {
  return adaptChatBlocks(messageId, blocks);
}

export function adaptAIResponseBlocks(block: AIResponseBlock): unknown[] {
  return [
    toLegacyBlock(block),
    ...getPreservedFieldBlocks([block]),
  ];
}

function adaptChatBlocks(
  messageId: string,
  rawBlocks: unknown[],
  supplementalBlocks: unknown[] = [],
): ChatResponseAdapterResult {
  if (rawBlocks.length === 0) {
    return { success: false, error: "سرویس گفت‌وگو محتوایی برای نمایش برنگرداند." };
  }

  const budget = { nodeCount: 0 };
  const blocks = rawBlocks.flatMap((raw, index) => {
    const block = adaptBlock(
      raw,
      budget,
      0,
      rawBlocks.length - index - 1,
    );
    return block ? [block] : [];
  });
  for (const raw of supplementalBlocks) {
    const block = adaptBlock(raw, budget, 0, 0);
    if (block) blocks.push(block);
  }

  const blocksWithEmbeddedForms = promoteEmbeddedFormBlocks(blocks);

  const response = generativeUIResponseSchema.safeParse({
    version: 1,
    blocks: blocksWithEmbeddedForms,
  });
  if (!response.success) {
    return {
      success: false,
      error: "ساختار پاسخ سرویس گفت‌وگو معتبر نیست.",
    };
  }

  function adaptBlock(
    raw: unknown,
    budget: { nodeCount: number },
    parentDepth: number,
    reservedNodes: number
  ): ContentBlock | null {
    if (budget.nodeCount >= MAX_COMPOSITION_NODES - reservedNodes) return null;
    budget.nodeCount += 1;

    const normalized = normalizeCompatibleBlock(raw);
    const composable = parseComposableBlockShell(normalized);
    if (composable) {
      if (!composable.success) return invalidContentBlock(raw);

      const depth = parentDepth + 1;
      if (depth > MAX_COMPOSITION_DEPTH) return invalidContentBlock(raw);

      const children = composable.data.children.flatMap((child, index) => {
        const block = adaptBlock(
          child,
          budget,
          depth,
          reservedNodes + composable.data.children.length - index - 1
        );
        return block ? [block] : [];
      });
      return withChildren(composable.data.block, children);
    }

    const parsed = parseContentBlock(normalized);
    return parsed.success ? parsed.data : invalidContentBlock(raw);
  }

  function withChildren(
    block: ParsedComposableBlock["block"],
    children: ContentBlock[]
  ): ContentBlock {
    switch (block.type) {
      case "layout":
      case "grid":
      case "card":
        return { ...block, children };
      default:
        throw new Error("Unsupported composable block type.");
    }
  }

  return {
    success: true,
    data: {
      messageId,
      response: response.data,
    },
  };
}

function getPreservedFieldBlocks(blocks: AIResponseBlock[]): unknown[] {
  const preservedFields: JsonValue[] = [];
  let preservedChars = 0;
  let omittedFieldCount = 0;

  function collect(block: AIResponseBlock) {
    const diagnostics = isRecord(block.metadata.diagnostics)
      ? block.metadata.diagnostics
      : undefined;
    const changes =
      diagnostics && Array.isArray(diagnostics.changes)
        ? diagnostics.changes
        : [];
    for (const change of changes) {
      if (
        !isRecord(change) ||
        !("preservedValue" in change)
      ) {
        continue;
      }
      const field = {
        sourceType: block.type,
        path: Array.isArray(change.path)
          ? change.path
              .filter(
                (part): part is string | number =>
                  typeof part === "string" || typeof part === "number",
              )
              .map(String)
              .slice(0, 10)
          : [],
        value: toSafeJsonValue(change.preservedValue),
      };
      const fieldSize = JSON.stringify(field).length;
      if (
        preservedFields.length >= MAX_PRESERVED_FIELD_COUNT ||
        preservedChars + fieldSize > MAX_PRESERVED_FIELD_CHARS
      ) {
        omittedFieldCount += 1;
        continue;
      }
      preservedFields.push(field);
      preservedChars += fieldSize;
    }

    if (
      (block.type === "card" ||
        block.type === "grid" ||
        block.type === "layout") &&
      isRecord(block.content) &&
      Array.isArray(block.content.children)
    ) {
      for (const child of block.content.children) {
        if (isAIResponseBlock(child)) collect(child);
      }
    }
  }

  blocks.forEach(collect);
  if (!preservedFields.length && omittedFieldCount === 0) return [];
  return [
    {
      type: "generic",
      title: "فیلدهای بازیابی‌شده",
      sourceType: "normalization",
      status: "recovered",
      data: {
        fields: preservedFields,
        ...(omittedFieldCount ? { omittedFieldCount } : {}),
      },
      diagnostics: [{
        code: "UNKNOWN_FIELD_PRESERVED",
        message: "مقادیر حذف‌شده از نمایشگر اختصاصی جداگانه حفظ شده‌اند.",
      }],
    },
  ];
}

type LegacyBlockOptions = {
  compact?: boolean;
};

function toLegacyBlock(
  block: AIResponseBlock,
  options?: LegacyBlockOptions,
): unknown {
  if (block.status !== "complete") {
    return invalidContentBlock(
      block,
      "پاسخ بلوک از اعتبارسنجی عبور نکرد.",
      options,
    );
  }
  if (!LEGACY_SUPPORTED_TYPES.has(block.type)) {
    return {
      type: "generic",
      title: `داده‌های بلوک ${block.type}`,
      sourceType: block.type,
      status: "unsupported",
      data: toSafeJsonValue(block.content),
      diagnostics: [{
        code: "UNKNOWN_BLOCK_TYPE",
        message: "برای این نوع، نمایشگر اختصاصی موجود نیست.",
      }],
    };
  }

  if (block.type === "text") {
    const content =
      typeof block.content === "string"
        ? block.content
        : isRecord(block.content) && typeof block.content.text === "string"
          ? block.content.text
          : null;
    return content === null
      ? invalidContentBlock(
          block,
          "محتوای متنی بلوک قابل اصلاح نبود.",
          options,
        )
      : { type: "text", content };
  }
  if (!isRecord(block.content)) {
    return invalidContentBlock(
      block,
      "محتوای بلوک باید یک شیء باشد.",
      options,
    );
  }

  const content = { ...block.content };
  if (
    (block.type === "layout" ||
      block.type === "grid" ||
      block.type === "card") &&
    Array.isArray(content.children)
  ) {
    content.children = content.children.map((child) =>
      isAIResponseBlock(child)
        ? toLegacyBlock(child, { compact: true })
        : child,
    );
  }
  return { type: block.type, ...content };
}

function readValidationCode(block: AIResponseBlock | null): string | undefined {
  if (!block) return undefined;
  const details = block.error?.details;
  if (isRecord(details) && typeof details.validationCode === "string") {
    return details.validationCode;
  }
  const diagnostics = block.metadata?.diagnostics;
  if (isRecord(diagnostics)) {
    if (typeof diagnostics.validationCode === "string") {
      return diagnostics.validationCode;
    }
    if (
      typeof diagnostics.code === "string" &&
      diagnostics.code !== "CONTENT_NORMALIZED" &&
      diagnostics.code !== "INVALID_BLOCK_CONTENT"
    ) {
      return diagnostics.code;
    }
  }
  return undefined;
}

function readBlockDisplayTitle(
  block: AIResponseBlock | null,
  fallbackType: string,
): string | undefined {
  if (block && isRecord(block.content) && typeof block.content.title === "string") {
    const title = block.content.title.trim();
    if (title) return title.slice(0, 200);
  }
  return undefined;
}

function logInvalidBlock(block: AIResponseBlock): void {
  if (!import.meta.env.DEV || loggedInvalidBlocks.has(block)) return;
  loggedInvalidBlocks.add(block);

  const diagnostics = isRecord(block.metadata.diagnostics)
    ? block.metadata.diagnostics
    : undefined;
  console.warn("[ai-chat] Invalid AI response block", {
    id: /^block-\d+$/.test(block.id) ? block.id : "[provider block]",
    type: LEGACY_SUPPORTED_TYPES.has(block.type) ? block.type : "unknown",
    status: block.status,
    diagnostics: diagnostics
      ? {
          code:
            typeof diagnostics.code === "string"
              ? diagnostics.code
              : undefined,
          ...(typeof diagnostics.validationCode === "string"
            ? { validationCode: diagnostics.validationCode }
            : {}),
          path: Array.isArray(diagnostics.path)
            ? diagnostics.path.map((part) =>
                typeof part === "number"
                  ? part
                  : typeof part === "string" &&
                      SAFE_DIAGNOSTIC_KEYS.has(part)
                    ? part
                    : "[unknown field]",
              )
            : undefined,
        }
      : undefined,
    contentShape: summarizeShape(block.content),
  });
}

function summarizeShape(
  value: unknown,
  depth = 0,
  enumValues?: Set<string>,
): unknown {
  if (depth >= 4) return { type: typeof value };
  if (value === null) return { type: "null" };
  if (Array.isArray(value)) {
    return {
      type: "array",
      length: value.length,
      items: value
        .slice(0, 3)
        .map((item) => summarizeShape(item, depth + 1)),
    };
  }
  if (isRecord(value)) {
    return {
      type: "object",
      keys: Object.fromEntries(
        Object.entries(value)
          .slice(0, 40)
          .filter(([key]) => SAFE_DIAGNOSTIC_KEYS.has(key))
          .map(([key, item]) => [
            key.slice(0, 100),
            summarizeShape(
              item,
              depth + 1,
              SAFE_ENUM_VALUES[key],
            ),
          ]),
      ),
      ...(Object.keys(value).some(
        (key) => !SAFE_DIAGNOSTIC_KEYS.has(key),
      )
        ? {
            unknownKeyCount: Object.keys(value).filter(
              (key) => !SAFE_DIAGNOSTIC_KEYS.has(key),
            ).length,
          }
        : {}),
    };
  }
  if (typeof value === "string") {
    return {
      type: "string",
      length: value.length,
      ...(enumValues
        ? { value: enumValues.has(value) ? value : "[other]" }
        : {}),
    };
  }
  return { type: typeof value };
}

function coerceCardFieldsToFormBlock(raw: Record<string, unknown>): unknown {
  if (
    raw.type !== "card" ||
    !Array.isArray(raw.fields) ||
    raw.fields.length === 0
  ) {
    return raw;
  }
  const title =
    typeof raw.title === "string" && raw.title.trim().length > 0
      ? raw.title
      : "فرم";
  return {
    type: "form",
    title,
    fields: raw.fields,
    ...(typeof raw.description === "string"
      ? { description: raw.description }
      : {}),
    ...(typeof raw.submitLabel === "string"
      ? { submitLabel: raw.submitLabel }
      : {}),
  };
}

function promoteEmbeddedFormBlocks(blocks: ContentBlock[]): ContentBlock[] {
  const promoted: ContentBlock[] = [];
  for (const block of blocks) {
    if (block.type !== "text") {
      promoted.push(block);
      continue;
    }
    const extracted = extractFormBlocksFromAssistantText(block.content);
    if (!extracted.forms.length) {
      promoted.push(block);
      continue;
    }
    if (extracted.remainingText.trim()) {
      promoted.push({ type: "text", content: extracted.remainingText });
    }
    promoted.push(...extracted.forms);
  }
  return promoted;
}

function extractFormBlocksFromAssistantText(text: string): {
  remainingText: string;
  forms: ContentBlock[];
} {
  const forms: ContentBlock[] = [];
  let remainingText = text;
  const fencePattern = /```(?:json)?\s*([\s\S]*?)```/gi;
  let match: RegExpExecArray | null;
  while ((match = fencePattern.exec(text)) !== null) {
    forms.push(...parseFormCandidates(match[1].trim()));
    remainingText = remainingText.replace(match[0], "").trim();
  }
  if (!forms.length && text.trim().startsWith("{")) {
    const fromRaw = parseFormCandidates(text.trim());
    if (fromRaw.length) {
      forms.push(...fromRaw);
      remainingText = "";
    }
  }
  return { remainingText, forms };
}

function parseFormCandidates(rawJson: string): ContentBlock[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return [];
  }
  const items: unknown[] = [];
  if (isRecord(parsed) && Array.isArray(parsed.blocks)) {
    items.push(...parsed.blocks);
  } else if (Array.isArray(parsed)) {
    items.push(...parsed);
  } else if (isRecord(parsed)) {
    items.push(parsed);
  }
  const forms: ContentBlock[] = [];
  for (const item of items) {
    const normalized = normalizeCompatibleBlock(item);
    const parsedBlock = parseContentBlock(normalized);
    if (parsedBlock.success && parsedBlock.data.type === "form") {
      forms.push(parsedBlock.data);
    }
  }
  return forms;
}

function normalizeCompatibleBlock(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;

  const asForm = coerceCardFieldsToFormBlock(raw);
  if (asForm !== raw) {
    return {
      ...asForm,
      fields: Array.isArray((asForm as Record<string, unknown>).fields)
        ? ((asForm as Record<string, unknown>).fields as unknown[]).map(
            (field, index) => normalizeFormField(field, index),
          )
        : [],
    };
  }

  if (raw.type === "card") {
    const nestedContent = isRecord(raw.content) ? raw.content : {};
    const normalized = { ...nestedContent, ...raw };
    delete normalized.content;

    if (!("children" in normalized)) {
      const body =
        typeof raw.content === "string"
          ? raw.content
          : typeof raw.body === "string"
            ? raw.body
            : typeof raw.text === "string"
              ? raw.text
              : typeof nestedContent.body === "string"
                ? nestedContent.body
                : typeof nestedContent.text === "string"
                  ? nestedContent.text
                  : undefined;
      const contentChildren = Array.isArray(nestedContent.children)
        ? nestedContent.children
        : Array.isArray(raw.content)
          ? raw.content
          : undefined;

      if (contentChildren) {
        normalized.children = contentChildren;
      } else if (body !== undefined) {
        normalized.children = [{ type: "text", content: body }];
      }
    }

    delete normalized.body;
    delete normalized.text;
    return normalized;
  }

  if (raw.type === "form" && Array.isArray(raw.fields)) {
    return {
      ...raw,
      fields: raw.fields.map((field, index) => normalizeFormField(field, index)),
    };
  }

  return raw;
}

function normalizeFormField(field: unknown, index: number): unknown {
  if (!isRecord(field)) return field;

  const fieldType =
    field.fieldType ?? (field.type === "radio" ? "select" : field.type);
  const name =
    typeof field.name === "string"
      ? field.name
      : typeof field.id === "string"
        ? field.id
        : `question_${index + 1}`;
  const label =
    typeof field.label === "string"
      ? field.label
      : typeof field.question === "string"
        ? field.question
        : name;
  const normalized: Record<string, unknown> = {
    ...field,
    fieldType,
    name,
    label,
  };

  if (Array.isArray(field.options)) {
    normalized.options = field.options.map((option) =>
      typeof option === "string"
        ? { value: option, label: option }
        : option,
    );
  }

  delete normalized.type;
  delete normalized.id;
  delete normalized.question;
  return normalized;
}

function isAIResponseBlock(value: unknown): value is AIResponseBlock {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.type === "string" &&
    typeof value.status === "string" &&
    "content" in value
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalidContentBlock(
  raw: unknown,
  reason = "ساختار بلوک با قرارداد نمایش سازگار نیست.",
  options?: LegacyBlockOptions,
): ContentBlock {
  const envelope = isAIResponseBlock(raw) ? raw : null;
  const type = envelope
    ? envelope.type.slice(0, 40)
    : typeof raw === "object" &&
        raw !== null &&
        "type" in raw &&
        typeof raw.type === "string"
      ? raw.type.slice(0, 40)
      : "unknown";
  const unsupported = type !== "unknown" && !LEGACY_SUPPORTED_TYPES.has(type);
  const fallbackMessage = unsupported
    ? "برای این نوع بلوک، نمایشگر اختصاصی موجود نیست."
    : reason;
  const validationCode = readValidationCode(envelope);
  const displayTitle =
    readBlockDisplayTitle(envelope, type) ??
    (isRecord(raw) && typeof raw.title === "string" && raw.title.trim()
      ? raw.title.trim().slice(0, 200)
      : undefined);
  const metadataDiagnostics = envelope?.metadata?.diagnostics;
  const diagnostics: NonNullable<ContentBlock["diagnostics"]> = [];
  if (validationCode) {
    diagnostics.push({
      code: validationCode,
      message: fallbackMessage,
    });
  } else {
    diagnostics.push({
      code: unsupported ? "UNKNOWN_BLOCK_TYPE" : "INVALID_BLOCK_FALLBACK",
      message: fallbackMessage,
    });
  }
  logFrontendFallback(raw, type, reason);
  const summary = displayTitle
    ? `${displayTitle}: پاسخ بلوک از اعتبارسنجی عبور نکرد.`
    : "پاسخ بلوک از اعتبارسنجی عبور نکرد.";
  return {
    type: "generic",
    title: displayTitle ?? `جزئیات بلوک ${type}`,
    sourceType: type,
    status: unsupported ? "unsupported" : "invalid",
    diagnostics,
    data: {
      message: fallbackMessage,
      summary,
      blockType: type,
      compact: options?.compact ?? false,
      raw: toSafeJsonValue(raw),
      ...(displayTitle ? { title: displayTitle } : {}),
      ...(validationCode ? { validationCode } : {}),
      ...(envelope?.error ? { error: toSafeJsonValue(envelope.error) } : {}),
      ...(metadataDiagnostics
        ? { metadataDiagnostics: toSafeJsonValue(metadataDiagnostics) }
        : {}),
    },
  };
}

function logFrontendFallback(raw: unknown, type: string, reason: string): void {
  if (
    !import.meta.env.DEV ||
    !isRecord(raw) ||
    loggedInvalidBlocks.has(raw) ||
    isAIResponseBlock(raw)
  ) {
    return;
  }
  loggedInvalidBlocks.add(raw);
  console.warn("[ai-chat] Frontend block fallback", {
    type: LEGACY_SUPPORTED_TYPES.has(type) ? type : "unknown",
    reason,
    shape: summarizeShape(raw),
  });
}

function toSafeJsonValue(
  value: unknown,
  state: { nodes: number } = { nodes: 0 },
  ancestors: WeakSet<object> = new WeakSet(),
  depth = 0,
): JsonValue {
  state.nodes += 1;
  if (state.nodes > 1000 || depth > 10) return "[truncated]";
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "string") return redactSecretValues(value).slice(0, 10_000);
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : String(value);
  }
  if (Array.isArray(value)) {
    if (ancestors.has(value)) return "[circular]";
    ancestors.add(value);
    const result = value
      .slice(0, 100)
      .map((item) => toSafeJsonValue(item, state, ancestors, depth + 1));
    ancestors.delete(value);
    return result;
  }
  if (!isRecord(value)) return String(value);
  if (ancestors.has(value)) return "[circular]";
  ancestors.add(value);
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
      : toSafeJsonValue(item, state, ancestors, depth + 1);
  }
  ancestors.delete(value);
  return result;
}

function redactSecretValues(value: string): string {
  return SECRET_VALUE_PATTERNS.reduce(
    (result, pattern) => result.replace(pattern, "[redacted]"),
    value,
  );
}
