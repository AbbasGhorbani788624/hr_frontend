import { Check, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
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
import { formatCycleEnabledRelationships } from "../../../evaluation/evaluationCycleDisplay";
import {
  filterParticipationCycleGroups,
  formatPersianDate,
  getParticipationCyclesPageSize,
  paginateParticipationCycleGroups,
  type ParticipationCycleStatusFilter,
} from "../../../evaluation/evaluationParticipationDisplay";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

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

  useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="relative min-w-[12rem] flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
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
              onClick={() => setStatusFilter(id)}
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

      <p className="text-xs text-text-secondary">
        {toFarsiNumber(String(total))} دوره
        {filtered.length !== groups.length
          ? ` (از ${toFarsiNumber(String(groups.length))} دورهٔ مشارکت شما)`
          : null}
      </p>

      {pageItems.length > 0 ? (
        <div className="overflow-x-auto">
          <table className={dataTableClassName}>
            <thead>
              <tr>
                <th className={dataTableHeadCellClassName}>نام دوره مدیریت عملکرد</th>
                <th className={dataTableHeadCellClassName}>هدف</th>
                <th className={dataTableHeadCellClassName}>تاریخ شروع</th>
                <th className={dataTableHeadCellClassName}>تاریخ پایان</th>
                <th className={dataTableHeadCellClassName}>روش‌های ارزیابی</th>
                <th className={dataTableHeadCellClassName}>وضعیت</th>
                <th className={dataTableHeadCellClassName}>ارزیابی‌شونده</th>
                <th className={dataTableHeadCellClassName}>ارزیاب</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((group) => (
                <tr
                  key={group.cycleId}
                  className="cursor-pointer border-t border-border/60 transition hover:bg-primary/5"
                  onClick={() =>
                    navigate(
                      `/evaluation/participation/cycles/${encodeURIComponent(group.cycleId)}`,
                    )
                  }
                >
                  <td className={`${dataTableBodyCellClassName} text-start font-medium`}>
                    {group.cycle?.name ?? "—"}
                    {group.cycle?.cycleNumber != null ? (
                      <span className="mt-0.5 block text-xs font-normal text-text-secondary">
                        دوره {toFarsiNumber(String(group.cycle.cycleNumber))}
                      </span>
                    ) : null}
                  </td>
                  <td className={`${dataTableBodyCellClassName} max-w-[14rem] text-start`}>
                    {group.cycle ? (
                      <EvaluationCyclePurposeLine cycle={group.cycle} />
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {formatPersianDate(group.cycle?.startDate)}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {formatPersianDate(group.cycle?.endDate)}
                  </td>
                  <td className={`${dataTableBodyCellClassName} max-w-[12rem] text-start text-xs`}>
                    {formatCycleEnabledRelationships(group.cycle?.enabledRelationships)}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {group.cycle?.status ? (
                      <EvaluationCycleStatusBadge status={group.cycle.status} />
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    <RoleCell participated={group.evaluateeCount > 0} />
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    <RoleCell participated={group.evaluatorCount > 0} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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

function RoleCell({ participated }: { participated: boolean }) {
  return participated ? (
    <Check className="mx-auto size-5 text-success" aria-label="داشته‌ام" />
  ) : (
    <X className="mx-auto size-5 text-danger" aria-label="نداشته‌ام" />
  );
}