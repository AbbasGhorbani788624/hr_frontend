import type { SelfAssessmentDisplayStatus } from "../../../evaluation/api";
import type { ParticipationCartableView } from "./participationViewPersistence";

export const SELF_ASSESSMENT_CHAT_HASH = "self-assessment-chat";

/** تحلیل خودارزیابی فقط پس از ANALYZED — همان الگوی SelfAssessmentHubCard */
export function canOpenSelfAssessmentAnalysis(
  status: SelfAssessmentDisplayStatus | undefined,
): boolean {
  return status === "ANALYZED";
}

export function participationSelfAssessmentAnalysisHref(
  assignmentId: string,
  cartableView?: ParticipationCartableView,
): string {
  const params = new URLSearchParams({
    tab: "INITIAL",
    intent: "open-self-assessment-chat",
    from: "participation",
  });
  if (cartableView && cartableView !== "evaluatee") {
    params.set("cartableView", cartableView);
  }
  return `/evaluation/assignments/${encodeURIComponent(assignmentId)}?${params.toString()}#${SELF_ASSESSMENT_CHAT_HASH}`;
}