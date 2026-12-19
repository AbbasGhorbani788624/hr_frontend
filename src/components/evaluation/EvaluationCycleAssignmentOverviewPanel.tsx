import { AlertTriangle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getEvaluationCycleAssignmentOverview } from "../../evaluation/api";
import {
  evaluationPhaseLabel,
  formatPersianDateTime,
} from "../../evaluation/evaluationParticipationDisplay";
import { getEvaluationErrorMessage } from "../../evaluation/evaluationErrorCopy";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

export function EvaluationCycleAssignmentOverviewPanel({
  companyId,
  cycleId,
  enabled,
}: {
  companyId: string;
  cycleId: string;
  enabled: boolean;
}) {
  const overviewQuery = useQuery({
    queryKey: ["evaluation", companyId, "cycles", cycleId, "assignment-overview"],
    enabled: enabled && Boolean(companyId && cycleId),
    queryFn: () => getEvaluationCycleAssignmentOverview(companyId, cycleId),
  });

  if (overviewQuery.isLoading) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        در حال بارگذاری وضعیت تخصیص‌ها...
      </p>
    );
  }

  if (overviewQuery.error) {
    return (
      <p className="text-sm text-danger" role="alert">
        {getEvaluationErrorMessage(
          overviewQuery.error,
          "دریافت خلاصهٔ تخصیص‌ها انجام نشد.",
        )}
      </p>
    );
  }

  const data = overviewQuery.data;
  if (!data) {
    return null;
  }

  return (
    <section
      className="rounded-2xl border border-border bg-surface p-5"
      aria-labelledby="cycle-assignment-overview-title"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="size-5 text-warning" aria-hidden="true" />
        <h3
          id="cycle-assignment-overview-title"
          className="font-bold text-text-primary"
        >
          وضعیت تخصیص‌های دوره
        </h3>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
        <Stat label="فعال" value={data.totals.active} />
        <Stat label="پایان دوره" value={data.totals.completed} />
        <Stat label="بسته‌شده" value={data.totals.closed} />
        <Stat label="ناقص" value={data.totals.incomplete} />
        <Stat label="کل" value={data.totals.assignmentCount} />
      </div>
      {data.topStoppedPhase ? (
        <p className="mt-3 text-xs text-text-secondary">
          بیشترین توقف در مرحله:{" "}
          <span className="font-semibold text-text-primary">
            {evaluationPhaseLabel(data.topStoppedPhase)}
          </span>
        </p>
      ) : null}
      {data.closedAssignments.length ? (
        <p className="mt-2 text-xs text-text-secondary">
          تخصیص‌های بسته‌شده (نمایش ۵ مورد آخر در جدول — هر ردیف مستقل است):
        </p>
      ) : null}
      {data.closedAssignments.length ? (
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-right text-xs">
            <thead>
              <tr className="border-b border-border text-text-secondary">
                <th className="px-2 py-2 font-semibold">ارزیابی‌شونده</th>
                <th className="px-2 py-2 font-semibold">مرحله</th>
                <th className="px-2 py-2 font-semibold">علت</th>
                <th className="px-2 py-2 font-semibold">بسته‌شدن</th>
              </tr>
            </thead>
            <tbody>
              {data.closedAssignments.slice(0, 8).map((row) => (
                <tr key={row.assignmentId} className="border-b border-border/60">
                  <td className="px-2 py-2 text-text-primary">
                    {row.evaluateeName ?? "—"}
                  </td>
                  <td className="px-2 py-2">
                    {row.failedPhase
                      ? evaluationPhaseLabel(row.failedPhase)
                      : "—"}
                  </td>
                  <td className="max-w-xs px-2 py-2 text-text-secondary">
                    {row.closeReasonDetail ?? row.closeReason ?? "—"}
                  </td>
                  <td className="px-2 py-2 text-text-secondary">
                    {formatPersianDateTime(row.closedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-background/50 p-3 text-center">
      <p className="text-lg font-bold text-text-primary">
        {toFarsiNumber(String(value))}
      </p>
      <p className="text-xs text-text-secondary">{label}</p>
    </div>
  );
}