import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "../auth/auth-context";

const STORAGE_KEY = "hr.selectedCompanyId";

export type AdminCompany = {
  companyId: string;
  companyName: string;
};

export type CompanyContextValue = {
  adminCompanies: AdminCompany[];
  companyId: string;
  companyName: string;
  hasMultipleCompanies: boolean;
  isCompanyAdmin: boolean;
  isReady: boolean;
  setCompanyId: (id: string) => void;
};

const CompanyContext = createContext<CompanyContextValue | null>(null);

export function CompanyProvider({ children }: { children: ReactNode }) {
  const { user, hasAnyRole } = useAuth();
  const isCompanyAdmin = hasAnyRole(["COMPANY_ADMIN"]);

  const adminCompanies = useMemo<AdminCompany[]>(() => {
    if (!user) {
      return [];
    }
    return user.companyRoles
      .filter(
        (assignment) =>
          assignment.role.code === "COMPANY_ADMIN" && assignment.company,
      )
      .map((assignment) => ({
        companyId: assignment.companyId,
        companyName: assignment.company?.name ?? "شرکت",
      }));
  }, [user]);

  const [companyId, setCompanyIdState] = useState(() => {
    if (typeof window === "undefined") {
      return "";
    }
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  });

  const resolveCompanyId = useCallback(() => {
    if (adminCompanies.length === 0) {
      return "";
    }
    if (adminCompanies.length === 1) {
      return adminCompanies[0].companyId;
    }
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && adminCompanies.some((item) => item.companyId === stored)) {
      return stored;
    }
    return "";
  }, [adminCompanies]);

  useEffect(() => {
    if (!isCompanyAdmin) {
      return;
    }
    const resolved = resolveCompanyId();
    setCompanyIdState(resolved);
    if (resolved) {
      window.localStorage.setItem(STORAGE_KEY, resolved);
    }
  }, [isCompanyAdmin, resolveCompanyId]);

  const setCompanyId = useCallback((id: string) => {
    setCompanyIdState(id);
    if (id) {
      window.localStorage.setItem(STORAGE_KEY, id);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const selected =
    adminCompanies.find((item) => item.companyId === companyId) ?? null;

  const value: CompanyContextValue = {
    adminCompanies,
    companyId: selected?.companyId ?? (adminCompanies.length === 1 ? adminCompanies[0]?.companyId ?? "" : companyId),
    companyName: selected?.companyName ?? adminCompanies[0]?.companyName ?? "",
    hasMultipleCompanies: adminCompanies.length > 1,
    isCompanyAdmin,
    isReady: !isCompanyAdmin || adminCompanies.length <= 1 || Boolean(selected),
    setCompanyId,
  };

  return (
    <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>
  );
}

export function useCompany() {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error("useCompany باید داخل CompanyProvider استفاده شود.");
  }
  return context;
}