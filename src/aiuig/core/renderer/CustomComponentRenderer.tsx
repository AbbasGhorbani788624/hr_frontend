"use client";

import type { ContentBlock } from "../types/content";
import { useComponentRegistry } from "../registry/component-registry-context";
import { hasUnsafeProps } from "../registry/unsafe-props";
import { UnsupportedContentRenderer } from "./UnsupportedContentRenderer";

type Props = {
  block: Extract<ContentBlock, { type: "custom" }>;
};

export function CustomComponentRenderer({ block }: Props) {
  const registry = useComponentRegistry();
  const definition = registry.get(block.component);

  if (!definition) {
    return (
      <UnsupportedContentRenderer
        message="Unknown custom component"
        details={String(block.component)}
      />
    );
  }

  const parsed = definition.schema.safeParse(block.props);
  if (!parsed.success) {
    return invalidProps(block.component, parsed.error.message);
  }

  if (hasUnsafeProps(parsed.data)) {
    return invalidProps(
      block.component,
      "Props must be JSON-safe values without functions or runtime objects"
    );
  }

  const Component = definition.component;
  return <Component {...parsed.data} />;
}

function invalidProps(name: string, details: string) {
  return (
    <UnsupportedContentRenderer
      message={`Invalid props for ${name}`}
      details={details}
    />
  );
}
