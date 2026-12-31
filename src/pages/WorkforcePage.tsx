import { Button } from "../components/ui/Button";
import { useMemo } from "react";
import { useSearchParams, Link } from "react-router";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { JobsManagementSection } from "../components/jobs/JobsManagementSection";
import { PositionsManagementSection } from "../components/positions/PositionsManagementSection";

type TabId = "positions" | "jobs";

const tabs: { id: TabId; label: string; hint: string }[] = [
  {
    id: "positions",
    label: "پست‌های سازمانی",
    hint: "ساختار رسمی پست‌های سازمانی",
  },
  {
    id: "jobs",
    label: "مشاغل",
    hint: "عنوان شغلی که به کارمند انتساب می‌شود",
  },
];

export function WorkforcePage() {
  const { companyId } = useCompany();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab");
  const tab: TabId = rawTab === "jobs" ? "jobs" : "positions";

  const activeTab = useMemo(() => tabs.find((item) => item.id === tab) ?? tabs[0], [tab]);

  return (
    <CompanyAdminPage
      title="نیروی انسانی و ساختار"
      subtitle="پست‌ها و مشاغل را مستقل از هم مدیریت کنید؛ جفت پست و شغل با انتساب کارمند تعیین می‌شود. اهداف و شایستگی هرکدام در صفحه مدیریت عملکرد و شایستگی ثبت می‌شود."
      guide={activeTab.hint}
    >
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {tabs.map((item) => (
          <Button
            key={item.id}
            type="button"
            onClick={() => setSearchParams({ tab: item.id })}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              tab === item.id
                ? "bg-primary text-white"
                : "bg-surface text-text-secondary hover:bg-surface-selected"
            }`}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {tab === "positions" && (
        <PositionsManagementSection companyId={companyId} showLegacyCompetencyTools={false} />
      )}
      {tab === "jobs" && <JobsManagementSection companyId={companyId} />}

      <p className="text-xs text-text-secondary">
        مدیریت عملکرد و شایستگی:{" "}
        <Link to="/expectations" className="font-semibold text-primary hover:underline">
          تعریف اطلاعات برای شرکت، واحد، پست، شغل و کارمند
        </Link>
      </p>
    </CompanyAdminPage>
  );
}