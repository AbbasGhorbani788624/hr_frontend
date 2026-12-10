import type { ReactNode } from "react";
import type { ContentBlock } from "../types/content";
import { gapClassName, gridColsClass } from "./gap-styles";
import { cn } from "../utils/cn";
import { renderContentBlockChildren } from "../registry/RenderContentBlock";

type Props = {
  block: Extract<ContentBlock, { type: "grid" }>;
  keyPath: string;
  renderedChildren?: ReactNode[];
};

export function GridRenderer({
  block,
  keyPath,
  renderedChildren,
}: Props) {
  const children =
    renderedChildren ?? renderContentBlockChildren(block.children, keyPath);

  return (
    <section className="gui-section" aria-label={block.title ?? "Grid section"}>
      {block.title ? (
        <h4 className="gui-text-sm gui-font-medium gui-fg">{block.title}</h4>
      ) : null}
      <div
        className={cn(
          "gui-grid",
          gridColsClass(block.columns),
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
