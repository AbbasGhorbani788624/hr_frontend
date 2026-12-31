import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { Select } from "../components/ui/Select";
import { PageHeader } from "../components/layout/PageHeader";
import { CollapsibleHelpText } from "../components/structure/versions/ui/CollapsibleHelpText";
import { OrgStructureVersionsPanel } from "../components/structure/OrgStructureVersionsPanel";
import { RequireOrgStructureVersionRead } from "../components/auth/RequireOrgStructureVersionRead";
import { useOrgStructureVersionsCompanyScope } from "../hooks/useOrgStructureVersionsCompanyScope";
import { useCompany } from "../company/CompanyContext";

export function OrgStructureVersionsPage() {
  const scope = useOrgStructureVersionsCompanyScope();
  const { adminCompanies, companyId: adminCompanyId, setCompanyId, isCompanyAdmin } =
    useCompany();

  const companySwitcher =
    scope.isCompanyAdmin && adminCompanies.length > 1 ? (
      <label className="block max-w-sm text-xs font-semibold text-text-secondary">
        شرکت جاری
        <Select
          value={adminCompanyId}
          onChange={(event) => setCompanyId(event.currentTarget.value)}
          className="mt-2 h-10 w-full rounded-xl border border-border bg-input px-3 text-sm font-normal text-text-primary"
        >
          <option value="">انتخاب شرکت…</option>
          {adminCompanies.map((company) => (
            <option key={company.companyId} value={company.companyId}>
              {company.companyName}
            </option>
          ))}
        </Select>
      </label>
    ) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8" dir="rtl">
      {scope.isSuperAdmin ? (
        <Link
          to="/admin/companies"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
          مدیریت شرکت‌ها
        </Link>
      ) : isCompanyAdmin ? (
        <Link
          to="/structure"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowRight className="size-4" aria-hidden="true" />
          ساختار عملیاتی (Live)
        </Link>
      ) : null}

      <PageHeader
        eyebrow="ساختار سازمانی"
        title="نسخه‌های ساختار"
        description={
          <CollapsibleHelpText
            summary="نسخه‌ها به شما امکان می‌دهند ساختار جدید را به‌صورت پیش‌نویس طراحی کنید، تأیید بگیرید و منتشر کنید — بدون تغییر فوری در ساختار عملیاتی شرکت."
            defaultOpen={false}
          >
            پیش‌نویس روی Snapshot جدا کار می‌کند. پس از تأیید و انتشار، نسخه رسمی و غیرقابل‌ویرایش
            ثبت می‌شود. اعمال روی ساختار عملیاتی فقط با عملیاتی‌سازی انجام می‌شود. از نسخه‌های
            منتشرشده می‌توانید نسخه پیشنهادی جدید بسازید.
          </CollapsibleHelpText>
        }
        actions={companySwitcher}
        variant="compact"
      />

      {scope.needsCompanySelection ? (
        <p
          className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm text-text-secondary"
          role="status"
        >
          {scope.selectionHint}
        </p>
      ) : (
        <RequireOrgStructureVersionRead companyId={scope.companyId}>
          <OrgStructureVersionsPanel
            companyId={scope.companyId}
            companyName={scope.companyName}
          />
        </RequireOrgStructureVersionRead>
      )}
    </div>
  );
}