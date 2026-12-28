import { useMemo } from "react";
import type { EvaluationParticipationAssignment } from "../../../evaluation/api";
import {
  filterParticipationAssignmentsForKartable,
  type ParticipationKartableBucketFilter,
} from "../../../evaluation/evaluationParticipationDisplay";
import {
  partitionParticipationAssignments,
  participationAssignmentsForWorkTab,
} from "../../../evaluation/participationCartablePartition";
import { ParticipationActionsSection } from "./ParticipationActionsSection";
import { ParticipationArchivesByCycle } from "./ParticipationArchivesSection";
import { ParticipationKartableToolbar } from "./ParticipationKartableToolbar";

export type ParticipationKartableSection = "actions" | "archives";

type ParticipationRoleCartablePanelProps = {
  assignments: EvaluationParticipationAssignment[];
  lens: "evaluatee" | "evaluator";
  companyId: string;
  section: ParticipationKartableSection;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  bucketFilter: ParticipationKartableBucketFilter;
  onBucketFilterChange: (value: ParticipationKartableBucketFilter) => void;
  onGoToArchives?: () => void;
  archivesCount?: number;
};

export function ParticipationRoleCartablePanel({
  assignments,
  lens,
  companyId,
  section,
  searchQuery,
  onSearchQueryChange,
  bucketFilter,
  onBucketFilterChange,
  onGoToArchives,
  archivesCount = 0,
}: ParticipationRoleCartablePanelProps) {
  const role = lens === "evaluatee" ? "EVALUATEE" : "EVALUATOR";
  const { active, archives } = partitionParticipationAssignments(
    assignments,
    role,
  );
  const workTabAssignments = useMemo(
    () => participationAssignmentsForWorkTab(assignments, lens),
    [assignments, lens],
  );
  const counterparty = lens === "evaluator" ? "EVALUATEE" : "EVALUATOR";
  const emphasizeCycle = lens === "evaluator";

  const filteredActive = useMemo(
    () =>
      filterParticipationAssignmentsForKartable(workTabAssignments, {
        searchQuery,
        bucketFilter,
        lens,
      }),
    [workTabAssignments, searchQuery, bucketFilter, lens],
  );

  const filteredArchives = useMemo(
    () =>
      filterParticipationAssignmentsForKartable(archives, {
        searchQuery,
        bucketFilter: "ALL",
        lens,
      }),
    [archives, searchQuery, lens],
  );

  if (section === "actions") {
    const showEmptyFiltered =
      workTabAssignments.length > 0 && filteredActive.length === 0;
    const actionsEmpty = workTabAssignments.length === 0;

    return (
      <div className="space-y-4">
        {workTabAssignments.length > 0 ? (
          <ParticipationKartableToolbar
            searchQuery={searchQuery}
            onSearchQueryChange={onSearchQueryChange}
            bucketFilter={bucketFilter}
            onBucketFilterChange={onBucketFilterChange}
            showBucketFilter
            resultCount={filteredActive.length}
            totalCount={workTabAssignments.length}
          />
        ) : null}

        {showEmptyFiltered ? (
          <p className="text-sm text-text-secondary" role="status">
            موردی با این جستجو یا فیلتر پیدا نشد.
          </p>
        ) : null}

        {actionsEmpty ? (
          <motionlessEmptyActive
            archivesCount={archivesCount}
            onGoToArchives={onGoToArchives}
          />
        ) : showEmptyFiltered ? null : (
          <ParticipationActionsSection
            assignments={filteredActive}
            lens={lens}
            counterparty={counterparty}
            emphasizeCycle={emphasizeCycle}
            cartableView={lens}
            emptyMessage="در حال حاضر تخصیص فعالی برای پیگیری ندارید."
          />
        )}
      </div>
    );
  }

  const showEmptyFiltered =
    archives.length > 0 && filteredArchives.length === 0;

  return (
    <div className="space-y-4">
      {archives.length > 0 ? (
        <ParticipationKartableToolbar
          searchQuery={searchQuery}
          onSearchQueryChange={onSearchQueryChange}
          bucketFilter="ALL"
          onBucketFilterChange={() => {}}
          showBucketFilter={false}
          resultCount={filteredArchives.length}
          totalCount={archives.length}
        />
      ) : null}

      {showEmptyFiltered ? (
        <p className="text-sm text-text-secondary" role="status">
          موردی با این جستجو پیدا نشد.
        </p>
      ) : null}

      {archives.length === 0 ? (
        <p className="text-sm text-text-secondary" role="status">
          سابقه‌ای برای نمایش نیست.
        </p>
      ) : showEmptyFiltered ? null : (
        <ParticipationArchivesByCycle
          key={lens}
          assignments={filteredArchives}
          counterparty={counterparty}
          emphasizeCycle={emphasizeCycle}
          companyId={companyId}
          cartableView={lens}
          showPublishedResults={lens === "evaluatee"}
          emptyMessage="سابقه‌ای برای نمایش نیست."
          lens={lens}
        />
      )}
    </div>
  );
}

function motionlessEmptyActive({
  archivesCount,
  onGoToArchives,
}: {
  archivesCount: number;
  onGoToArchives?: () => void;
}) {
  return (
    <div
      className="rounded-lg border border-dashed border-border/80 px-3 py-3 text-sm"
      role="status"
    >
      <p className="text-text-primary">
        در حال حاضر تخصیص فعالی برای پیگیری ندارید.
      </p>
      {archivesCount > 0 && onGoToArchives ? (
        <button
          type="button"
          className="mt-2 text-xs font-semibold text-primary hover:underline"
          onClick={onGoToArchives}
        >
          مشاهده سوابق
        </button>
      ) : null}
    </div>
  );
}