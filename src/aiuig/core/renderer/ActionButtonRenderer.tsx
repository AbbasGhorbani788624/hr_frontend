"use client";

import type { ContentBlock } from "../types/content";
import { Button } from "../components/ui/button";

type Props = {
  block: Extract<ContentBlock, { type: "action_button" }>;
};

export function ActionButtonRenderer({ block }: Props) {
  return (
    <div className="gui-stack gui-gap-sm">
      <Button type="button" disabled>
        {block.label}
      </Button>
      <p role="status" className="gui-text-xs gui-muted">
        این عملیات در گفت‌وگو اجرا نمی‌شود.
      </p>
    </div>
  );
}
