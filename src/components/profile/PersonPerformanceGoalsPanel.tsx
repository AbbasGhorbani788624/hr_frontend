import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { getApiErrorMessage } from "../../lib/api";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { personPerformanceQueryKey, personPerformanceQueryOptions } from "./personProfileQuery";

const EVALUATION_MARKER = "hr:evaluation-goal:";

function isEvaluationSyncedEntry(description: string | null | undefined) {
  return Boolean(description?.includes(EVALUATION_MARKER));
}

export function PersonPerformanceGoalsPanel() {
  const query = useQuery(personPerformanceQueryOptions());

  if (query.isLoading) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-text-secondary">
        <LoaderCircle className="mx-auto mb-2 size-5 animate-spin" />
        در حال بارگذاری اهداف عملکردی…
      </section>
    );
  }

  if (query.isError) {
    return (
      <p
        className="rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger"
        role="alert"
      >
        {getApiErrorMessage(query.error, "بارگذاری اهداف عملکردی انجام نشد.")}
      </p>
    );
  }

  const data = query.data?.data;
  const entries =
    data?.performances.filter((item) => isEvaluationSyncedEntry(item.description)) ??
    [];

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <header>
        <h3 className="font-bold text-text-primary">اهداف عملکردی توافق‌شده</h3>
        <p className="mt-1 text-xs leading-5 text-text-secondary">
          پس از تأیید اهداف توسط ارزیاب و ارزیابی‌شونده، اهداف قفل‌شدهٔ هر دوره
          ارزیابی ۳۶۰ اینجا نمایش داده می‌شوند.
        </p>
        {data?.description ? (
          <p className="mt-2 text-xs font-medium text-primary">{data.description}</p>
        ) : null}
      </header>

      {entries.length === 0 ? (
        <p className="text-sm text-text-secondary">
          هنوز هدف عملکردی توافق‌شده‌ای از ارزیابی در پروفایل شما ثبت نشده است.
        </p>
      ) : (
        <ul className="space-y-3">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="rounded-xl border border-border bg-background p-4"
            >
              <h4 className="text-sm font-semibold text-text-primary">
                {entry.title}
              </h4>
              {entry.expectedResult ? (
                <p className="mt-2 text-sm leading-6 text-text-secondary">
                  <span className="font-semibold text-text-primary">
                    معیار موفقیت:{" "}
                  </span>
                  {entry.expectedResult}
                </p>
              ) : null}
              {entry.description ? (
                <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-surface p-3 text-xs leading-6 text-text-secondary">
                  {entry.description.replace(
                    /\n*\[hr:evaluation-goal:[^\]]+\]\s*$/u,
                    "",
                  )}
                </pre>
              ) : null}
              {entry.periodStart || entry.periodEnd ? (
                <p className="mt-2 text-[11px] text-text-secondary">
                  بازهٔ دوره:{" "}
                  {entry.periodStart
                    ? toFarsiNumber(entry.periodStart.slice(0, 10))
                    : "—"}{" "}
                  تا{" "}
                  {entry.periodEnd
                    ? toFarsiNumber(entry.periodEnd.slice(0, 10))
                    : "—"}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export { personPerformanceQueryKey };