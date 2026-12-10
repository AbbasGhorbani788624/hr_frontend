"use client";

import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import type { ContentBlock } from "../types/content";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { UnsupportedContentRenderer } from "./UnsupportedContentRenderer";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

type Props = {
  block: Extract<ContentBlock, { type: "pdf" }>;
};

export function PdfRenderer({ block }: Props) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (error) {
    return (
      <UnsupportedContentRenderer
        message="PDF could not be loaded"
        details={error}
      />
    );
  }

  return (
    <Card>
      <CardHeader className="gui-header-tight">
        <CardTitle>{block.title ?? "PDF document"}</CardTitle>
        {numPages ? (
          <p className="gui-text-xs gui-muted">{numPages} page(s)</p>
        ) : null}
      </CardHeader>
      <CardContent>
        <div className="gui-pdf">
          <Document
            file={block.url}
            onLoadSuccess={({ numPages: n }) => setNumPages(n)}
            onLoadError={(e) => setError(e.message)}
            loading={<p className="gui-pad gui-text-sm gui-muted">Loading PDF…</p>}
          >
            <Page pageNumber={1} width={560} />
          </Document>
        </div>
        <p className="gui-mt-sm gui-text-xs gui-muted">
          External PDF URLs should be allowlisted on the server in production.
        </p>
      </CardContent>
    </Card>
  );
}
