import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../lib/api";
import { SuperAdminDashboardPage } from "./SuperAdminDashboardPage";

vi.mock("../lib/api", () => ({
  api: { get: vi.fn() },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("recharts", () => {
  const MockChart = ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  );
  return {
    Area: MockChart,
    AreaChart: MockChart,
    CartesianGrid: MockChart,
    Line: MockChart,
    LineChart: MockChart,
    ResponsiveContainer: MockChart,
    Tooltip: MockChart,
    XAxis: MockChart,
    YAxis: MockChart,
  };
});

const overview = {
  generatedAt: "2026-03-15T12:00:00.000Z",
  period: { recentDays: 30, trendMonths: 12 },
  companies: {
    total: 4,
    active: 3,
    inactive: 1,
    createdRecently: 1,
    creationTrend: [],
    recent: [
      {
        id: "company-1",
        name: "شرکت تازه",
        isActive: true,
        createdAt: "2026-03-10T09:30:00.000Z",
      },
    ],
  },
  users: {
    total: 9,
    active: 8,
    inactive: 1,
    superAdmins: 1,
    companyAdmins: 2,
    regularUsers: 6,
    creationTrend: [],
    recent: [
      {
        id: "user-1",
        username: "latest.user",
        isActive: true,
        createdAt: "2026-03-11T09:30:00.000Z",
      },
    ],
  },
  latestManagementActivities: [],
};

function renderDashboard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <SuperAdminDashboardPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

describe("SuperAdminDashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders API statistics and recent system records", async () => {
    vi.mocked(api.get).mockImplementation(async () =>
      ({ data: { data: overview } }) as never,
    );

    renderDashboard();

    expect(
      await screen.findByRole("heading", { name: "داشبورد Super Admin" }),
    ).toBeInTheDocument();
    expect(screen.getByText("شرکت تازه")).toBeInTheDocument();
    expect(screen.getByText("latest.user")).toBeInTheDocument();
    expect(screen.getByText("Company Admin")).toBeInTheDocument();
  });

  it("renders explicit empty states without inventing records", async () => {
    const emptyOverview = {
      ...overview,
      companies: {
        ...overview.companies,
        total: 0,
        active: 0,
        inactive: 0,
        createdRecently: 0,
        recent: [],
      },
      users: {
        ...overview.users,
        total: 0,
        active: 0,
        inactive: 0,
        superAdmins: 0,
        companyAdmins: 0,
        regularUsers: 0,
        recent: [],
      },
    };
    vi.mocked(api.get).mockImplementation(async () =>
      ({ data: { data: emptyOverview } }) as never,
    );

    renderDashboard();

    expect(
      await screen.findByText("هنوز شرکتی ثبت نشده است."),
    ).toBeInTheDocument();
    expect(screen.getByText("هنوز کاربری ثبت نشده است.")).toBeInTheDocument();
    expect(
      screen.getByText("عملیات مدیریتی‌ای برای نمایش وجود ندارد."),
    ).toBeInTheDocument();
  });
});
