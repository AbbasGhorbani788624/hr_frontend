import type { OrgPlacementSubordinateNode } from "../orgPlacementTypes";
import { subordinateNodeId } from "./buildReportingFlow";

/** Subordinate branches with children start collapsed (indirect levels hidden). */
export function defaultCollapsedSubordinateIds(
  tree: OrgPlacementSubordinateNode[],
): Set<string> {
  const collapsed = new Set<string>();

  const walk = (nodes: OrgPlacementSubordinateNode[]) => {
    for (const node of nodes) {
      if (node.children.length > 0) {
        collapsed.add(subordinateNodeId(node.positionId));
        walk(node.children);
      }
    }
  };

  walk(tree);
  return collapsed;
}