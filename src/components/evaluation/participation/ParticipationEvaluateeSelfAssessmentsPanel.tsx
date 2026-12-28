import { useEffect, useMemo, useState } from "react";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import {
  getParticipationAssignmentsPageSize,
  sortParticipationAssignmentsNewestFirst,
} from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import { ParticipationAnalysisHubToolbar } from "./ParticipationAnalysisHubToolbar";
import { SelfAssessmentListCard } from "./ParticipationEvaluateeAnalysisListItems";
import {
  applySelfAssessmentHubFilter,
  filterEvaluateeSelfAssessmentHub,
  searchEvaluateeHubAssignments,
  type SelfAssessmentHubFilter,
} from "./participateEvaluateeAnalysisHub";

const FILTER_OPTIONS: { value: SelfAssessmentHubFilter; label: string }[] = [
  { value: "ALL", label: "همه" },
  { value: "ANALYZED", label: "تحلیل‌شده" },
  { value: "IN_PROGRESS", label: "در جریان" },
];

type Props = {
  assignments: EvaluationParticipationAssignment[];
  companyId: string;
};

export function ParticipationEvaluateeSelfAssessmentsPanel({
  assignments,
  companyId,
}: Props) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<SelfAssessmentHubFilter>("ALL");
  const pageSize = getParticipationAssignmentsPageSize();
  const [visibleCount, setVisibleCount] = useState(pageSize);

  const baseList = useMemo(
    () =>
      sortParticipationAssignmentsNewestFirst(
        filterEvaluateeSelfAssessmentHub(assignments),
      ),
    [assignments],
  );

  const filtered = useMemo(() => {
    const searched = searchEvaluateeHubAssignments(baseList, searchQuery);
    return applySelfAssessmentHubFilter(searched, filter);
  }, [baseList, searchQuery, filter]);

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [filtered, pageSize, searchQuery, filter]);

  const visible = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visible.length;

  if (baseList.length === 0) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        خودارزیابی ثبت‌شده‌ای برای نمایش نیست.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <ParticipationAnalysisHubToolbar
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        filter={filter}
        onFilterChange={setFilter}
        filterOptions={FILTER_OPTIONS}
        resultCount={filtered.length}
        totalCount={baseList.length}
      />
      {filtered.length === 0 ? (
        <p className="text-sm text-text-secondary" role="status">
          موردی با این جستجو یا فیلتر پیدا نشد.
        </p>
      ) : (
        <>
          <ul className="space-y-3">
            {visible.map((assignment) => (
              <li key={assignment.id}>
                <SelfAssessmentListCard
                  assignment={assignment}
                  companyId={companyId}
                />
              </li>
            ))}
          </ul>
          {remaining > 0 ? (
            <button
              type="button"
              className="text-xs font-semibold text-primary hover:underline"
              onClick={() =>
                setVisibleCount((count) =>
                  Math.min(count + pageSize, filtered.length),
                )
              }
            >
              نمایش {toFarsiNumber(String(Math.min(pageSize, remaining)))} مورد
              دیگر ({toFarsiNumber(String(remaining))} باقی‌مانده)
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}