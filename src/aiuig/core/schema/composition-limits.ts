/** Max composable container nesting depth (layout/grid/card). */
export const MAX_COMPOSITION_DEPTH = 4;

/** Max direct children per layout/grid/card. */
export const MAX_CONTAINER_CHILDREN = 12;

/** Max total nodes in a single response tree (roots + all descendants). */
export const MAX_COMPOSITION_NODES = 100;

const COMPOSABLE_TYPES = new Set(["layout", "grid", "card"]);

type BlockLike = {
  type: string;
  children?: BlockLike[];
};

function isComposable(block: BlockLike): block is BlockLike & {
  children: BlockLike[];
} {
  return COMPOSABLE_TYPES.has(block.type) && Array.isArray(block.children);
}

export function validateCompositionTree(blocks: BlockLike[]): string | null {
  const state = { count: 0 };
  for (const block of blocks) {
    const err = walkBlock(block, 1, state);
    if (err) return err;
  }
  return null;
}

function walkBlock(
  block: BlockLike,
  depth: number,
  state: { count: number }
): string | null {
  state.count += 1;
  if (state.count > MAX_COMPOSITION_NODES) {
    return "Composition tree exceeds maximum block count.";
  }

  if (!isComposable(block)) {
    return null;
  }

  if (depth > MAX_COMPOSITION_DEPTH) {
    return "Composition nesting exceeds maximum depth.";
  }

  if (block.children.length > MAX_CONTAINER_CHILDREN) {
    return "Composable block has too many children.";
  }

  for (const child of block.children) {
    const err = walkBlock(child, depth + 1, state);
    if (err) return err;
  }

  return null;
}
