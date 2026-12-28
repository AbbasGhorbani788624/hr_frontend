import type { ParticipationPageTab } from "./participationViewPersistence";
import { toFarsiNumber } from "../../../utils/TofarsiNumber";

export function ParticipationPageTabNav({
  activeTab,
  onTabChange,
  workCount,
  archivesCount,
  cyclesCount,
  showEvaluateeAnalysisTabs = false,
  selfAssessmentCount = 0,
  finalAnalysisCount = 0,
  developmentPlanCount = 0,
  showDevelopmentPlansTab = false,
}: {
  activeTab: ParticipationPageTab;
  onTabChange: (tab: ParticipationPageTab) => void;
  workCount: number;
  archivesCount: number;
  cyclesCount: number;
  showEvaluateeAnalysisTabs?: boolean;
  selfAssessmentCount?: number;
  finalAnalysisCount?: number;
  developmentPlanCount?: number;
  showDevelopmentPlansTab?: boolean;
}) {
  const tabs: {
    id: ParticipationPageTab;
    label: string;
    count: number;
  }[] = [{ id: "work", label: "کارهای من", count: workCount }];

  if (showEvaluateeAnalysisTabs) {
    tabs.push(
      {
        id: "self-assessments",
        label: "خودارزیابی‌ها",
        count: selfAssessmentCount,
      },
      {
        id: "final-analysis",
        label: "تحلیل نهایی",
        count: finalAnalysisCount,
      },
    );
  }

  if (showDevelopmentPlansTab) {
    tabs.push({
      id: "development-plans",
      label: "برنامه توسعه",
      count: developmentPlanCount,
    });
  }

  tabs.push(
    { id: "archives", label: "سوابق", count: archivesCount },
    { id: "cycles", label: "دوره‌ها", count: cyclesCount },
  );

  return (
    <div
      className="flex flex-wrap gap-2 border-b border-border pb-2"
      role="tablist"
      aria-label="بخش‌های کارتابل مشارکت"
    >
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`participation-page-tab-${tab.id}`}
            aria-selected={active}
            aria-controls={`participation-page-panel-${tab.id}`}
            onClick={() => onTabChange(tab.id)}
            className={`h-10 rounded-lg px-4 text-sm font-bold transition-colors ${
              active
                ? "bg-primary text-white"
                : "text-text-secondary hover:bg-background hover:text-text-primary"
            }`}
          >
            {tab.label}
            <span className="ms-1.5 text-xs font-normal opacity-90">
              ({toFarsiNumber(String(tab.count))})
            </span>
          </button>
        );
      })}
    </div>
  );
}