import { AlertCircle, Search } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "../../ui/Modal";
import { getParticipationAdminGoalApprovalHistory } from "../../../evaluation/api";
import { formatPersianDateTime } from "../../../evaluation/evaluationParticipationDisplay";
import { getApiErrorMessage } from "../../../lib/api";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";
import type { AdminGoalApprovalHistoryItem } from "../../../evaluation/api";

export function ParticipationAdminGoalApprovalHistoryPanel({
  companyId,
}: {
  companyId: string;
}) {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [selected, setSelected] =
    useState<AdminGoalApprovalHistoryItem | null>(null);

  const historyQuery = useQuery({
    queryKey: [
      "evaluation",
      companyId,
      "participation-admin-goal-approval-history",
      deferredSearch,
      page,
      pageSize,
    ],
    queryFn: () =>
      getParticipationAdminGoalApprovalHistory(companyId, {
        search: deferredSearch || undefined,
        page,
        pageSize,
      }),
    enabled: Boolean(companyId),
  });

  if (historyQuery.isLoading) {
    return (
      <p className="text-sm text-text-secondary" role="status">
        در حال بارگذاری تاریخچه تأییدها…
      </p>
    );
  }

  if (historyQuery.error) {
    return (
      <p
        className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger"
        role="alert"
      >
        <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
        {getApiErrorMessage(historyQuery.error, "دریافت تاریخچه انجام نشد.")}
      </p>
    );
  }

  const payload = historyQuery.data;
  const items = payload?.items ?? [];
  const totalPages = payload?.totalPages ?? 1;

  return (
    <div className="space-y-4">
      <label className="relative block max-w-md">
        <span className="sr-only">جستجو در تاریخچه</span>
        <Search
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
          aria-hidden
        />
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.currentTarget.value);
            setPage(1);
          }}
          placeholder="جستجو: نام ارزیابی‌شونده یا دوره…"
          className="h-10 w-full rounded-xl border border-border bg-background py-2 pe-3 ps-10 text-sm"
        />
      </label>

      {items.length === 0 ? (
        <p className="text-sm text-text-secondary" role="status">
          مورد تأییدشده‌ای در تاریخچه یافت نشد.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="min-w-full text-start text-sm">
            <thead className="border-b border-border bg-background/80 text-xs font-semibold text-text-secondary">
              <tr>
                <th className="px-3 py-2.5">ارزیابی‌شونده</th>
                <th className="px-3 py-2.5">دوره مدیریت عملکرد</th>
                <th className="px-3 py-2.5">تعداد اهداف</th>
                <th className="px-3 py-2.5">زمان تأیید شما</th>
                <th className="px-3 py-2.5">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {items.map((item) => (
                <tr key={item.assignmentId} className="bg-surface/60">
                  <td className="px-3 py-3 font-semibold text-text-primary">
                    {item.evaluateeName}
                  </td>
                  <td className="px-3 py-3 text-text-secondary">
                    {item.cycleName}
                  </td>
                  <td className="px-3 py-3 text-text-secondary">
                    {toFarsiNumber(String(item.goalCount))}
                  </td>
                  <td className="px-3 py-3 text-text-secondary">
                    {formatPersianDateTime(item.approvedAt)}
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => setSelected(item)}
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      مشاهده اهداف
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {payload && payload.total > 0 ? (
        <HistoryPagination
          page={page}
          totalPages={totalPages}
          total={payload.total}
          onPageChange={setPage}
        />
      ) : null}

      <Modal
        isOpen={Boolean(selected)}
        title="اهداف عملکردی تأییدشده"
        description={
          selected
            ? `${selected.evaluateeName} · ${selected.cycleName} · ${formatPersianDateTime(selected.approvedAt)}`
            : undefined
        }
        onClose={() => setSelected(null)}
        size="lg"
      >
        {selected ? (
          <ol className="max-h-[60vh] space-y-3 overflow-y-auto pe-1">
            {selected.goals.map((goal, index) => (
              <li
                key={goal.id}
                className="rounded-xl border border-border/80 bg-background/50 px-3 py-2.5"
              >
                <p className="text-xs font-semibold text-text-secondary">
                  هدف {toFarsiNumber(String(index + 1))}
                </p>
                <p className="mt-1 text-sm font-bold text-text-primary">
                  {goal.title}
                </p>
                {goal.successCriteria ? (
                  <p className="mt-2 text-xs leading-6 text-text-secondary">
                    {goal.successCriteria}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        ) : null}
      </Modal>
    </div>
  );
}

function HistoryPagination({
  page,
  totalPages,
  total,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary"
      aria-label="صفحه‌بندی تاریخچه"
    >
      <span>
        {toFarsiNumber(String(total))} مورد · صفحه{" "}
        {toFarsiNumber(String(page))} از {toFarsiNumber(String(totalPages))}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="rounded-lg border border-border px-3 py-1.5 font-semibold disabled:opacity-40"
        >
          قبلی
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="rounded-lg border border-border px-3 py-1.5 font-semibold disabled:opacity-40"
        >
          بعدی
        </button>
      </div>
    </nav>
  );
}