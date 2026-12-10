"use client";

import type { ContentBlock } from "../types/content";
import { BrowserOnlyRenderer } from "./BrowserOnlyRenderer";
import { UnsupportedContentRenderer } from "./UnsupportedContentRenderer";

type Props = {
  block: Extract<ContentBlock, { type: "pdf" }>;
};

const loadPdfRenderer = () =>
  import("./PdfRenderer").then((module) => module.PdfRenderer);

export function PdfRendererLoader({ block }: Props) {
  return (
    <BrowserOnlyRenderer
      load={loadPdfRenderer}
      componentProps={{ block }}
      loading={<p className="gui-text-sm gui-muted">Loading PDF viewer…</p>}
      renderError={(error) => (
        <UnsupportedContentRenderer
          message="PDF renderer could not be loaded"
          details={error.message}
        />
      )}
    />
  );
}
