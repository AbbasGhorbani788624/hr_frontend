"use client";

import { useState } from "react";
import type { ContentBlock } from "../types/content";
import { UnsupportedContentRenderer } from "./UnsupportedContentRenderer";

type Props = {
  block: Extract<ContentBlock, { type: "image" }>;
};

export function ImageRenderer({ block }: Props) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <UnsupportedContentRenderer
        message="Image could not be loaded"
        details={block.alt}
      />
    );
  }

  return (
    <figure className="gui-figure">
      <div className="gui-media">
        {/* Native img keeps the renderer framework-neutral. */}
        <img
          src={block.url}
          alt={block.alt}
          className="gui-cover"
          onError={() => setFailed(true)}
        />
      </div>
      {block.caption ? (
        <figcaption className="gui-caption">{block.caption}</figcaption>
      ) : null}
    </figure>
  );
}
