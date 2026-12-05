import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LoaderCircle } from "lucide-react";
import { api } from "../../lib/api";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import {
  dataTableBodyCellClassName,
  dataTableClassName,
  dataTableHeadCellClassName,
} from "../ui/tableStyles";
import {
  competencyMergeRuleLabel,
  competencyRelationshipTypeLabel,
  importanceLabel,
  scopeLabel,
} from "../performance-competency/labels";

type Contribution = {
  scope: string;
  sourceEntity?: string;
  sourceEntityId?: string;
  levelId?: string | null;
  levelRank?: number;
  importance?: string | null;
  weight?: string | null;
  relationshipType?: string;
};

type EffectiveRow = {
  kind: string;
  data: {
    competencyId: string;
    competencyName: string | null;
    levelId: string;
    importance?: string | null;
    weight?: string | null;
    status?: string;
  };
  scope: string;
  relationshipType: string;
  provenance?: {
    mergeRule: string;
    finalLevelId?: string;
    finalLevelRank?: number;
    contributions: Contribution[];
  };
};

function formatLevelRank(rank: number | undefined | null): string {
  if (rank == null || rank === 0) return "—";
  return toFarsiNumber(String(rank));
}

export function EmployeeExpectedCompetenciesPanel({
  companyId,
  employeeId,
}: {
  companyId: string;
  employeeId: string;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["company", companyId, "employee-effective-competencies", employeeId],
    enabled: Boolean(companyId) && Boolean(employeeId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: { competencies: EffectiveRow[] };
        }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/effective-competencies`,
        )
      ).data.data,
  });

  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 py-4 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" />
        در حال محاسبه شایستگی‌های مورد انتظار…
      </div>
    );
  }

  if (query.isError) {
    return (
      <p className="text-sm text-danger">
        بارگذاری انتظارات کارمند ناموفق بود.
      </p>
    );
  }

  const rows = query.data?.competencies ?? [];

  if (rows.length === 0) {
    return (
      <p className="text-sm text-text-secondary">
        هنوز انتظار شایستگی فعالی برای این کارمند محاسبه نشده است.
      </p>
    );
  }

  return (
    <div className="space-y-3">
    
      <div className="overflow-hidden rounded-lg border border-border">
        <table className={dataTableClassName}>
          <thead>
            <tr className="border-b border-border text-text-secondary">
              <th className={dataTableHeadCellClassName} />
              <th className={dataTableHeadCellClassName}>نام شایستگی</th>
              <th className={dataTableHeadCellClassName}>سطح نهایی</th>
              <th className={dataTableHeadCellClassName}>اهمیت (نهایی)</th>
              <th className={dataTableHeadCellClassName}>منابع</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const contributions = row.provenance?.contributions ?? [];
              const sourceScopes = [
                ...new Set(
                  contributions.map(
                    (c) => scopeLabel[c.scope as keyof typeof scopeLabel] ?? c.scope,
                  ),
                ),
              ];
              const finalRank =
                row.provenance?.finalLevelRank ??
                contributions.find((c) => c.levelRank)?.levelRank;
              const open = expandedId === row.data.competencyId;

              return (
                <tr
                  key={row.data.competencyId}
                  className="border-b border-border/50 align-top"
                >
                  <td className={`${dataTableBodyCellClassName} w-8`}>
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-label="جزئیات منابع"
                      onClick={() =>
                        setExpandedId(open ? null : row.data.competencyId)
                      }
                      className="rounded p-1 hover:bg-background"
                    >
                      <ChevronDown
                        className={`size-4 transition-transform ${open ? "rotate-180" : ""}`}
                      />
                    </button>
                  </td>
                  <td className={`${dataTableBodyCellClassName} text-right`}>
                    <div className="font-medium text-text-primary">
                      {row.data.competencyName ?? "—"}
                    </div>
                    {open ? (
                      <div className="mt-3 space-y-2 border-t border-border pt-2 text-xs">
                        <p className="text-text-secondary">
                          قانون ادغام:{" "}
                          {competencyMergeRuleLabel[row.provenance?.mergeRule ?? ""] ??
                            row.provenance?.mergeRule ??
                            "—"}
                        </p>
                        <table className="w-full text-[11px]">
                          <thead>
                            <tr className="text-text-secondary">
                              <th className="py-1 text-right font-normal">منبع</th>
                              <th className="py-1 text-right font-normal">نوع ارتباط</th>
                              <th className="py-1 text-right font-normal">رتبه سطح</th>
                              <th className="py-1 text-right font-normal">اهمیت</th>
                              <th className="py-1 text-right font-normal">وزن</th>
                            </tr>
                          </thead>
                          <tbody>
                            {contributions.map((c, i) => (
                              <tr key={`${c.scope}-${c.sourceEntityId ?? i}`}>
                                <td className="py-1">
                                  {scopeLabel[c.scope as keyof typeof scopeLabel] ??
                                    c.scope}
                                </td>
                                <td className="py-1 text-text-secondary">
                                  {c.relationshipType
                                    ? competencyRelationshipTypeLabel[
                                        c.relationshipType
                                      ] ?? c.relationshipType
                                    : "—"}
                                </td>
                                <td className="py-1">
                                  {formatLevelRank(c.levelRank)}
                                </td>
                                <td className="py-1">
                                  {c.importance
                                    ? importanceLabel[c.importance] ?? c.importance
                                    : "—"}
                                </td>
                                <td className="py-1">
                                  {c.weight != null
                                    ? toFarsiNumber(String(c.weight))
                                    : "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : null}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {formatLevelRank(finalRank)}
                  </td>
                  <td className={dataTableBodyCellClassName}>
                    {row.data.importance
                      ? importanceLabel[row.data.importance] ?? row.data.importance
                      : "—"}
                  </td>
                  <td className={`${dataTableBodyCellClassName} text-xs`}>
                    {sourceScopes.join("، ") || "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}