"use client";

import type { ReactNode } from "react";
import type {
  GenericDataBlock,
  JsonValue,
  RenderableBlockStatus,
} from "../types/content";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";

const MAX_RENDER_DEPTH = 8;
const MAX_RENDER_NODES = 200;
const MAX_OBJECT_FIELDS = 40;
const MAX_ARRAY_ITEMS = 20;
const MAX_TABLE_COLUMNS = 8;
const MAX_STRING_PREVIEW = 1_000;
const SENSITIVE_KEY =
  /(?:password|passwd|secret|token|api[_-]?key|authorization|credential)/i;
const SECRET_VALUE_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi,
  /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bAIza[A-Za-z0-9_-]{30,}\b/g,
  /\bAKIA[A-Z0-9]{16}\b/g,
];

type Props = {
  block: GenericDataBlock;
};

type ValueRenderer = (
  value: JsonValue,
  label?: string,
  depth?: number,
) => ReactNode;

export function GenericDataRenderer({ block }: Props) {
  if (
    block.status === "invalid" &&
    isRecord(block.data) &&
    block.data.compact === true
  ) {
    return <CompactInvalidGenericRenderer block={block} />;
  }

  const renderValue = createValueRenderer();

  return (
    <Card dir="rtl">
      <CardHeader>
        <CardTitle>{block.title ?? "داده‌های ساختاریافته"}</CardTitle>
        {block.status ? <StatusLabel status={block.status} /> : null}
      </CardHeader>
      <CardContent className="gui-stack gui-gap-sm">
        {block.sourceType ? (
          <p className="gui-text-sm gui-muted">نوع داده: {block.sourceType}</p>
        ) : null}
        {renderValue(block.data)}
        {block.diagnostics?.length ? (
          <details className="gui-mt-sm">
            <summary>جزئیات بازیابی</summary>
            <ul className="gui-list gui-mt-xs">
              {block.diagnostics.slice(0, 10).map((diagnostic, index) => (
                <li key={`${diagnostic.code}:${index}`}>
                  {diagnostic.message}
                  {diagnostic.path?.length
                    ? ` (${diagnostic.path.join(" → ")})`
                    : ""}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </CardContent>
    </Card>
  );
}

function CompactInvalidGenericRenderer({ block }: Props) {
  const data = isRecord(block.data) ? block.data : {};
  const title =
    typeof data.title === "string" && data.title.trim()
      ? data.title
      : block.title;
  const summary =
    typeof data.summary === "string" && data.summary.trim()
      ? data.summary
      : typeof data.message === "string"
        ? data.message
        : "پاسخ بلوک از اعتبارسنجی عبور نکرد.";
  const validationCode =
    typeof data.validationCode === "string"
      ? data.validationCode
      : block.diagnostics?.[0]?.code;

  return (
    <div dir="rtl" className="gui-stack gui-gap-xs gui-border gui-rounded-md gui-p-sm">
      {title ? (
        <p className="gui-text-sm gui-font-medium">{title}</p>
      ) : null}
      <p className="gui-text-sm gui-muted" role="status">
        {summary}
      </p>
      {import.meta.env.DEV && validationCode ? (
        <p className="gui-text-xs gui-muted" dir="ltr">
          {validationCode}
        </p>
      ) : null}
      <details className="gui-text-sm">
        <summary>جزئیات فنی</summary>
        <div className="gui-stack gui-gap-xs gui-mt-xs">
          {block.diagnostics?.length ? (
            <ul className="gui-list">
              {block.diagnostics.map((diagnostic, index) => (
                <li key={`${diagnostic.code}:${index}`}>
                  {diagnostic.code}: {diagnostic.message}
                </li>
              ))}
            </ul>
          ) : null}
          <pre dir="ltr" className="gui-json gui-scroll-x gui-text-xs">
            {safeJsonPreview(block.data)}
          </pre>
        </div>
      </details>
    </div>
  );
}

function StatusLabel({ status }: { status: RenderableBlockStatus }) {
  const labels: Record<RenderableBlockStatus, string> = {
    valid: "معتبر",
    recovered: "بازیابی‌شده",
    unsupported: "نوع ناشناخته",
    invalid: "نامعتبر؛ نمایش امن",
  };
  return (
    <span className="gui-text-sm gui-muted" role="status">
      {labels[status]}
    </span>
  );
}

function createValueRenderer(): ValueRenderer {
  let remainingNodes = MAX_RENDER_NODES;
  function renderValue(
    value: JsonValue,
    label?: string,
    depth = 0,
  ): ReactNode {
    remainingNodes -= 1;
    if (remainingNodes < 0) {
      return <p className="gui-text-sm gui-muted">ادامه برای محدودیت نمایش پنهان شد.</p>;
    }
    if (label && SENSITIVE_KEY.test(label)) {
      return (
        <ValueRow label={label}>
          <span aria-label="مقدار حساس پنهان شد">••••••</span>
        </ValueRow>
      );
    }
    if (depth >= MAX_RENDER_DEPTH && (Array.isArray(value) || isRecord(value))) {
      return (
        <details>
          <summary>{label ?? "ساختار عمیق"}</summary>
          <pre dir="ltr" className="gui-json gui-scroll-x">
            {safeJsonPreview(value)}
          </pre>
        </details>
      );
    }
    if (value === null) {
      return <ValueRow label={label}>خالی</ValueRow>;
    }
    if (typeof value === "boolean") {
      return <ValueRow label={label}>{value ? "بله" : "خیر"}</ValueRow>;
    }
    if (typeof value === "number") {
      return <ValueRow label={label}>{String(value)}</ValueRow>;
    }
    if (typeof value === "string") {
      return <StringValue value={value} label={label} />;
    }
    if (Array.isArray(value)) {
      return renderArray(value, label, depth, renderValue);
    }
    return renderObject(value, label, depth, renderValue);
  }
  return renderValue;
}

function StringValue({ value, label }: { value: string; label?: string }) {
  const safeValue = redactSecrets(value);
  if (safeValue.length <= MAX_STRING_PREVIEW) {
    return <ValueRow label={label}>{safeValue}</ValueRow>;
  }
  return (
    <ValueRow label={label}>
      <details>
        <summary>{safeValue.slice(0, MAX_STRING_PREVIEW)}… (متن کامل)</summary>
        <pre className="gui-json gui-scroll-x">{safeValue}</pre>
      </details>
    </ValueRow>
  );
}

function renderArray(
  values: JsonValue[],
  label: string | undefined,
  depth: number,
  renderValue: ValueRenderer,
): ReactNode {
  const objectRows =
    values.length > 0 && values.every((value) => isRecord(value));
  if (objectRows) {
    return renderObjectArray(
      values.filter(isRecord),
      label,
      depth,
      renderValue,
    );
  }

  return (
    <section className="gui-stack gui-gap-xs">
      <p className="gui-text-sm gui-font-medium">
        {label ? `${label} — ` : ""}فهرست ({values.length})
      </p>
      <ol className="gui-list">
        {values.slice(0, MAX_ARRAY_ITEMS).map((value, index) => (
          <li key={index}>
            {renderValue(value, `ردیف ${index + 1}`, depth + 1)}
          </li>
        ))}
      </ol>
      {values.length > MAX_ARRAY_ITEMS ? (
        <p className="gui-text-sm gui-muted">
          {values.length - MAX_ARRAY_ITEMS} مورد دیگر برای محدودیت نمایش پنهان شد.
        </p>
      ) : null}
    </section>
  );
}

function renderObjectArray(
  rows: Record<string, JsonValue>[],
  label: string | undefined,
  depth: number,
  renderValue: ValueRenderer,
) {
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))].slice(
    0,
    MAX_TABLE_COLUMNS,
  );
  return (
    <section className="gui-stack gui-gap-xs">
      <p className="gui-text-sm gui-font-medium">
        {label ? `${label} — ` : ""}جدول ({rows.length})
      </p>
      <div className="gui-table-wrap">
        <table className="gui-table">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, MAX_ARRAY_ITEMS).map((row, rowIndex) => (
              <tr key={rowIndex}>
                {columns.map((column) => (
                  <td key={column}>
                    {column in row ? (
                      renderValue(row[column], column, depth + 1)
                    ) : (
                      "—"
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > MAX_ARRAY_ITEMS ? (
        <p className="gui-text-sm gui-muted">
          {rows.length - MAX_ARRAY_ITEMS} ردیف دیگر برای محدودیت نمایش پنهان شد.
        </p>
      ) : null}
    </section>
  );
}

function renderObject(
  value: Record<string, JsonValue>,
  label: string | undefined,
  depth: number,
  renderValue: ValueRenderer,
): ReactNode {
  const entries = Object.entries(value).slice(0, MAX_OBJECT_FIELDS);
  const content = (
    <div className="gui-stack gui-gap-xs">
      {entries.map(([key, item]) => (
        <div key={key}>{renderValue(item, key, depth + 1)}</div>
      ))}
    </div>
  );
  const truncated =
    Object.keys(value).length > MAX_OBJECT_FIELDS ? (
      <p className="gui-text-sm gui-muted">
        {Object.keys(value).length - MAX_OBJECT_FIELDS} فیلد دیگر پنهان شد.
      </p>
    ) : null;

  if (depth === 0 && !label) {
    return (
      <>
        {content}
        {truncated}
      </>
    );
  }
  return (
    <details open={depth < 2}>
      <summary>{label ?? `شیء (${entries.length} فیلد)`}</summary>
      {content}
      {truncated}
    </details>
  );
}

function ValueRow({
  label,
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <div className="gui-stack gui-gap-xs">
      {label ? <span className="gui-text-sm gui-font-medium">{label}</span> : null}
      <span dir="auto" className="gui-text-sm gui-break-words">{children}</span>
    </div>
  );
}

function safeJsonPreview(value: JsonValue): string {
  let nodes = 0;
  function limit(item: JsonValue, depth: number): JsonValue {
    nodes += 1;
    if (nodes > 100 || depth > 5) return "[ادامه پنهان شد]";
    if (typeof item === "string") return redactSecrets(item).slice(0, 500);
    if (Array.isArray(item)) return item.slice(0, 20).map((child) => limit(child, depth + 1));
    if (isRecord(item)) {
      const result: Record<string, JsonValue> = {};
      for (const [key, child] of Object.entries(item).slice(0, 20)) {
        result[key] = SENSITIVE_KEY.test(key)
          ? "[مقدار حساس پنهان شد]"
          : limit(child, depth + 1);
      }
      return result;
    }
    return item;
  }
  return JSON.stringify(limit(value, 0), null, 2);
}

function redactSecrets(value: string): string {
  return SECRET_VALUE_PATTERNS.reduce(
    (result, pattern) => result.replace(pattern, "[مقدار حساس پنهان شد]"),
    value,
  );
}

function isRecord(value: JsonValue): value is Record<string, JsonValue> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
