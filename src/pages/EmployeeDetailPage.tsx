import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { ProfileOrgPlacementSection } from "../components/profile/ProfileOrgPlacementSection";
import { useCompany } from "../company/CompanyContext";
import { CompanyAdminPage } from "../components/company/CompanyAdminPage";
import { AdminEmployeeAssignmentsPanel } from "../components/employees/AdminEmployeeAssignmentsPanel";
import { AdminEmployeeProfilePanel } from "../components/employees/AdminEmployeeProfilePanel";
import { ProfileOrgContextSection } from "../components/profile/ProfileOrgContextSection";
import { ProfileAssignmentContextBanner } from "../components/profile/ProfileAssignmentContextBanner";
import { ProfileOrganizationExpectationsSection } from "../components/profile/ProfileOrganizationExpectationsSection";
import { api } from "../lib/api";
import type { ProfileResolutionData } from "../components/profile/profileInsightsTypes";

export function EmployeeDetailPage() {
  const { employeeId = "" } = useParams();
  const { companyId } = useCompany();

  const resolutionQuery = useQuery({
    queryKey: ["company", companyId, "employee", employeeId, "profile-resolution"],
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

  return (
    <CompanyAdminPage
      title={employeeName ? `پروفایل کارمند: ${employeeName}` : "پروفایل کارمند"}
      subtitle="تعریف انتظارات در سطح سازمان، انتساب پست و شغل، و تجمیع مؤثر — سه لایه جدا."
      guide="اگر تجمیع ناقص است، معمولاً انتساب کارمند است نه تعریف انتظار در شرکت."
    >
      <p className="text-xs">
        <Link to="/employees" className="text-primary hover:underline">
          بازگشت به فهرست کارکنان
        </Link>
      </p>

      <AdminEmployeeProfilePanel companyId={companyId} employeeId={employeeId} />

      <ProfileOrgContextSection
        mode={{ type: "employee", companyId, employeeId }}
        positionJobStatus={resolutionQuery.data?.context.positionJobRequirementStatus}
        heading="جایگاه در ساختار سازمانی"
        subheading="بر اساس انتساب‌های فعال و سلسله‌مراتب پست‌ها (نه اتصال مستقیم کارمند به کارمند)."
      />

      {resolutionQuery.data?.context ? (
        <ProfileAssignmentContextBanner context={resolutionQuery.data.context} />
      ) : null}


      <section
        id="employee-assignments"
        className="scroll-mt-4 space-y-3 rounded-2xl border border-border bg-surface p-5"
      >
        <h2 className="text-sm font-bold text-text-primary">انتساب‌های کارمند</h2>
        <p className="text-xs leading-5 text-text-secondary">
          پست، واحد کاری، و شغل فعال؛ مبنای محاسبهٔ انتظارات مؤثر و وضعیت لینک پست–شغل.
        </p>
        <AdminEmployeeAssignmentsPanel companyId={companyId} employeeId={employeeId} />
      </section>

      <ProfileOrganizationExpectationsSection
        mode={{ type: "employee", companyId, employeeId }}
      />

      <ProfileOrgPlacementSection
        mode={{ type: "employee", companyId, employeeId }}
      />
    </CompanyAdminPage>
  );
}