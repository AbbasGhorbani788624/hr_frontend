import { api } from "./api";

const MAX_PAGE_SIZE = 100;
const MAX_PAGES = 50;

export async function fetchAllActiveDepartments(companyId: string) {
  const items: { id: string; name: string }[] = [];
  let page = 1;
  let hasNext = true;

  while (hasNext && page <= MAX_PAGES) {
    const res = await api.get<{
      success: true;
      data: {
        items: { id: string; name: string }[];
        meta: { hasNextPage?: boolean };
      };
    }>(`/companies/${encodeURIComponent(companyId)}/departments`, {
      params: { page, pageSize: MAX_PAGE_SIZE, status: "ACTIVE" },
    });
    items.push(...res.data.data.items);
    hasNext = Boolean(res.data.data.meta?.hasNextPage);
    page += 1;
  }

  return items;
}

export async function fetchAllActivePositions() {
  const items: { id: string; title: string; code: string | null }[] = [];
  let page = 1;
  let hasNext = true;

  while (hasNext && page <= MAX_PAGES) {
    const res = await api.get<{
      success: true;
      data: { id: string; title: string; code: string | null }[];
      pagination: { hasNextPage?: boolean };
    }>("/company/positions", {
      params: { page, limit: MAX_PAGE_SIZE, status: "ACTIVE" },
    });
    items.push(...res.data.data);
    hasNext = Boolean(res.data.pagination?.hasNextPage);
    page += 1;
  }

  return items;
}

export async function fetchAllActiveJobs() {
  const items: { id: string; title: string; code: string | null }[] = [];
  let page = 1;
  let hasNext = true;

  while (hasNext && page <= MAX_PAGES) {
    const res = await api.get<{
      success: true;
      data: { id: string; title: string; code: string | null }[];
      pagination: { hasNextPage?: boolean };
    }>("/company/jobs", {
      params: { page, limit: MAX_PAGE_SIZE, status: "ACTIVE" },
    });
    items.push(...res.data.data);
    hasNext = Boolean(res.data.pagination?.hasNextPage);
    page += 1;
  }

  return items;
}

export async function fetchEmployeeProfileOptions(companyId: string) {
  const items: {
    id: string;
    person: { firstName: string; lastName: string };
    employeeCode: string | null;
  }[] = [];
  let page = 1;
  let hasNext = true;

  while (hasNext && page <= MAX_PAGES) {
    const res = await api.get<{
      success: true;
      data: {
        id: string;
        person: { firstName: string; lastName: string };
        employeeCode: string | null;
      }[];
      pagination: { hasNextPage?: boolean };
    }>(`/companies/${encodeURIComponent(companyId)}/employees`, {
      params: { page, limit: MAX_PAGE_SIZE },
    });
    items.push(...res.data.data);
    hasNext = Boolean(res.data.pagination?.hasNextPage);
    page += 1;
  }

  return items;
}