import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { api } from "../lib/api";
import { SuperAdminAuditLogsPage } from "./SuperAdminAuditLogsPage";

vi.mock("../lib/api", () => ({
  api: { get: vi.fn() },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

const event = {
  id: "audit-1",
  userId: "admin-1",
  actorRole: "SUPER_ADMIN",
  action: "COMPANY_UPDATED",
  entityType: "COMPANY",
  entityId: "company-1",
  entity: { id: "company-1", name: "شرکت نمونه" },
  outcome: "SUCCESS" as const,
  errorCode: null,
  oldValues: { name: "نام قبلی" },
  newValues: { name: "شرکت نمونه" },
  ipAddress: "127.0.0.1",
  userAgent: "browser test",
  createdAt: "2026-03-15T10:00:00.000Z",
  user: {
    id: "admin-1",
    username: "root",
    email: "root@example.test",
    person: { firstName: "System", lastName: "Admin" },
  },
  company: { id: "company-1", name: "شرکت نمونه" },
};

function renderAuditLogsPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <SuperAdminAuditLogsPage />
    </QueryClientProvider>,
  );
}

describe("SuperAdminAuditLogsPage", () => {
  it("renders admin events and opens read-only event details", async () => {
    vi.mocked(api.get).mockImplementation(async (url) =>
      url === "/admin/audit-logs"
        ? ({
            data: {
              success: true,
              data: [event],
              pagination: {
                page: 1,
                limit: 20,
                total: 1,
                totalPages: 1,
                hasNextPage: false,
                hasPreviousPage: false,
              },
            },
          }) as never
        : ({ data: { success: true, data: event } }) as never,
    );

    renderAuditLogsPage();

    expect(await screen.findByText("System Admin")).toBeInTheDocument();
    expect(
      screen.getByRole("cell", { name: "ویرایش شرکت" }),
    ).toBeInTheDocument();
    expect(screen.getByText("شرکت نمونه")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "مشاهدهٔ جزئیات رویداد" }),
    );

    expect(
      await screen.findByText("مقادیر پیشین"),
    ).toBeInTheDocument();
    expect(screen.getByText("browser test")).toBeInTheDocument();
    expect(screen.getByText(/نام قبلی/)).toBeInTheDocument();
  });

  it("shows a clear empty state when no administrative events are returned", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        success: true,
        data: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      },
    } as never);

    renderAuditLogsPage();

    expect(
      await screen.findByText("رویدادی با این فیلترها پیدا نشد."),
    ).toBeInTheDocument();
  });
});
