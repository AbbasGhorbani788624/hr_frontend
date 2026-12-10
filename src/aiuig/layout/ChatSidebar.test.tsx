import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChatSidebar } from "./ChatSidebar";

describe("ChatSidebar", () => {
  it("shows collapsed rail actions by default", () => {
    render(
      <ChatSidebar
        expanded={false}
        onToggleExpanded={vi.fn()}
        onClose={vi.fn()}
        onNewChat={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "باز کردن نوار کناری" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "گفت‌وگوی جدید" }),
    ).toBeInTheDocument();
  });

  it("shows a close control and new chat row when expanded", () => {
    render(
      <ChatSidebar
        expanded
        onToggleExpanded={vi.fn()}
        onClose={vi.fn()}
        onNewChat={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: "بستن نوار کناری" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "گفت‌وگوی جدید" }),
    ).toBeInTheDocument();
  });

  it("starts a new chat when the new-chat action is selected", () => {
    const onNewChat = vi.fn();
    render(
      <ChatSidebar
        expanded
        onToggleExpanded={vi.fn()}
        onClose={vi.fn()}
        onNewChat={onNewChat}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "گفت‌وگوی جدید" }));

    expect(onNewChat).toHaveBeenCalledOnce();
  });
});