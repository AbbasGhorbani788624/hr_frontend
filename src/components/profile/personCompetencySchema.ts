import * as yup from "yup";

export type PersonCompetencyLevel = {
  id: string;
  level: number;
  title: string;
  description: string | null;
  behavioralIndicators: unknown;
};

export type AvailablePersonCompetency = {
  competencyId: string;
  name: string;
  description: string | null;
  competencyType: string | null;
  expectedLevelId: string | null;
  expectedLevel: number | null;
  expectedLevelTitle: string | null;
  levels: PersonCompetencyLevel[];
};

export type PersonCompetencyEntry = {
  id: string;
  competencyId: string;
  competencyName: string;
  competencyDescription: string | null;
  competencyType: string | null;
  selfLevelId: string;
  selfLevel: number;
  selfLevelTitle: string;
  selfLevelDescription: string | null;
  evidence: string | null;
  source: string;
};

export type PersonCompetencyProfile = {
  competencyDescription: string | null;
  competencies: PersonCompetencyEntry[];
  availableCompetencies: AvailablePersonCompetency[];
};

export type PersonCompetencyDraft = {
  rowId: string;
  competencyId: string;
  selfLevelId: string;
  evidence: string;
  selectedCompetency: AvailablePersonCompetency | null;
  competencyName: string;
  fallbackLevel: {
    id: string;
    level: number;
    title: string;
    description: string | null;
  } | null;
};

export type PersonCompetencyPayload = {
  competencyId: string;
  selfLevelId: string;
  evidence: string | null;
};

export const personCompetencySchema = yup.object({
  competencyId: yup.string().required("یک شایستگی انتخاب کنید."),
  selfLevelId: yup.string().required("سطح خودارزیابی را انتخاب کنید."),
  evidence: yup.string().max(10000, "شواهد حداکثر ۱۰۰۰۰ نویسه باشد."),
});
