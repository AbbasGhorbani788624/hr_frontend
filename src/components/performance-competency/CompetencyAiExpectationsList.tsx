import { LoaderCircle } from "lucide-react";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../ui/tableStyles";
import { importanceLabel } from "./labels";
import type { EnrichedCompetencyLine } from "./useEnrichedCompetencyLines";

type Props = {
  loading: boolean;
  errorMessage?: string | null;
  lines: EnrichedCompetencyLine[];
};

export function CompetencyAiExpectationsList({
  loading,
  errorMessage,
  lines,
}: Props) {
  return (
    <section
      className="space-y-3"
      aria-labelledby="competency-ai-list-title"
    >
      <div>
        <h3
          id="competency-ai-list-title"
          className="text-sm font-bold text-text-primary"
        >
          شایستگی‌های پیشنهادی AI (فقط مشاهده)
        </h3>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          این فهرست از پروفایل جداگانهٔ AI خوانده می‌شود و در این صفحه قابل
          ویرایش یا حذف نیست.
        </p>
      </div>

      {errorMessage ? (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
          {errorMessage}
        </p>
      ) : null}

      {loading ? (
        <div className="flex justify-center py-8" role="status" aria-live="polite">
          <LoaderCircle className="size-5 animate-spin text-primary" />
          <span className="sr-only">در حال بارگذاری شایستگی‌های AI…</span>
        </div>
      ) : lines.length === 0 ? (
        <p
          className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-xs text-text-secondary"
          role="status"
        >
          هنوز شایستگی فعالی از AI برای این مالک ثبت نشده است.
        </p>
      ) : (
        <div className="data-table-viewport rounded-lg border border-border/80">
          <table className={dataTableClassName}>
            <thead>
              <tr className="border-b border-border bg-background/60 text-text-secondary">
                <th className={dataTableHeadCellClassName}>نام شایستگی</th>
                <th className={dataTableHeadCellClassName}>سطح</th>
                <th className={dataTableHeadCellClassName}>اهمیت</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((row) => (
                <tr
                  key={row.line.id}
                  className="border-b border-border/50 last:border-0"
                >
                  <td className={`${dataTableBodyCellClassName} text-right`}>
                    {row.competencyName}
                  </td>
                  <td className={dataTableBodyCellClassName}>{row.levelLabel}</td>
                  <td className={dataTableBodyCellClassName}>
                    {row.line.importance
                      ? importanceLabel[row.line.importance] ?? row.line.importance
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}