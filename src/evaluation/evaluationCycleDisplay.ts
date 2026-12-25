import type { EvaluationCycle, EvaluationRelationship } from "./api";
import { evaluationRelationshipLabels } from "./evaluationRelationshipLabels";

export function formatCycleEnabledRelationships(
  relationships: EvaluationRelationship[] | undefined,
): string {
  if (!relationships?.length) {
    return "—";
  }
  return relationships
    .map((relationship) => evaluationRelationshipLabels[relationship] ?? relationship)
    .join("، ");
}

export function cyclePurposeText(cycle: Pick<EvaluationCycle, "purpose">): string {
  const trimmed = String(cycle.purpose ?? "").trim();
  return trimmed || "—";
}