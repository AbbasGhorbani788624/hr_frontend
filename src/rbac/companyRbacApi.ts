import { api } from "../lib/api";
import type { PermissionCatalogItem } from "./permissionCatalog";

type SuccessResponse<T> = {
  success: true;
  data: T;
  message?: string;
};

export type CompanyCustomRole = {
  id: string;
  companyId: string;
  name: string;
  code: string;
  description: string | null;
  isSystem: boolean;
  permissions: Array<{
    code: string;
    module: string;
    action: string;
    scope: string;
  }>;
};

export async function fetchAssignablePermissions(companyId: string) {
  const response = await api.get<SuccessResponse<PermissionCatalogItem[]>>(
    `/companies/${companyId}/permissions`,
  );
  return response.data.data;
}

export async function fetchPermissionCatalog(companyId: string) {
  const response = await api.get<SuccessResponse<PermissionCatalogItem[]>>(
    `/companies/${companyId}/permissions/catalog`,
  );
  return response.data.data;
}

export async function fetchCompanyRoles(companyId: string) {
  const response = await api.get<SuccessResponse<CompanyCustomRole[]>>(
    `/companies/${companyId}/roles`,
  );
  return response.data.data;
}

export async function replaceRolePermissions(
  companyId: string,
  roleId: string,
  permissionCodes: string[],
) {
  const response = await api.put<SuccessResponse<CompanyCustomRole>>(
    `/companies/${companyId}/roles/${roleId}/permissions`,
    { permissionCodes },
  );
  return response.data.data;
}

export async function createCompanyRole(
  companyId: string,
  input: {
    name: string;
    code: string;
    description?: string | null;
    permissionCodes?: string[];
  },
) {
  const response = await api.post<SuccessResponse<CompanyCustomRole>>(
    `/companies/${companyId}/roles`,
    input,
  );
  return response.data.data;
}