import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { api, getApiErrorMessage } from "../../lib/api";
import { PersianDatePicker } from "../ui/PersianDatePicker";
import { formatPersianDate } from "../profile/profileTableUtils";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../ui/tableStyles";

type LinkRow = {
  id: string;
  positionId: string;
  jobId: string;
  validFrom: string;
  validTo: string | null;
  employeeCount: number;
  timing: "CURRENT" | "HISTORICAL";
  position: { title: string | null };
  job: { title: string | null };
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function StructurePositionJobLinksSection({
  companyId,
}: {
  companyId: string;
}) {
  const [asOfDate, setAsOfDate] = useState(todayIso);
  const [showAllHistory, setShowAllHistory] = useState(false);

  const query = useQuery({
    queryKey: [
      "company",
      companyId,
      "position-job-links",
      asOfDate,
      showAllHistory,
    ],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: { asOfDate: string | null; links: LinkRow[] };
        }>(
          `/companies/${encodeURIComponent(companyId)}/org-structure/position-job-links`,
          {
            params: showAllHistory
              ? { includeAllHistory: true }
              : { asOfDate },
          },
        )
      ).data.data,
  });

  const rows = query.data?.links ?? [];

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5">
      <header>
        <h2 className="text-lg font-bold text-text-primary">
          ارتباط پست و شغل (استخراج‌شده)
        </h2>
        <p className="mt-1 text-sm leading-6 text-text-secondary">
          این جدول از انتساب هم‌زمان پست و شغل کارکنان ساخته می‌شود؛ ادمین
          ارتباط دستی تعریف نمی‌کند.
        </p>
      </header>

      <div className="flex flex-wrap items-end gap-4">
        {!showAllHistory ? (
          <label className="block text-sm font-medium text-text-primary">
            تاریخ مرجع
            <PersianDatePicker
              value={asOfDate}
              onChange={setAsOfDate}
              className="mt-2 h-10 w-44 rounded-xl border border-border bg-background px-3 text-sm"
            />
          </label>
        ) : null}
        <label className="flex items-center gap-2 text-sm text-text-secondary">
          <input
            type="checkbox"
            checked={showAllHistory}
            onChange={(e) => setShowAllHistory(e.currentTarget.checked)}
            className="size-4 accent-primary"
          />
          نمایش کل تاریخچه
        </label>
      </div>

      {query.isLoading ? (
        <p className="flex items-center gap-2 text-sm text-text-secondary">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          در حال بارگذاری…
        </p>
      ) : query.isError ? (
        <p className="text-sm text-danger" role="alert">
          {getApiErrorMessage(query.error, "دریافت ارتباط‌ها ناموفق بود.")}
        </p>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-text-secondary">
          در این بازه ارتباطی از انتساب کارکنان استخراج نشد.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className={dataTableClassName}>
            <thead>
              <tr>
                <th className={dataTableHeadCellClassName}>پست</th>
                <th className={dataTableHeadCellClassName}>شغل</th>
                <th className={dataTableHeadCellClassName}>کارکنان</th>
                <th className={dataTableHeadCellClassName}>از</th>
                <th className={dataTableHeadCellClassName}>تا</th>
                <th className={dataTableHeadCellClassName}>وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-border last:border-0">
                  <td className={dataTableBodyCellClassName}>
                    {row.position.title ?? "—"}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {row.job.title ?? "—"}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {toFarsiNumber(String(row.employeeCount))}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {formatPersianDate(row.validFrom)}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {row.validTo ? formatPersianDate(row.validTo) : "—"}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {row.timing === "CURRENT" ? "جاری" : "تاریخی"}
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