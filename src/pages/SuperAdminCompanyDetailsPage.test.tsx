import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../lib/api";
import { SuperAdminCompanyDetailsPage } from "./SuperAdminCompanyDetailsPage";

vi.mock("../lib/api", () => ({
  api: { get: vi.fn() },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const companyId = "11111111-1111-4111-8111-111111111111";
const pagination = {
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
};

function renderCompanyDetails() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <MemoryRouter initialEntries={[`/admin/companies/${companyId}`]}>
      <QueryClientProvider client={queryClient}>
        <Routes>
          <Route
            path="/admin/companies/:companyId"
            element={<SuperAdminCompanyDetailsPage />}
          />
        </Routes>
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

describe("SuperAdminCompanyDetailsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders company, assigned users, and management history sections", async () => {
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url.endsWith("/audit-logs")) {
        return {
          data: {
            success: true,
            data: [
              {
                id: "audit-1",
                action: "COMPANY_CREATED",
                createdAt: "2026-03-10T09:30:00.000Z",
                user: { id: "admin-1", username: "system.admin" },
              },
            ],
            pagination,
          },
        } as never;
      }

      if (url.endsWith("/users")) {
        return {
          data: {
            success: true,
            data: [
              {
                employeeId: "employee-1",
                roleCode: "COMPANY_ADMIN",
                person: { firstName: "مدیر", lastName: "شرکت" },
                user: {
                  id: "admin-1",
                  username: "company.admin",
                  email: "company.admin@example.com",
                  isActive: true,
                  lastLoginAt: null,
                },
              },
            ],
            pagination,
          },
        } as never;
      }

      return {
        data: {
          success: true,
          message: "ok",
          data: {
            id: companyId,
            name: "شرکت نمونه",
            isActive: true,
            region: "IRAN",
            industry: "Technology",
            subIndustry: null,
            country: "ایران",
            province: "تهران",
            description: null,
            createdAt: "2026-03-01T00:00:00.000Z",
            updatedAt: "2026-03-10T00:00:00.000Z",
            userCount: 1,
            primaryAdmin: {
              id: "admin-1",
              username: "company.admin",
              email: "company.admin@example.com",
              isActive: true,
              name: "مدیر شرکت",
            },
          },
        },
      } as never;
    });

    renderCompanyDetails();

    expect(
      await screen.findByRole("heading", { name: "شرکت نمونه" }),
    ).toBeInTheDocument();
    expect(
      await screen.findAllByText("company.admin@example.com"),
    ).toHaveLength(2);
    expect(screen.getByText("تاریخچه عملیات مدیریتی")).toBeInTheDocument();
    expect(await screen.findByText("ایجاد شرکت")).toBeInTheDocument();
  });
});
