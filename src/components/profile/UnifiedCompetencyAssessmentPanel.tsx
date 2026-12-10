import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { getApiErrorMessage } from "../../lib/api";
import { formatImportanceLabel } from "../performance-competency/labels";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  employeeUnifiedCompetencyQueryOptions,
  selfUnifiedCompetencyQueryOptions,
} from "./profileInsightsQuery";
import type { UnifiedCompetencyRow } from "./unifiedCompetencyTypes";
import { formatGap, formatLevelCell } from "./unifiedCompetencyUtils";

export function UnifiedCompetencyAssessmentPanel({
  mode = { type: "self" },
}: {
  mode?:
    | { type: "self" }
    | { type: "employee"; companyId: string; employeeId: string };
}) {
  const selfQuery = useQuery({
    ...selfUnifiedCompetencyQueryOptions(),
    enabled: mode.type === "self",
  });
  const employeeQuery = useQuery({
    ...employeeUnifiedCompetencyQueryOptions(
      mode.type === "employee" ? mode.companyId : "",
      mode.type === "employee" ? mode.employeeId : "",
    ),
    enabled: mode.type === "employee",
  });

  const query = mode.type === "self" ? selfQuery : employeeQuery;

  if (query.isLoading) {
    return (
      <section className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-text-secondary">
        <LoaderCircle className="mx-auto mb-2 size-5 animate-spin" />
        در حال بارگذاری نمای یکپارچه شایستگی…
      </section>
    );
  }

  if (query.isError) {
    return (
      <section className="rounded-2xl border border-danger/30 bg-surface p-5">
        <p className="text-sm text-danger" role="alert">
          {getApiErrorMessage(query.error, "بارگذاری شایستگی‌ها انجام نشد.")}
        </p>
      </section>
    );
  }

  const rows = query.data?.rows ?? [];

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
      <header>
        <h2 className="text-lg font-bold text-text-primary">
          مقایسه انتظار، خودارزیابی و ارزیابی مدیر
        </h2>
        <p className="mt-1 text-sm leading-6 text-text-secondary">
          سطح مورد انتظار فقط خواندنی است. خودارزیابی را در بخش زیر ویرایش
          کنید. ارزیابی مدیر فقط پس از تأیید رسمی (EmployeeCompetency) نمایش
          داده می‌شود.
        </p>
      </header>

      {rows.length === 0 ? (
        <p className="text-sm text-text-secondary">
          هنوز شایستگی در برآیند سازمان یا پروفایل شما ثبت نشده است.
        </p>
      ) : (
        <div className="data-table-viewport">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-right text-xs text-text-secondary">
                <th className="px-3 py-2 font-semibold">شایستگی</th>
                <th className="px-3 py-2 font-semibold">انتظار سازمان</th>
                <th className="px-3 py-2 font-semibold">خودارزیابی</th>
                <th className="px-3 py-2 font-semibold">ارزیابی مدیر</th>
                <th className="px-3 py-2 font-semibold">اختلاف</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <UnifiedRow key={row.competencyId} row={row} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function UnifiedRow({ row }: { row: UnifiedCompetencyRow }) {
  const selfGap = formatGap(row.gaps.selfMinusExpected, "خود");
  const managerGap = formatGap(row.gaps.managerMinusExpected, "مدیر");

  return (
    <tr className="border-b border-border/80 align-top">
      <td className="px-3 py-3">
        <RowMeta row={row} />
      </td>
      <td className="px-3 py-3 text-text-primary">
        {row.expected
          ? formatLevelCell({
              levelId: "",
              rank: row.expected.rank,
              title: row.expected.title,
            })
          : "ثبت نشده"}
      </td>
      <td className="px-3 py-3 text-text-primary">
        {formatLevelCell(row.self)}
      </td>
      <td className="px-3 py-3 text-text-primary">
        <span>{formatLevelCell(row.manager)}</span>
        {row.managerAssessorName ? (
          <span className="mt-1 block text-xs text-text-secondary">
            ارزیاب: {row.managerAssessorName}
          </span>
        ) : null}
        {row.managerAssessmentDate ? (
          <span className="block text-xs text-text-secondary">
            تاریخ: {toFarsiNumber(row.managerAssessmentDate)}
          </span>
        ) : null}
      </td>
      <td className="px-3 py-3 text-xs text-text-secondary">
        <GapLines selfGap={selfGap} managerGap={managerGap} />
      </td>
    </tr>
  );
}

function RowMeta({ row }: { row: UnifiedCompetencyRow }) {
  return (
    <>
      <p className="font-semibold text-text-primary">
        {row.competencyName ?? "—"}
      </p>
      {row.categoryName ? (
        <p className="mt-0.5 text-xs text-text-secondary">
          دسته: {row.categoryName}
        </p>
      ) : null}
      {row.importance ? (
        <p className="mt-0.5 text-xs text-text-secondary">
          اهمیت: {formatImportanceLabel(row.importance)}
        </p>
      ) : null}
      {row.expected?.sources?.length ? (
        <details className="mt-1 text-xs">
          <summary className="cursor-pointer text-primary">منابع انتظار</summary>
          <ul className="mt-1 list-inside list-disc text-text-secondary">
            {row.expected.sources.map((source, index) => (
              <li key={index}>
                {source.scopeLabel}
                {source.levelRank != null
                  ? ` — ${toFarsiNumber(String(source.levelRank))}`
                  : ""}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
      {row.selfEvidence ? (
        <p className="mt-2 text-xs text-text-secondary">
          شواهد خود: {row.selfEvidence}
        </p>
      ) : null}
    </>
  );
}

function GapLines({
  selfGap,
  managerGap,
}: {
  selfGap: string | null;
  managerGap: string | null;
}) {
  const lines: ReactNode[] = [];
  if (selfGap) {
    lines.push(<p key="self">{selfGap}</p>);
  }
  if (managerGap) {
    lines.push(
      <p key="manager" className={selfGap ? "mt-1" : undefined}>
        {managerGap}
      </p>,
    );
  }
  if (lines.length === 0) {
    return <span>—</span>;
  }
  return <>{lines}</>;
}