import { useMemo } from "react";
import { useSearchParams } from "react-router";
import { useAuth } from "../auth/auth-context";
import { useCompany } from "../company/CompanyContext";

export type OrgStructureVersionsCompanyScope = {
  companyId: string;
  companyName: string;
  isSuperAdmin: boolean;
  isCompanyAdmin: boolean;
  needsCompanySelection: boolean;
  selectionHint: string | null;
};

function companyNameFromRoles(
  companyRoles: { companyId: string; company: { name: string } | null }[],
  companyId: string,
): string {
  const match = companyRoles.find((row) => row.companyId === companyId);
  return match?.company?.name ?? "";
}

export function useOrgStructureVersionsCompanyScope(): OrgStructureVersionsCompanyScope {
  const { user, hasAnyRole } = useAuth();
  const isSuperAdmin = hasAnyRole(["SUPER_ADMIN"]);
  const {
    companyId: adminCompanyId,
    companyName: adminCompanyName,
    isCompanyAdmin,
    hasMultipleCompanies,
    isReady,
  } = useCompany();
  const [searchParams] = useSearchParams();
  const paramCompanyId = (searchParams.get("companyId") ?? "").trim();

  return useMemo(() => {
    if (isSuperAdmin) {
      return {
        companyId: paramCompanyId,
        companyName: paramCompanyId
          ? companyNameFromRoles(user?.companyRoles ?? [], paramCompanyId) ||
            "شرکت"
          : "",
        isSuperAdmin: true,
        isCompanyAdmin: false,
        needsCompanySelection: !paramCompanyId,
        selectionHint: paramCompanyId
          ? null
          : "برای مشاهده نسخه‌های ساختار، از صفحهٔ جزئیات شرکت در مدیریت سامانه وارد شوید یا پارامتر companyId را در نشانی صفحه مشخص کنید.",
      };
    }

    if (isCompanyAdmin) {
      const needsCompanySelection =
        hasMultipleCompanies && isReady && !adminCompanyId;
      return {
        companyId: adminCompanyId,
        companyName: adminCompanyName,
        isSuperAdmin: false,
        isCompanyAdmin: true,
        needsCompanySelection,
        selectionHint: needsCompanySelection
          ? "برای مشاهده نسخه‌ها، ابتدا شرکت جاری را از بالای صفحه انتخاب کنید."
          : null,
      };
    }

    const roleCompanyIds = [
      ...new Set(
        (user?.companyRoles ?? [])
          .filter(
            (row) =>
              Boolean(row.companyId) && row.role.code !== "EMPLOYEE",
          )
          .map((row) => row.companyId),
      ),
    ];
    const employeeCompanyId = user?.employee?.companyId ?? "";

    let tenantCompanyId = "";
    if (roleCompanyIds.length === 1) {
      tenantCompanyId = roleCompanyIds[0]!;
    } else if (roleCompanyIds.length > 1) {
      if (employeeCompanyId && roleCompanyIds.includes(employeeCompanyId)) {
        tenantCompanyId = employeeCompanyId;
      }
    } else if (employeeCompanyId) {
      tenantCompanyId = employeeCompanyId;
    }

    const ambiguousMultiCompany =
      roleCompanyIds.length > 1 && !tenantCompanyId;

    return {
      companyId: tenantCompanyId,
      companyName: tenantCompanyId
        ? companyNameFromRoles(user?.companyRoles ?? [], tenantCompanyId)
        : "",
      isSuperAdmin: false,
      isCompanyAdmin: false,
      needsCompanySelection: ambiguousMultiCompany || !tenantCompanyId,
      selectionHint: ambiguousMultiCompany
        ? "چند شرکت برای نقش‌های شما ثبت شده و زمینهٔ شرکت به‌طور خودکار قابل تعیین نیست. با مدیر سامانه تماس بگیرید."
        : !tenantCompanyId
          ? "شرکت مرتبط با حساب شما برای این بخش مشخص نیست."
          : null,
    };
  }, [
    adminCompanyId,
    adminCompanyName,
    hasMultipleCompanies,
    isCompanyAdmin,
    isReady,
    isSuperAdmin,
    paramCompanyId,
    user,
  ]);
}