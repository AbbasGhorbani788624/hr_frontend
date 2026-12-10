import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import type { ContentBlock } from "../types/content";

type ContentBlockType = ContentBlock["type"];

export type BlockRenderer = (
  block: ContentBlock,
  keyPath: string,
  renderedChildren?: ReactNode[]
) => ReactNode;

export type BlockRendererRegistry = {
  get(type: string): BlockRenderer | undefined;
  has(type: string): boolean;
};

const BlockRendererRegistryContext =
  createContext<BlockRendererRegistry | null>(null);

export function BlockRendererRegistryProvider({
  registry,
  children,
}: {
  registry: BlockRendererRegistry;
  children: ReactNode;
}) {
  return (
    <BlockRendererRegistryContext.Provider value={registry}>
      {children}
    </BlockRendererRegistryContext.Provider>
  );
}

export function useBlockRendererRegistry(
  fallback: BlockRendererRegistry
): BlockRendererRegistry {
  return useContext(BlockRendererRegistryContext) ?? fallback;
}

type TypedBlockRenderer<Type extends ContentBlockType> = (
  block: Extract<ContentBlock, { type: Type }>,
  keyPath: string,
  renderedChildren?: ReactNode[]
) => ReactNode;

export function defineBlockRenderer<Type extends ContentBlockType>(
  type: Type,
  render: TypedBlockRenderer<Type>
): BlockRenderer {
  return (block, keyPath, renderedChildren) => {
    if (block.type !== type) {
      throw new Error(`Renderer registered for "${type}" received "${block.type}".`);
    }

    return render(
      block as Extract<ContentBlock, { type: Type }>,
      keyPath,
      renderedChildren
    );
  };
}

export function createBlockRendererRegistry(
  definitions: Partial<Record<ContentBlockType, BlockRenderer>>
): BlockRendererRegistry {
  const renderers = new Map(
    Object.entries(definitions).filter(
      (entry): entry is [ContentBlockType, BlockRenderer] =>
        typeof entry[1] === "function"
    )
  );

  return Object.freeze({
    get(type: string) {
      return renderers.get(type as ContentBlockType);
    },
    has(type: string) {
      return renderers.has(type as ContentBlockType);
    },
  });
}
