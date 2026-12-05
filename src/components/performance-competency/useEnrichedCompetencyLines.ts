import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { competencyTypeLabel } from "./labels";
import { levelFieldForScope } from "./entityProfileApi";
import type { JunctionCompetencyLine, OrgScope } from "./types";
import { toFarsiNumber } from "../../utils/TofarsiNumber";

type CompetencyMeta = {
  id: string;
  name: string;
  code: string | null;
  competencyType: string | null;
};

type LevelMeta = { id: string; level: number; title: string };

export type EnrichedCompetencyLine = {
  line: JunctionCompetencyLine;
  competencyName: string;
  competencyTypeLabel: string;
  levelLabel: string;
};

export function useEnrichedCompetencyLines(
  companyId: string,
  scope: OrgScope,
  rawLines: JunctionCompetencyLine[] | undefined,
) {
  const competencyIds = useMemo(
    () => [...new Set((rawLines ?? []).map((l) => l.competencyId))],
    [rawLines],
  );

  const catalogQuery = useQuery({
    queryKey: ["company", companyId, "competencies", "catalog"],
    enabled: Boolean(companyId),
    queryFn: async () =>
      (
        await api.get<{ success: true; data: CompetencyMeta[] }>(
          `/companies/${encodeURIComponent(companyId)}/competencies`,
          { params: { page: 1, limit: 100 } },
        )
      ).data.data,
    staleTime: 120_000,
  });

  const levelsQuery = useQuery({
    queryKey: ["company", companyId, "competency-levels-batch", competencyIds],
    enabled: competencyIds.length > 0,
    queryFn: async () => {
      const map: Record<string, Record<string, LevelMeta>> = {};
      await Promise.all(
        competencyIds.map(async (cid) => {
          const res = await api.get<{ success: true; data: LevelMeta[] }>(
            `/company/competencies/${encodeURIComponent(cid)}/levels`,
          );
          map[cid] = Object.fromEntries(res.data.data.map((l) => [l.id, l]));
        }),
      );
      return map;
    },
  });

  const enriched = useMemo((): EnrichedCompetencyLine[] => {
    const byId = new Map((catalogQuery.data ?? []).map((c) => [c.id, c]));
    const levelField = levelFieldForScope(scope);
    return (rawLines ?? []).map((line) => {
      const meta = byId.get(line.competencyId);
      const levelId =
        line[levelField] ?? line.requiredLevelId ?? line.expectedLevelId ?? "";
      const level = levelsQuery.data?.[line.competencyId]?.[levelId];
      const levelLabel = level
        ? level.title
          ? `${toFarsiNumber(String(level.level))} — ${level.title}`
          : toFarsiNumber(String(level.level))
        : "—";
      return {
        line,
        competencyName: meta?.name ?? line.competencyId.slice(0, 8),
        competencyTypeLabel: meta?.competencyType
          ? competencyTypeLabel[meta.competencyType] ?? meta.competencyType
          : "—",
        levelLabel,
      };
    });
  }, [rawLines, catalogQuery.data, levelsQuery.data, scope]);

  return {
    enriched,
    loading: catalogQuery.isLoading || levelsQuery.isLoading,
  };
}