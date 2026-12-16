"use client";

import { Children, isValidElement, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ContentBlock } from "../types/content";
import { useClipboard } from "../utils/use-clipboard";
import { Button } from "../components/ui/button";

type Props = {
  block: Extract<ContentBlock, { type: "text" }>;
};

export function TextRenderer({ block }: Props) {
  if (!block.content.trim()) {
    return <p className="gui-text-sm gui-muted">متنی برای نمایش وجود ندارد.</p>;
  }

  return (
    <div dir="auto" className="gui-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children, ...props }) => (
            <p dir="auto" {...props}>
              {children}
            </p>
          ),
          h1: ({ children, ...props }) => (
            <h1 dir="auto" {...props}>
              {children}
            </h1>
          ),
          h2: ({ children, ...props }) => (
            <h2 dir="auto" {...props}>
              {children}
            </h2>
          ),
          h3: ({ children, ...props }) => (
            <h3 dir="auto" {...props}>
              {children}
            </h3>
          ),
          h4: ({ children, ...props }) => (
            <h4 dir="auto" {...props}>
              {children}
            </h4>
          ),
          h5: ({ children, ...props }) => (
            <h5 dir="auto" {...props}>
              {children}
            </h5>
          ),
          h6: ({ children, ...props }) => (
            <h6 dir="auto" {...props}>
              {children}
            </h6>
          ),
          blockquote: ({ children, ...props }) => (
            <blockquote dir="auto" {...props}>
              {children}
            </blockquote>
          ),
          li: ({ children, ...props }) => (
            <li dir="auto" {...props}>
              {children}
            </li>
          ),
          code: ({ children, className, ...props }) => (
            <code dir="ltr" className={className} {...props}>
              {children}
            </code>
          ),
          pre: ({ children }) => <MarkdownCodeBlock>{children}</MarkdownCodeBlock>,
          th: ({ children, style, ...props }) => (
            <th
              {...props}
              data-align={style?.textAlign}
              dir="auto"
              style={style}
            >
              {children}
            </th>
          ),
          td: ({ children, style, ...props }) => (
            <td
              {...props}
              data-align={style?.textAlign}
              dir="auto"
              style={style}
            >
              {children}
            </td>
          ),
          a: ({ href, children, ...props }) => {
            const safe =
              href &&
              (href.startsWith("http://") || href.startsWith("https://"));
            if (!safe) {
              return <span>{children}</span>;
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                {...props}
              >
                {children}
              </a>
            );
          },
          table: ({ children, ...props }) => (
            <div className="gui-table-wrap">
              <table className="gui-table" {...props}>
                {children}
              </table>
            </div>
          ),
        }}
      >
        {block.content}
      </ReactMarkdown>
    </div>
  );
}

function MarkdownCodeBlock({ children }: { children: ReactNode }) {
  const { status, copy } = useClipboard("ai-studio");
  const code = getTextContent(children);

  return (
    <div dir="ltr" className="gui-code">
      <div className="gui-code-header">
        <span dir="rtl" className="gui-text-xs gui-muted">
          کد
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => void copy(code)}
          aria-label={status === "success" ? "کد کپی شد" : "کپی کد"}
        >
          {status === "success" ? "کپی شد" : "کپی"}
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
      <pre className="gui-pre">{children}</pre>
    </div>
  );
}

function getTextContent(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) => {
      if (typeof child === "string" || typeof child === "number") {
        return String(child);
      }
      if (isValidElement<{ children?: ReactNode }>(child)) {
        return getTextContent(child.props.children);
      }
      return "";
    })
    .join("");
}
