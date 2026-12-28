import { useEffect, useMemo, useState } from "react";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import {
  getParticipationAssignmentsPageSize,
  sortParticipationAssignmentsNewestFirst,
} from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import { ParticipationAnalysisHubToolbar } from "./ParticipationAnalysisHubToolbar";
import { FinalAnalysisListCard } from "./ParticipationEvaluateeAnalysisListItems";
import {
  applyFinalAnalysisHubFilter,
  filterEvaluateeFinalAnalysisHub,
  searchEvaluateeHubAssignments,
  type FinalAnalysisHubFilter,
} from "./participateEvaluateeAnalysisHub";

const FILTER_OPTIONS: { value: FinalAnalysisHubFilter; label: string }[] = [
  { value: "ALL", label: "همه" },
  { value: "PUBLISHED", label: "منتشرشده" },
  { value: "WAITING", label: "در انتظار انتشار" },
];

type Props = {
  assignments: EvaluationParticipationAssignment[];
  companyId: string;
};

export function ParticipationEvaluateeFinalAnalysisPanel({
  assignments,
  companyId,
}: Props) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<FinalAnalysisHubFilter>("ALL");
  const pageSize = getParticipationAssignmentsPageSize();
  const [visibleCount, setVisibleCount] = useState(pageSize);

  const baseList = useMemo(
    () =>
      sortParticipationAssignmentsNewestFirst(
        filterEvaluateeFinalAnalysisHub(assignments),
      ),
    [assignments],
  );

  const filtered = useMemo(() => {
    const searched = searchEvaluateeHubAssignments(baseList, searchQuery);
    return applyFinalAnalysisHubFilter(searched, filter);
  }, [baseList, searchQuery, filter]);

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [filtered, pageSize, searchQuery, filter]);

  const visible = filtered.slice(0, visibleCount);
  const remaining = filtered.length - visible.length;

  if (baseList.length === 0) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        گزارش نهایی برای نمایش نیست (پس از ارسال و انتشار فرم نهایی اینجا ظاهر
        می‌شود).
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
                <FinalAnalysisListCard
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