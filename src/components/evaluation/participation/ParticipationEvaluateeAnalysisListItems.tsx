import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import {
  getEvaluationFinalForm,
  getEvaluationResult,
  getEvaluationSelfAssessment,
} from "../../../evaluation/api";
import { evaluationAnalysisFormContextFromForm } from "../../../evaluation/evaluationGoalAnalysisGenerative";
import { selfAssessmentStatusLabel } from "../../../evaluation/evaluationAiChatFormat";
import {
  participationHubFinalFormKey,
  participationHubFinalResultKey,
  participationHubSelfAssessmentKey,
} from "../../../evaluation/evaluationParticipationQueryKeys";
import {
  EvaluationPublishedResultSummary,
  PublishedEvaluationResultDetail,
  normalizePublishedSnapshotForView,
} from "../assignment/PublishedEvaluationResultView";
import { participationAssignmentWorkspaceHref } from "./participationAssignmentWorkspace";
import {
  canOpenSelfAssessmentAnalysis,
  participationSelfAssessmentAnalysisHref,
} from "./participationSelfAssessmentNav";
import {
  evaluateeAssignmentCycleLine,
  evaluateeAssignmentEvaluatorLine,
} from "./participateEvaluateeAnalysisHub";
import { SelfAssessmentAnalysisView } from "../assignment/SelfAssessmentAnalysisView";

export function SelfAssessmentListCard({
  assignment,
  companyId,
  defaultExpanded = false,
}: {
  assignment: EvaluationParticipationAssignment;
  companyId: string;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const status = assignment.selfAssessmentDisplayStatus;
  const canShowAnalysis = canOpenSelfAssessmentAnalysis(status);

  const query = useQuery({
    queryKey: participationHubSelfAssessmentKey(companyId, assignment.id),
    queryFn: () => getEvaluationSelfAssessment(companyId, assignment.id),
    enabled: expanded && canShowAnalysis && Boolean(companyId),
  });

  const workspaceHref = canShowAnalysis
    ? participationSelfAssessmentAnalysisHref(assignment.id, "evaluatee")
    : participationAssignmentWorkspaceHref(assignment.id, "INITIAL", {
        cartableView: "evaluatee",
      });

  return (
    <article className="rounded-xl border border-border bg-surface/80">
      <button
        type="button"
        className="flex w-full items-start justify-between gap-2 px-4 py-3 text-start"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="min-w-0">
          <span className="block text-sm font-bold text-text-primary">
            ارزیاب: {evaluateeAssignmentEvaluatorLine(assignment)}
          </span>
          <span className="mt-1 block text-xs text-text-secondary">
            {evaluateeAssignmentCycleLine(assignment)}
          </span>
          <span className="mt-2 inline-block text-[11px] font-medium text-text-secondary">
            {selfAssessmentStatusLabel(status)}
          </span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-text-secondary transition-transform ${
            expanded ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>
      {expanded ? (
        <div className="space-y-3 border-t border-border/60 px-4 py-3">
          {!canShowAnalysis ? (
            <p className="text-xs leading-6 text-text-secondary">
              تحلیل خودارزیابی هنوز آماده نیست.
            </p>
          ) : query.isLoading ? (
            <p className="text-xs text-text-secondary" role="status">
              در حال دریافت تحلیل…
            </p>
          ) : query.error ? (
            <p className="text-xs text-danger" role="alert">
              دریافت تحلیل انجام نشد.
            </p>
          ) : query.data?.analysis ? (
            <SelfAssessmentAnalysisView
              analysis={query.data.analysis}
              formContext={{
                schema: query.data.formSchema,
                responses: query.data.responses,
              }}
            />
          ) : query.data?.analysisError ? (
            <p className="text-xs text-danger">{query.data.analysisError}</p>
          ) : (
            <p className="text-xs text-text-secondary">متن تحلیل در دسترس نیست.</p>
          )}
          <Link
            to={workspaceHref}
            className="inline-flex text-xs font-semibold text-primary hover:underline"
          >
            {canShowAnalysis ? "مشاهده در تخصیص" : "ادامه خودارزیابی"}
          </Link>
        </div>
      ) : null}
    </article>
  );
}

export function FinalAnalysisListCard({
  assignment,
  companyId,
  defaultExpanded = false,
}: {
  assignment: EvaluationParticipationAssignment;
  companyId: string;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const published = Boolean(assignment.resultPublishedAt);

  const query = useQuery({
    queryKey: participationHubFinalResultKey(companyId, assignment.id),
    queryFn: () => getEvaluationResult(companyId, assignment.id),
    enabled: expanded && published && Boolean(companyId),
  });

  const finalFormQuery = useQuery({
    queryKey: participationHubFinalFormKey(companyId, assignment.id),
    queryFn: () => getEvaluationFinalForm(companyId, assignment.id),
    enabled: expanded && published && Boolean(companyId),
  });

  return (
    <article className="rounded-xl border border-border bg-surface/80">
      <button
        type="button"
        className="flex w-full items-start justify-between gap-2 px-4 py-3 text-start"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="min-w-0">
          <span className="block text-sm font-bold text-text-primary">
            ارزیاب: {evaluateeAssignmentEvaluatorLine(assignment)}
          </span>
          <span className="mt-1 block text-xs text-text-secondary">
            {evaluateeAssignmentCycleLine(assignment)}
          </span>
          <span
            className={`mt-2 inline-block text-[11px] font-semibold ${
              published ? "text-success" : "text-warning"
            }`}
          >
            {published ? "منتشرشده" : "در انتظار انتشار"}
          </span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-text-secondary transition-transform ${
            expanded ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>
      {expanded ? (
        <div className="space-y-3 border-t border-border/60 px-4 py-3">
          {!published ? (
            <p className="text-xs leading-6 text-text-secondary">
              پس از انتشار گزارش توسط سیستم، تحلیل نهایی اینجا نمایش داده می‌شود.
            </p>
          ) : query.isLoading ? (
            <p className="text-xs text-text-secondary" role="status">
              در حال دریافت گزارش…
            </p>
          ) : query.error ? (
            <p className="text-xs text-danger" role="alert">
              دریافت گزارش انجام نشد.
            </p>
          ) : query.data?.publishedSnapshot ? (
            <div className="space-y-3">
              <EvaluationPublishedResultSummary
                normalized={normalizePublishedSnapshotForView(
                  query.data.publishedSnapshot,
                )}
                published
              />
              <PublishedEvaluationResultDetail
                snapshot={query.data.publishedSnapshot}
                formContext={evaluationAnalysisFormContextFromForm(
                  finalFormQuery.data,
                )}
              />
            </div>
          ) : (
            <p className="text-xs text-text-secondary">گزارش در دسترس نیست.</p>
          )}
          <Link
            to={participationAssignmentWorkspaceHref(assignment.id, "END", {
              cartableView: "evaluatee",
            })}
            className="inline-flex text-xs font-semibold text-primary hover:underline"
          >
            مشاهده در تخصیص (پایان دوره)
          </Link>
        </div>
      ) : null}
    </article>
  );
}