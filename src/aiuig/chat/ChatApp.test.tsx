import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sendMessage } = vi.hoisted(() => ({
  sendMessage: vi.fn(async () => true),
}));

vi.mock("@/chat/use-chat-session", () => ({
  useChatSession: () => ({
    isLoading: false,
    isHydrated: true,
    messages: [
      {
        id: "assistant-form",
        role: "assistant",
        createdAt: "2026-12-08T10:00:00.000Z",
        status: "complete",
        content: {
          version: 1,
          blocks: [
            {
              type: "form",
              title: "Profile",
              submitLabel: "ارسال",
              fields: [
                {
                  fieldType: "text",
                  name: "display_name",
                  label: "نام نمایشی",
                  required: true,
                },
              ],
            },
          ],
        },
      },
    ],
    sendMessage,
    retryAssistant: vi.fn(),
    cancelRequest: vi.fn(),
    startNewChat: vi.fn(),
  }),
}));

vi.mock("../../auth/auth-context", () => ({
  useAuth: () => ({ user: { id: "test-user" } }),
}));

vi.mock("@/lib/config/chat-mode", () => ({
  isMockChatMode: () => false,
}));

import { ChatApp } from "./ChatApp";

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, "scrollTo", {
    configurable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, "scrollTo");
});

describe("ChatApp", () => {
  it("expands and collapses the chat sidebar from the sidebar controls", async () => {
    const user = userEvent.setup();
    render(<ChatApp />);

    const sidebar = document.getElementById("ai-chat-sidebar");
    expect(sidebar).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "باز کردن نوار کناری" }));
    expect(
      screen.getByRole("button", { name: "بستن نوار کناری" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "بستن نوار کناری" }));
    expect(
      screen.getByRole("button", { name: "باز کردن نوار کناری" }),
    ).toBeInTheDocument();
  });

  it("sends submitted form answers to the AI as the next user message", async () => {
    const user = userEvent.setup();
    sendMessage.mockClear();
    render(<ChatApp />);

    const nameField = await screen.findByLabelText(
      "نام نمایشی *",
      {},
      { timeout: 10000 }
    );
    await user.type(nameField, "آرمان");
    await user.click(await screen.findByRole("button", { name: "ارسال" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "پاسخ‌ها ارسال شد؛ تحلیل در گفتگو نمایش داده می‌شود."
    );
    expect(sendMessage).toHaveBeenCalledWith(
      "پاسخ‌های فرم «Profile» را برای ادامهٔ گفت‌وگو در نظر بگیر:\n- نام نمایشی (display_name): \"آرمان\""
    );
  });
});
