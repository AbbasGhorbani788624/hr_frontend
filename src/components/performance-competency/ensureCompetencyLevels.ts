import { api } from "../../lib/api";

export const DEFAULT_LEVEL_TITLES = [
  "مقدماتی",
  "پایه",
  "متوسط",
  "پیشرفته",
  "خبره",
] as const;

export type CompetencyLevelRef = { id: string; level: number; title: string };

/** If competency has no levels, create 1–5 default titles (backend scale). */
export async function ensureDefaultCompetencyLevels(
  competencyId: string,
): Promise<CompetencyLevelRef[]> {
  const list = (
    await api.get<{ success: true; data: CompetencyLevelRef[] }>(
      `/company/competencies/${encodeURIComponent(competencyId)}/levels`,
    )
  ).data.data;

  if (list.length > 0) {
    return list;
  }

  const created: CompetencyLevelRef[] = [];
  for (let i = 0; i < DEFAULT_LEVEL_TITLES.length; i += 1) {
    const res = await api.post<{ success: true; data: CompetencyLevelRef }>(
      `/company/competencies/${encodeURIComponent(competencyId)}/levels`,
      { level: i + 1, title: DEFAULT_LEVEL_TITLES[i], description: null },
    );
    created.push(res.data.data);
  }
  return created;
}