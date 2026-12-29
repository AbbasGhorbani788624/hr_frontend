import { Link, useParams } from "react-router";
import { ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { ProfileOrgPlacementSection } from "../components/profile/ProfileOrgPlacementSection";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { AdminEmployeeAssignmentsPanel } from "../components/employees/AdminEmployeeAssignmentsPanel";
import { AdminEmployeeProfilePanel } from "../components/employees/AdminEmployeeProfilePanel";
import { AdminEmployeePersonCollectionsPanel } from "../components/employees/AdminEmployeePersonCollectionsPanel";
import { ProfileOrgContextSection } from "../components/profile/ProfileOrgContextSection";
import { ProfileAssignmentContextBanner } from "../components/profile/ProfileAssignmentContextBanner";
import { api } from "../lib/api";
import type { ProfileResolutionData } from "../components/profile/profileInsightsTypes";
import { useDocumentTitle } from "../navigation/DocumentTitleProvider";

export function EmployeeDetailPage() {
  const { employeeId = "" } = useParams();
  const { companyId } = useCompany();

  const resolutionQuery = useQuery({
    queryKey: [
      "company",
      companyId,
      "employee",
      employeeId,
      "profile-resolution",
    ],
    enabled: Boolean(companyId && employeeId),
    queryFn: async () =>
      (
        await api.get<{
          success: true;
          data: ProfileResolutionData & {
            context: ProfileResolutionData["context"] & {
              employee: { firstName: string | null; lastName: string | null };
            };
          };
        }>(
          `/companies/${encodeURIComponent(companyId)}/employees/${encodeURIComponent(employeeId)}/profile-resolution`,
        )
      ).data.data,
  });

  const employeeName =
    resolutionQuery.data?.context.employee &&
    `${resolutionQuery.data.context.employee.firstName ?? ""} ${resolutionQuery.data.context.employee.lastName ?? ""}`.trim();

  useDocumentTitle(
    employeeName ? `پروفایل: ${employeeName}` : undefined,
  );

  return (
    <CompanyAdminPage
      title={
        employeeName ? `پروفایل: ${employeeName}` : "پروفایل کارمند"
      }
      subtitle=""
      guide=""
      headerActions={
        <Link
          to="/people"
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-text-secondary transition-colors hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
          بازگشت به فهرست
        </Link>
      }
    >
      <AdminEmployeeProfilePanel
        companyId={companyId}
        employeeId={employeeId}
      />

      <AdminEmployeePersonCollectionsPanel
        companyId={companyId}
        employeeId={employeeId}
      />

      <ProfileOrgContextSection
        mode={{ type: "employee", companyId, employeeId }}
        positionJobStatus={
          resolutionQuery.data?.context.positionJobRequirementStatus
        }
        heading="جایگاه در ساختار سازمانی"
        subheading="بر اساس انتساب‌های فعال و سلسله‌مراتب پست‌ها (نه اتصال مستقیم کارمند به کارمند)."
      />

      {resolutionQuery.data?.context ? (
        <ProfileAssignmentContextBanner
          context={resolutionQuery.data.context}
        />
      ) : null}

      <section
        id="employee-assignments"
        className="scroll-mt-4 space-y-3 rounded-2xl border border-border bg-surface p-5"
      >
        <h2 className="text-sm font-bold text-text-primary">
          انتساب‌های کارمند
        </h2>
        <p className="text-xs leading-5 text-text-secondary">
          پست، واحد سازمانی، و شغل فعال؛ مبنای محاسبهٔ انتظارات مؤثر و وضعیت
          لینک پست–شغل.
        </p>
        <AdminEmployeeAssignmentsPanel
          companyId={companyId}
          employeeId={employeeId}
        />
      </section>

      <ProfileOrgPlacementSection
        mode={{ type: "employee", companyId, employeeId }}
      />
    </CompanyAdminPage>
  );
}
