import type { ReactNode } from "react";
import type { ContentBlock } from "../types/content";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { cn } from "../utils/cn";
import { renderContentBlockChildren } from "../registry/RenderContentBlock";

type Props = {
  block: Extract<ContentBlock, { type: "card" }>;
  keyPath: string;
  renderedChildren?: ReactNode[];
};

export function CardBlockRenderer({
  block,
  keyPath,
  renderedChildren,
}: Props) {
  const children =
    renderedChildren ?? renderContentBlockChildren(block.children, keyPath);

  return (
    <Card
      className={cn(
        block.variant === "muted" && "gui-card-muted",
        block.variant === "outline" && "gui-card-outline"
      )}
    >
      {(block.title || block.description) && (
        <CardHeader className="gui-header-tight">
          {block.title ? <CardTitle>{block.title}</CardTitle> : null}
          {block.description ? (
            <CardDescription>{block.description}</CardDescription>
          ) : null}
        </CardHeader>
      )}
      <CardContent
        className={cn(
          "gui-stack gui-gap-sm",
          !block.title && !block.description && "gui-content-loose"
        )}
      >
        {children.length ? (
          children
        ) : (
          <p className="gui-text-sm gui-muted">محتوایی برای نمایش وجود ندارد.</p>
        )}
      </CardContent>
    </Card>
  );
}
