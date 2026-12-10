import type { AuthUser } from "./auth-context";

/** عضویت در شرکت به‌عنوان کارمند — مستقل از نقش‌های RBAC (COMPANY_ADMIN و غیره). */
export function hasEmployeeProfile(user: AuthUser | null | undefined): boolean {
  return Boolean(user?.employee?.id);
}