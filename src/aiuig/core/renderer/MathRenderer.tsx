"use client";

import { useMemo } from "react";
import katex from "katex";
import type { ContentBlock } from "../types/content";
import { UnsupportedContentRenderer } from "./UnsupportedContentRenderer";
import "katex/dist/katex.min.css";

type Props = {
  block: Extract<ContentBlock, { type: "math" }>;
};

export function MathRenderer({ block }: Props) {
  const rendered = useMemo(() => {
    try {
      return katex.renderToString(block.expression, {
        displayMode: block.displayMode ?? false,
        throwOnError: true,
        strict: "ignore",
      });
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : "Invalid expression",
      };
    }
  }, [block.expression, block.displayMode]);

  if (typeof rendered === "object" && "error" in rendered) {
    return (
      <UnsupportedContentRenderer
        message="نمایش فرمول ریاضی ممکن نشد."
        details={rendered.error}
      />
    );
  }

  return (
    <div
      className="gui-math"
      dir="ltr"
      aria-label="فرمول ریاضی"
      dangerouslySetInnerHTML={{ __html: rendered }}
    />
  );
}
