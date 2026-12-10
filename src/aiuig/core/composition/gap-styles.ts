import type { ContentBlock } from "../types/content";

type Gap = NonNullable<
  Extract<ContentBlock, { type: "layout" | "grid" }>["gap"]
>;

export function gapClassName(gap: Gap | undefined): string {
  switch (gap) {
    case "sm":
      return "gui-gap-sm";
    case "lg":
      return "gui-gap-lg";
    case "md":
    default:
      return "gui-gap-md";
  }
}

export function gridColsClass(columns: 1 | 2 | 3 | 4): string {
  switch (columns) {
    case 1:
      return "gui-grid-1";
    case 2:
      return "gui-grid-2";
    case 3:
      return "gui-grid-3";
    case 4:
      return "gui-grid-4";
    default:
      return "gui-grid-1";
  }
}
