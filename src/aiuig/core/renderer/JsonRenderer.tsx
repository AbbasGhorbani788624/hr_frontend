"use client";

import type { ContentBlock } from "../types/content";
import { GenericDataRenderer } from "./GenericDataRenderer";

type Props = {
  block: Extract<ContentBlock, { type: "json" }>;
};

export function JsonRenderer({ block }: Props) {
  return (
    <GenericDataRenderer
      block={{
        type: "generic",
        title: block.title ?? "JSON",
        data: block.data,
        status: "valid",
      }}
    />
  );
}
