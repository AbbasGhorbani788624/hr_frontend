import type { AssignmentAiPosterRole } from "./evaluationAssignmentAiFormOwnership";

export type { AssignmentAiPosterRole } from "./evaluationAssignmentAiFormOwnership";
export {
  canPosterCompleteAssignmentAiForm,
  messageHasCollectableAiForm,
  resolveAssignmentAiFormOwnerRole,
} from "./evaluationAssignmentAiFormOwnership";

export const FORM_RESPONSE_CONTENT_PREFIX = "پاسخ‌های فرم «";

export function isAssignmentAiFormResponseContent(
  content: string | null | undefined,
): boolean {
  return String(content ?? "").trimStart().startsWith(FORM_RESPONSE_CONTENT_PREFIX);
}

const formResponseLinePattern =
  /^-\s+(.+?)\s+\([^)]+\):\s+(.+)$/;

function formatFormResponseValue(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "—";
  }
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (parsed === "" || parsed == null) {
      return "—";
    }
    return String(parsed);
  } catch {
    return trimmed;
  }
}

/** User-facing chat bubble text for stored form-submit payloads (hides field ids). */
export function formatAssignmentAiFormResponseForDisplay(
  content: string | null | undefined,
): string {
  const text = String(content ?? "");
  if (!isAssignmentAiFormResponseContent(text)) {
    return text;
  }
  const lines = text.split("\n");
  const header = lines[0]?.trim() ?? "";
  const bullets: string[] = [];
  for (const line of lines.slice(1)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("-")) {
      continue;
    }
    const match = formResponseLinePattern.exec(trimmed);
    if (!match) {
      continue;
    }
    const label = match[1].trim();
    const value = formatFormResponseValue(match[2]);
    if (value === "—" && label.includes("اختیاری")) {
      continue;
    }
    bullets.push(`• ${label}: ${value}`);
  }
  if (!bullets.length) {
    return header || "پاسخ‌های فرم ارسال شد.";
  }
  return [header, ...bullets].join("\n");
}

/** Chat is optional; composer is open when phase/role allow posting. */
export function resolveAssignmentAiComposerAccess({
  posterRole,
}: {
  posterRole: AssignmentAiPosterRole | null;
}): { canPost: boolean; disabledReason?: string } {
  if (!posterRole) {
    return { canPost: false };
  }
  return { canPost: true };
}