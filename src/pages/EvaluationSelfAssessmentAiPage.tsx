import { Navigate, useParams, useSearchParams } from "react-router";

/** Legacy route — self-assessment chat lives on assignment workspace tab INITIAL. */
export function EvaluationSelfAssessmentAiPage() {
  const { assignmentId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const intent = searchParams.get("intent");
  const params = new URLSearchParams({ tab: "INITIAL" });
  if (intent === "start-self-assessment") {
    params.set("intent", "start-self-assessment");
  }
  return (
    <Navigate
      to={`/evaluation/assignments/${encodeURIComponent(assignmentId)}?${params.toString()}`}
      replace
    />
  );
}