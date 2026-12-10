import { AlertTriangle } from "lucide-react";
import { Card, CardContent } from "../components/ui/card";

type Props = {
  message: string;
  details?: string;
  raw?: unknown;
};

const SENSITIVE_KEY =
  /(?:password|passwd|secret|token|api[_-]?key|authorization|credential)/i;
const SECRET_VALUE_PATTERNS = [
  /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi,
  /\bsk-[A-Za-z0-9_-]{16,}\b/g,
  /\bAIza[A-Za-z0-9_-]{30,}\b/g,
  /\bAKIA[A-Z0-9]{16}\b/g,
];

export function UnsupportedContentRenderer({ message, details, raw }: Props) {
  const rawPreview = getRawPreview(raw);

  return (
    <Card className="gui-warning-box">
      <CardContent className="gui-row-start gui-gap-sm gui-text-sm">
        <AlertTriangle className="gui-icon-md gui-warning-icon" />
        <div>
          <p className="gui-warning-title">{message}</p>
          {details ? (
            <p className="gui-mt-xs gui-muted">{details}</p>
          ) : null}
          {rawPreview ? (
            <details className="gui-mt-sm">
              <summary>نمایش دادهٔ خام امن</summary>
              <pre dir="ltr" className="gui-json gui-scroll-x">
                <code>{rawPreview}</code>
              </pre>
            </details>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function getRawPreview(raw: unknown): string | null {
  if (raw === undefined) return null;
  let serialized: string;
  try {
    serialized = JSON.stringify(sanitizeRaw(raw), null, 2);
  } catch {
    return "ساختار خام قابل تبدیل به JSON نیست.";
  }
  if (!serialized) return String(raw);
  return serialized.length > 10_000
    ? `${serialized.slice(0, 10_000)}\n… (ادامه برای محدودیت اندازه نمایش داده نشد)`
    : serialized;
}

function sanitizeRaw(
  value: unknown,
  depth = 0,
  state: { nodes: number } = { nodes: 0 },
): unknown {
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
      .map((item) => sanitizeRaw(item, depth + 1, state));
  }
  if (typeof value !== "object") return String(value);

  const result: Record<string, unknown> = {};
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
      : sanitizeRaw(item, depth + 1, state);
  }
  return result;
}
