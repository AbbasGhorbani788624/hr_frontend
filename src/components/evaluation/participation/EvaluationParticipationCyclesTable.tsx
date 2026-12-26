import { Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { PaginationControls } from "../../ui/PaginationControls";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../../ui/tableStyles";
import type { EvaluationParticipationCycleGroup } from "../../../evaluation/evaluationParticipationDisplay";
import {
  EvaluationCyclePurposeLine,
  EvaluationCycleStatusBadge,
} from "../EvaluationCycleInfoPanel";
import {
  filterParticipationCycleGroups,
  formatPersianDate,
  getParticipationCyclesPageSize,
  isUnknownParticipationCycleGroup,
  paginateParticipationCycleGroups,
  participationCycleGroupRolesSummary,
  participationCycleGroupTitle,
  type ParticipationCycleStatusFilter,
} from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import {
  participationAssignmentTab,
  participationAssignmentWorkspaceHref,
} from "./participationAssignmentWorkspace";

export function EvaluationParticipationCyclesTable({
  groups,
}: {
  groups: EvaluationParticipationCycleGroup[];
}) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<ParticipationCycleStatusFilter>("ALL");
  const [page, setPage] = useState(1);
  const pageSize = getParticipationCyclesPageSize();

  const filtered = useMemo(
    () => filterParticipationCycleGroups(groups, { searchQuery, statusFilter }),
    [groups, searchQuery, statusFilter],
  );

  const { pageItems, safePage, totalPages, total } = useMemo(
    () => paginateParticipationCycleGroups(filtered, page, pageSize),
    [filtered, page, pageSize],
  );

  const openCycleGroup = useCallback(
    (group: EvaluationParticipationCycleGroup) => {
      if (isUnknownParticipationCycleGroup(group.cycleId)) {
        const first = group.assignments[0];
        if (!first) {
          return;
        }
        navigate(
          participationAssignmentWorkspaceHref(
            first.id,
            participationAssignmentTab(first),
            { cartableView: "evaluatee" },
          ),
        );
        return;
      }
      navigate(
        `/evaluation/participation/cycles/${encodeURIComponent(group.cycleId)}`,
      );
    },
    [navigate],
  );

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  return (
    <section className="space-y-4 rounded-xl bg-surface/40 p-4 sm:p-5">
      <ParticipationCyclesFilters
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />

      <p className="text-xs text-text-secondary">
        {toFarsiNumber(String(total))} دوره
        {filtered.length !== groups.length
          ? ` (از ${toFarsiNumber(String(groups.length))} دورهٔ مشارکت شما)`
          : null}
      </p>

      {pageItems.length > 0 ? (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className={dataTableClassName}>
              <thead>
                <tr>
                  <th className={dataTableHeadCellClassName}>نام دوره</th>
                  <th className={dataTableHeadCellClassName}>هدف</th>
                  <th className={dataTableHeadCellClassName}>بازه زمانی</th>
                  <th className={dataTableHeadCellClassName}>وضعیت</th>
                  <th className={dataTableHeadCellClassName}>تخصیص‌ها</th>
                  <th className={dataTableHeadCellClassName}>نقش‌ها</th>
                  <th className={dataTableHeadCellClassName}>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((group) => (
                  <ParticipationCycleGroupTableRow
                    key={group.cycleId}
                    group={group}
                    onOpen={() => openCycleGroup(group)}
                  />
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {pageItems.map((group) => (
              <li key={group.cycleId}>
                <ParticipationCycleGroupMobileCard
                  group={group}
                  onOpen={() => openCycleGroup(group)}
                />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-text-secondary">
          دوره‌ای با این فیلتر یافت نشد.
        </p>
      )}

      <PaginationControls
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </section>
  );
}

function ParticipationCyclesFilters({
  searchQuery,
  onSearchQueryChange,
  statusFilter,
  onStatusFilterChange,
}: {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  statusFilter: ParticipationCycleStatusFilter;
  onStatusFilterChange: (value: ParticipationCycleStatusFilter) => void;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="relative min-w-[12rem] flex-1 sm:max-w-md">
        <Search
          className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => onSearchQueryChange(event.target.value)}
          placeholder="جستجو بر اساس نام دوره مدیریت عملکرد…"
          className="h-10 w-full rounded-xl border border-border bg-background pe-10 ps-3 text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["ALL", "همه"],
            ["ACTIVE", "فعال"],
            ["COMPLETED", "پایان دوره"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => onStatusFilterChange(id)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === id
                ? "bg-primary text-white"
                : "border border-border bg-background text-text-secondary hover:border-primary/40"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ParticipationCycleGroupTableRow({
  group,
  onOpen,
}: {
  group: EvaluationParticipationCycleGroup;
  onOpen: () => void;
}) {
  const unknown = isUnknownParticipationCycleGroup(group.cycleId);
  const title = participationCycleGroupTitle(group);
  const actionLabel = unknown ? "ورود به تخصیص" : "مشاهده";

  return (
    <tr className="border-t border-border/60">
      <td className={`${dataTableBodyCellClassName} text-start font-medium`}>
        {title}
        {!unknown && group.cycle?.cycleNumber != null ? (
          <span className="mt-0.5 block text-xs font-normal text-text-secondary">
            دوره {toFarsiNumber(String(group.cycle.cycleNumber))}
          </span>
        ) : null}
      </td>
      <td
        className={`${dataTableBodyCellClassName} max-w-[12rem] text-start text-xs`}
      >
        {group.cycle ? (
          <EvaluationCyclePurposeLine cycle={group.cycle} />
        ) : (
          "—"
        )}
      </td>
      <td className={`${dataTableBodyCellClassName} text-xs whitespace-nowrap`}>
        {formatPersianDate(group.cycle?.startDate)}
        <span className="text-text-secondary"> — </span>
        {formatPersianDate(group.cycle?.endDate)}
      </td>
      <td className={dataTableBodyCellClassName}>
        {group.cycle?.status ? (
          <EvaluationCycleStatusBadge status={group.cycle.status} />
        ) : (
          "—"
        )}
      </td>
      <td className={dataTableBodyCellClassName}>
        {toFarsiNumber(String(group.totalCount))}
      </td>
      <td className={`${dataTableBodyCellClassName} text-xs text-text-secondary`}>
        {participationCycleGroupRolesSummary(group)}
      </td>
      <td className={dataTableBodyCellClassName}>
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-semibold text-white hover:bg-primary/90"
        >
          {actionLabel}
        </button>
      </td>
    </tr>
  );
}

function ParticipationCycleGroupMobileCard({
  group,
  onOpen,
}: {
  group: EvaluationParticipationCycleGroup;
  onOpen: () => void;
}) {
  const unknown = isUnknownParticipationCycleGroup(group.cycleId);
  const title = participationCycleGroupTitle(group);
  const actionLabel = unknown ? "ورود به تخصیص" : "جزئیات دوره";

  return (
    <article className="rounded-xl border border-border bg-background/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-text-primary">{title}</h3>
          {!unknown && group.cycle?.cycleNumber != null ? (
            <p className="mt-0.5 text-xs text-text-secondary">
              دوره {toFarsiNumber(String(group.cycle.cycleNumber))}
            </p>
          ) : null}
        </div>
        {group.cycle?.status ? (
          <EvaluationCycleStatusBadge status={group.cycle.status} />
        ) : null}
      </div>
      <dl className="mt-3 grid gap-2 text-xs text-text-secondary">
        <div className="flex justify-between gap-2">
          <dt>تخصیص‌ها</dt>
          <dd className="font-semibold text-text-primary">
            {toFarsiNumber(String(group.totalCount))}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>نقش‌ها</dt>
          <dd className="text-end text-text-primary">
            {participationCycleGroupRolesSummary(group)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>بازه</dt>
          <dd className="text-end text-text-primary">
            {formatPersianDate(group.cycle?.startDate)} —{" "}
            {formatPersianDate(group.cycle?.endDate)}
          </dd>
        </div>
      </dl>
      <button
        type="button"
        onClick={onOpen}
        className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary/90"
      >
        {actionLabel}
      </button>
    </article>
  );
}
