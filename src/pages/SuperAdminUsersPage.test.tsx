import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { api } from "../lib/api";
import { SuperAdminUsersPage } from "./SuperAdminUsersPage";

vi.mock("../lib/api", () => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const user = {
  id: "user-1",
  firstName: "آرمان",
  lastName: "آزادی",
  username: "arman",
  email: "arman@example.test",
  isActive: true,
  systemRole: "USER" as const,
  roles: ["EMPLOYEE"],
  companies: [
    { id: "company-1", name: "شرکت نمونه", isActive: true, roles: ["EMPLOYEE"] },
  ],
  createdAt: "2026-03-10T09:30:00.000Z",
  updatedAt: "2026-03-10T09:30:00.000Z",
  lastLoginAt: "2026-03-12T09:30:00.000Z",
};

function renderUsersPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <SuperAdminUsersPage />
    </QueryClientProvider>,
  );
}

describe("SuperAdminUsersPage", () => {
  it("renders global user results and associated companies in details", async () => {
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === "/admin/users") {
        return {
          data: {
            success: true,
            data: [user],
            pagination: {
              page: 1,
              limit: 10,
              total: 1,
              totalPages: 1,
              hasNextPage: false,
              hasPreviousPage: false,
            },
          },
        } as never;
      }
      if (url === "/admin/users/companies") {
        return { data: { success: true, data: [] } } as never;
      }
      if (url === "/admin/users/user-1/audit-logs") {
        return { data: { success: true, data: [] } } as never;
      }
      return { data: { success: true, data: user } } as never;
    });

    renderUsersPage();

    expect(
      await screen.findByRole("button", { name: "مشاهدهٔ جزئیات کاربر" }),
    ).toBeInTheDocument();
    expect(screen.getByText("شرکت نمونه")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "مشاهدهٔ جزئیات کاربر" }),
    );

    expect(await screen.findByRole("heading", { name: "اطلاعات arman" })).toBeInTheDocument();
    expect(screen.getAllByText("کاربر عادی").length).toBeGreaterThan(0);
    expect(screen.getByText("شرکت‌های مرتبط")).toBeInTheDocument();
  });

  it("shows a clear empty state when no global users match", async () => {
    vi.mocked(api.get).mockImplementation(async (url) =>
      url === "/admin/users/companies"
        ? ({ data: { success: true, data: [] } }) as never
        : ({
            data: {
              success: true,
              data: [],
              pagination: {
                page: 1,
                limit: 10,
                total: 0,
                totalPages: 0,
                hasNextPage: false,
                hasPreviousPage: false,
              },
            },
          }) as never,
    );

    renderUsersPage();

    expect(await screen.findByText("کاربری با این مشخصات پیدا نشد.")).toBeInTheDocument();
  });
});
