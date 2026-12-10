"use client";

import { Check, Copy } from "lucide-react";
import type { ContentBlock } from "../types/content";
import { Button } from "../components/ui/button";
import { useClipboard } from "../utils/use-clipboard";

type Props = {
  block: Extract<ContentBlock, { type: "code" }>;
};

export function CodeRenderer({ block }: Props) {
  const { status, copy } = useClipboard("generative-ui");

  return (
    <div dir="ltr" className="gui-code">
      <div className="gui-code-header">
        <span className="gui-truncate gui-text-xs gui-muted">
          {block.filename ?? block.language}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gui-button-xs"
          onClick={() => void copy(block.code)}
          aria-label={status === "success" ? "کد کپی شد" : "کپی کد"}
        >
          {status === "success" ? (
            <Check className="gui-icon-sm" />
          ) : (
            <Copy className="gui-icon-sm" />
          )}
          کپی
        </Button>
      </div>
      {status !== "idle" ? (
        <p
          role="status"
          className={
            status === "error"
              ? "gui-pad-x gui-text-xs gui-error-text"
              : "gui-pad-x gui-text-xs gui-muted"
          }
        >
          {status === "success"
            ? "کد کپی شد."
            : "کپی کد انجام نشد؛ دسترسی Clipboard در مرورگر در دسترس نیست."}
        </p>
      ) : null}
      <pre className="gui-pre">
        <code>{block.code}</code>
      </pre>
    </div>
  );
}
