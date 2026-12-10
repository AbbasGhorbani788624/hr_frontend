import type { ReactNode } from "react";
import type { ContentBlock } from "../types/content";
import { cn } from "../utils/cn";
import { gapClassName } from "./gap-styles";
import { renderContentBlockChildren } from "../registry/RenderContentBlock";

type Props = {
  block: Extract<ContentBlock, { type: "layout" }>;
  keyPath: string;
  renderedChildren?: ReactNode[];
};

export function LayoutRenderer({
  block,
  keyPath,
  renderedChildren,
}: Props) {
  const isRow = block.direction === "row";
  const children =
    renderedChildren ?? renderContentBlockChildren(block.children, keyPath);

  return (
    <section className="gui-section" aria-label={block.title ?? "Layout section"}>
      {block.title ? (
        <h4 className="gui-text-sm gui-font-medium gui-fg">{block.title}</h4>
      ) : null}
      <div
        className={cn(
          isRow ? "gui-layout-row" : "gui-layout-col",
          block.align === "center" && "gui-items-center",
          block.align === "stretch" && "gui-items-stretch",
          block.align === "start" && "gui-items-start",
          gapClassName(block.gap)
        )}
      >
        {children.length ? (
          children
        ) : (
          <p className="gui-text-sm gui-muted">محتوایی برای نمایش وجود ندارد.</p>
        )}
      </div>
    </section>
  );
}
