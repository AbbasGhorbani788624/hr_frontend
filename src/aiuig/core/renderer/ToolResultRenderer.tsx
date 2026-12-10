import { Loader2, Wrench } from "lucide-react";
import type { ContentBlock } from "../types/content";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";

type Props = {
  block: Extract<ContentBlock, { type: "tool_result" }>;
};

export function ToolResultRenderer({ block }: Props) {
  const variant =
    block.status === "success"
      ? "success"
      : block.status === "error"
        ? "error"
        : "warning";
  const statusLabel =
    block.status === "success"
      ? "انجام شد"
      : block.status === "error"
        ? "خطا"
        : "در حال اجرا";

  return (
    <Card>
      <CardHeader className="gui-row-start gui-between gui-gap-sm gui-header-tight">
        <div className="gui-row gui-gap-sm">
          {block.status === "pending" ? (
            <Loader2 className="gui-icon gui-muted gui-spin" />
          ) : (
            <Wrench className="gui-icon gui-muted" />
          )}
          <CardTitle>{block.toolName}</CardTitle>
        </div>
        <Badge variant={variant}>{statusLabel}</Badge>
      </CardHeader>
      <CardContent className="gui-stack gui-gap-sm">
        {block.summary ? (
          <p className="gui-text-sm gui-muted">{block.summary}</p>
        ) : null}
        {block.data !== undefined ? (
          <pre className="gui-json">
            <code>{JSON.stringify(block.data, null, 2)}</code>
          </pre>
        ) : null}
      </CardContent>
    </Card>
  );
}
