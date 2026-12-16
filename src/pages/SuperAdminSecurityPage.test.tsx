import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { api } from "../lib/api";
import { SuperAdminSecurityPage } from "./SuperAdminSecurityPage";

vi.mock("../lib/api", () => ({
  api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

vi.mock("../auth/auth-context", () => ({
  useAuth: () => ({ logout: vi.fn() }),
}));

const currentSession = {
  id: "session-current",
  device: "Desktop",
  browser: "Chrome/130.0.0.0",
  operatingSystem: "Windows",
  ipAddress: "192.0.2.10",
  createdAt: "2026-12-10T10:00:00.000Z",
  lastActivityAt: null,
  expiresAt: "2026-12-11T10:00:00.000Z",
  status: "ACTIVE" as const,
  isCurrent: true,
};

const otherSession = {
  ...currentSession,
  id: "session-other",
  device: "Mobile",
  browser: "Safari/17.0",
  operatingSystem: "iOS",
  isCurrent: false,
};

function renderSecurityPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <SuperAdminSecurityPage />
    </QueryClientProvider>,
  );
}

describe("SuperAdminSecurityPage", () => {
  it("shows current and other sessions and reauthenticates before revoking others", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { success: true, data: [currentSession, otherSession] },
    } as never);
    vi.mocked(api.post).mockResolvedValue({ data: { success: true } } as never);

    renderSecurityPage();

    expect(await screen.findByText("نشست جاری")).toBeInTheDocument();
    expect(screen.getByText(/Safari\/17.0/)).toBeInTheDocument();
    expect(screen.getAllByText(/اطلاعات ثبت نشده/)).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "خروج از نشست‌های دیگر" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("گذرواژهٔ فعلی"), {
      target: { value: "current-password" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "تأیید خروج" }));

    expect(api.post).toHaveBeenCalledWith(
      "/admin/security/sessions/revoke-others",
      { currentPassword: "current-password" },
    );
  });
});
