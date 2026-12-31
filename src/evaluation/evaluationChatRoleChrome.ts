/** Presentation-only chrome for evaluation AI chat roles. */

export type EvaluationChatSenderRole = "EVALUATEE" | "EVALUATOR" | "AI" | string;

const evaluatee = {
  bubble:
    "border-info/35 bg-info-subtle dark:border-info/45 dark:bg-info-subtle/25",
  avatar:
    "bg-info-subtle text-info dark:bg-info/25 dark:text-info",
} as const;

const evaluator = {
  bubble:
    "border-success/35 bg-success-subtle dark:border-success/45 dark:bg-success-subtle/25",
  avatar:
    "bg-success-subtle text-success dark:bg-success/25 dark:text-success",
} as const;

const ai = {
  bubble:
    "border-border bg-surface-elevated shadow-sm dark:border-border-strong/60 dark:bg-surface",
  avatar:
    "bg-primary-light text-primary dark:bg-primary-light/35 dark:text-primary",
} as const;

const fallback = {
  bubble: "border-border bg-surface",
  avatar: "bg-surface-hover text-text-secondary",
} as const;

export function evaluationChatRoleBubbleClass(role: EvaluationChatSenderRole) {
  if (role === "EVALUATEE") return evaluatee.bubble;
  if (role === "EVALUATOR") return evaluator.bubble;
  if (role === "AI") return ai.bubble;
  return fallback.bubble;
}

export function evaluationChatRoleAvatarClass(role: EvaluationChatSenderRole) {
  if (role === "EVALUATEE") return evaluatee.avatar;
  if (role === "EVALUATOR") return evaluator.avatar;
  if (role === "AI") return ai.avatar;
  return fallback.avatar;
}

/** Shared timeline / inline form blocks (same roles as chat bubbles). */
export const evaluationTimelineBlockClass = {
  EVALUATEE: evaluatee,
  EVALUATOR: evaluator,
  AI: ai,
} as const;