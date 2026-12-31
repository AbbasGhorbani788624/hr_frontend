import { Link } from "react-router";
import { ChevronLeft } from "lucide-react";
import type { TenantHomeOverview } from "../../tenant-home/types";
import { AlignmentGauge } from "./AlignmentGauge";
import { OrgHealthPanel } from "./OrgHealthPanel";
import { homeDashboardSectionClass } from "./homeDashboardLayout";

type HomeOrganizationalOverviewProps = {
  orgHealth: TenantHomeOverview["orgHealth"];
  indicators: TenantHomeOverview["managementIndicators"];
};

export function HomeOrganizationalOverview({
  orgHealth,
  indicators,
}: HomeOrganizationalOverviewProps) {
  return (
    <section
      aria-labelledby="org-overview-title"
      className={homeDashboardSectionClass}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="org-overview-title" className="text-base font-semibold text-text-primary">
            وضعیت سازمان
          </h2>
          <p className="mt-0.5 text-xs text-text-secondary">
            سلامت ساختار و شاخص‌های نمایشی مدیریتی
          </p>
        </div>
        <Link
          to="/structure"
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          ساختار سازمانی
          <ChevronLeft className="size-3.5" aria-hidden />
        </Link>
      </div>

      <div className="mt-4">
        <h3 className="sr-only">سلامت سازمان</h3>
        <OrgHealthPanel orgHealth={orgHealth} />
      </div>

      <div className="mt-5 border-t border-border/70 pt-4">
        <h3 className="text-xs font-semibold text-text-secondary">
          شاخص‌های سازمانی
        </h3>
        <div
          className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3"
          role="group"
          aria-label="شاخص سازمان، واحد و فرد"
        >
          <AlignmentGauge label="شاخص سازمان" indicator={indicators.organization} />
          <AlignmentGauge label="شاخص واحد" indicator={indicators.unit} />
          <AlignmentGauge label="شاخص فرد" indicator={indicators.person} />
        </div>
      </div>
    </section>
  );
}