import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ChatMessage } from "@/chat/ChatMessage";

describe("ChatMessage core integration", () => {
  afterEach(() => cleanup());

  it("renders assistant content blocks through AIResponseRenderer", async () => {
    render(
      <ChatMessage
        theme="light"
        message={{
          id: "asst_1",
          role: "assistant",
          createdAt: "2026-01-01T00:00:00.000Z",
          status: "complete",
          content: {
            version: 1,
            blocks: [
              { type: "text", content: "From the host chat" },
              {
                type: "json",
                title: "Host payload",
                data: { source: "core" },
              },
            ],
          },
        }}
      />
    );

    expect(
      await screen.findByText(
        "From the host chat",
        {},
        { timeout: 20000 }
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Host payload")).toBeInTheDocument();
  });

  it("shows a structured fallback for invalid blocks", async () => {
    render(
      <ChatMessage
        theme="light"
        message={{
          id: "asst_2",
          role: "assistant",
          createdAt: "2026-01-01T00:00:00.000Z",
          status: "complete",
          content: {
            version: 1,
            blocks: [{ type: "unknown_type", content: "nope" } as never],
          },
        }}
      />
    );

    expect(
      await screen.findByText(/جزئیات بلوک unknown_type/)
    ).toBeInTheDocument();
    expect(screen.getByText("نوع ناشناخته")).toBeInTheDocument();
  });

  it("keeps streamed content visible when the request ends with a retryable error", async () => {
    render(
      <ChatMessage
        theme="light"
        onRetry={() => undefined}
        message={{
          id: "asst_stream_error",
          role: "assistant",
          createdAt: "2026-01-01T00:00:00.000Z",
          status: "error",
          errorMessage: "ارتباط قطع شد.",
          retryable: true,
          content: {
            version: 1,
            blocks: [{ type: "text", content: "پاسخ دریافت‌شده تا اینجا" }],
          },
        }}
      />
    );

    expect(await screen.findByText("پاسخ دریافت‌شده تا اینجا")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("ارتباط قطع شد.");
    expect(screen.getByRole("button", { name: "تلاش دوباره" })).toBeInTheDocument();
  });

  it("does not offer retry for non-retryable response failures", () => {
    render(
      <ChatMessage
        theme="light"
        onRetry={() => undefined}
        message={{
          id: "asst_non_retryable",
          role: "assistant",
          createdAt: "2026-01-01T00:00:00.000Z",
          status: "error",
          errorMessage: "پاسخ نامعتبر بود.",
          retryable: false,
          content: { version: 1, blocks: [] },
        }}
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent("پاسخ نامعتبر بود.");
    expect(screen.queryByRole("button", { name: "تلاش دوباره" })).toBeNull();
  });

  it("shows interrupted partial content without offering automatic retry", async () => {
    render(
      <ChatMessage
        theme="light"
        onRetry={() => undefined}
        message={{
          id: "asst_interrupted",
          role: "assistant",
          createdAt: "2026-01-01T00:00:00.000Z",
          status: "interrupted",
          errorMessage: "پاسخ ناتمام ماند.",
          retryable: false,
          content: {
            version: 1,
            blocks: [{ type: "text", content: "بخش دریافت‌شده" }],
          },
        }}
      />
    );

    expect(await screen.findByText("بخش دریافت‌شده")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("پاسخ ناتمام ماند.");
    expect(screen.queryByRole("button", { name: "تلاش دوباره" })).toBeNull();
  });

  it("right-aligns both roles and keeps the assistant response unboxed", () => {
    const { container } = render(
      <>
        <ChatMessage
          theme="light"
          message={{
            id: "user_1",
            role: "user",
            createdAt: "2026-01-01T00:00:00.000Z",
            status: "complete",
            content: {
              version: 1,
              blocks: [{ type: "text", content: "Hi" }],
            },
          }}
        />
        <ChatMessage
          theme="light"
          message={{
            id: "asst_3",
            role: "assistant",
            createdAt: "2026-01-01T00:00:00.000Z",
            status: "complete",
            content: {
              version: 1,
              blocks: [{ type: "text", content: "Hello" }],
            },
          }}
        />
      </>
    );

    const [userRow, assistantRow] = container.querySelectorAll(
      '[class~="group/message"].flex'
    );
    const userContent = userRow.firstElementChild;
    const assistantContent = assistantRow.firstElementChild;

    expect(userRow).toHaveClass("justify-start");
    expect(userRow).toHaveAttribute("dir", "rtl");
    expect(assistantRow).toHaveClass("justify-end");
    expect(assistantRow).toHaveAttribute("dir", "rtl");
    expect(userContent).toHaveClass(
      "rounded-2xl",
      "rounded-tr-lg",
      "chat-message-user",
    );
    expect(assistantContent).toHaveClass(
      "w-full",
      "text-right",
      "chat-message-assistant",
    );
    expect(assistantContent).not.toHaveClass("border", "bg-card");
  });
});
