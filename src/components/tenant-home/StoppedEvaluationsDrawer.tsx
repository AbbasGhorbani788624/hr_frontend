import { AlertCircle, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { getStoppedEvaluationAssignments } from "../../tenant-home/api";
import type { TenantHomeStoppedEvaluationsSummary } from "../../tenant-home/types";
import {
  evaluationPhaseLabel,
  formatPersianDateTime,
  formatStoppedAssignmentCloseReason,
} from "../../evaluation/evaluationParticipationDisplay";
import { getApiErrorMessage } from "../../lib/api";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Modal } from "../ui/Modal";
import { PaginationControls } from "../ui/PaginationControls";
import { Button } from "../ui/Button";

type StoppedEvaluationsDrawerProps = {
  companyId: string;
  isOpen: boolean;
  onClose: () => void;
  summary: TenantHomeStoppedEvaluationsSummary;
};

export function StoppedEvaluationsDrawer({
  companyId,
  isOpen,
  onClose,
  summary,
}: StoppedEvaluationsDrawerProps) {
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const listQuery = useQuery({
    queryKey: [
      "tenant-home",
      companyId,
      "stopped-evaluations",
      summary.cycleId,
      page,
      pageSize,
    ],
    queryFn: () =>
      getStoppedEvaluationAssignments(companyId, {
        cycleId: summary.cycleId ?? undefined,
        page,
        pageSize,
      }),
    enabled: isOpen && Boolean(companyId),
  });

  const cycleLabel =
    summary.cycleName && summary.cycleNumber != null
      ? `دوره ${toFarsiNumber(String(summary.cycleNumber))} — ${summary.cycleName}`
      : "بدون دوره فعال";

  const body = (() => {
    if (!summary.cycleId) {
      return (
        <p className="text-sm text-text-secondary" role="status">
          دوره ارزیابی فعالی برای نمایش ارزیابی‌های متوقف‌شده وجود ندارد.
        </p>
      );
    }

    if (listQuery.isLoading) {
      return (
        <p className="flex items-center gap-2 text-sm text-text-secondary" role="status">
          <LoaderCircle className="size-4 animate-spin text-primary" aria-hidden />
          در حال بارگذاری فهرست…
        </p>
      );
    }

    if (listQuery.isError) {
      return (
        <p
          className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
          role="alert"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {getApiErrorMessage(listQuery.error, "دریافت فهرست انجام نشد.")}
        </p>
      );
    }

    const payload = listQuery.data;
    const items = payload?.items ?? [];
    const totalPages = payload?.totalPages ?? 0;

    if (items.length === 0) {
      return (
        <p className="text-sm text-text-secondary" role="status">
          در دوره فعال ارزیابی متوقف‌شده‌ای ثبت نشده است.
        </p>
      );
    }

    return (
      <div className="space-y-3">
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="min-w-full text-start text-sm">
            <thead className="border-b border-border bg-table-header text-xs font-semibold text-text-secondary">
              <tr>
                <th className="px-3 py-2.5">دوره ارزیابی</th>
                <th className="px-3 py-2.5">ارزیابی‌شونده</th>
                <th className="px-3 py-2.5">ارزیاب</th>
                <th className="px-3 py-2.5">مرحله توقف</th>
                <th className="px-3 py-2.5">علت توقف</th>
                <th className="px-3 py-2.5">تاریخ توقف</th>
                <th className="px-3 py-2.5">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((row) => (
                <tr key={row.assignmentId} className="bg-surface">
                  <td className="px-3 py-2.5 text-text-primary">{row.cycleName}</td>
                  <td className="px-3 py-2.5">{row.evaluateeName}</td>
                  <td className="px-3 py-2.5">{row.evaluatorName}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {evaluationPhaseLabel(row.stoppedPhase)}
                  </td>
                  <td className="max-w-[14rem] px-3 py-2.5 text-xs leading-relaxed text-text-secondary">
                    {formatStoppedAssignmentCloseReason(
                      row.closeReason,
                      row.closeReasonDetail,
                    )}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap text-xs text-text-secondary">
                    {formatPersianDateTime(row.closedAt) || "—"}
                  </td>
                  <td className="px-3 py-2.5">
                    <Link
                      to={`/evaluation/assignments/${encodeURIComponent(row.assignmentId)}`}
                      className="text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      onClick={onClose}
                    >
                      مشاهده
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationControls
          page={page}
          totalPages={Math.max(1, totalPages)}
          onPageChange={setPage}
          disabled={listQuery.isFetching}
          summary={
            payload?.total != null ? (
              <span>
                {toFarsiNumber(String(payload.total))} مورد
              </span>
            ) : null
          }
        />
      </div>
    );
  })();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="ارزیابی‌های متوقف‌شده"
      description={cycleLabel}
      size="xl"
      footer={
        <Button type="button" variant="secondary" onClick={onClose}>
          بستن
        </Button>
      }
    >
      {body}
    </Modal>
  );
}