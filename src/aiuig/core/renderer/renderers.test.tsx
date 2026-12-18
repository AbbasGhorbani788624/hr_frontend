import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  AIResponseRenderer,
  contentBlockSchema,
  createBlockRendererRegistry,
  defineBlockRenderer,
  isSafeHttpUrl,
} from "@/core";
import { adaptChatApiResponse } from "@/lib/adapters/chat-response.adapter";
import { TextRenderer } from "./TextRenderer";
import { TableRenderer } from "./TableRenderer";
import { ChartRenderer } from "./ChartRenderer";
import { CustomComponentRenderer } from "./CustomComponentRenderer";
import { CodeRenderer } from "./CodeRenderer";

vi.mock("recharts", () => {
  const Passthrough = ({ children }: { children?: ReactNode }) => (
    <div data-testid="chart-mock">{children}</div>
  );
  return {
    ResponsiveContainer: Passthrough,
    BarChart: Passthrough,
    LineChart: Passthrough,
    AreaChart: Passthrough,
    PieChart: Passthrough,
    CartesianGrid: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
    Legend: () => null,
    Bar: () => null,
    Line: () => null,
    Area: () => null,
    Pie: () => null,
    Cell: () => null,
  };
});

describe("AI content renderers", () => {
  afterEach(() => cleanup());
  it("renders a valid text block", () => {
    render(
      <TextRenderer block={{ type: "text", content: "Hello **world**" }} />
    );
    expect(screen.getByText("world")).toBeInTheDocument();
  });

  it("copies code and announces success", async () => {
    const user = userEvent.setup();
    const clipboardDescriptor = Object.getOwnPropertyDescriptor(
      navigator,
      "clipboard"
    );
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    try {
      render(
        <CodeRenderer
          block={{ type: "code", language: "typescript", code: "const x = 1;" }}
        />
      );

      await user.click(screen.getByRole("button", { name: "کپی کد" }));
      expect(writeText).toHaveBeenCalledWith("const x = 1;");
      expect(await screen.findByRole("status")).toHaveTextContent(
        "کد کپی شد."
      );
    } finally {
      if (clipboardDescriptor) {
        Object.defineProperty(navigator, "clipboard", clipboardDescriptor);
      } else {
        Reflect.deleteProperty(navigator, "clipboard");
      }
    }
  });

  it("renders a valid table", () => {
    render(
      <TableRenderer
        block={{
          type: "table",
          title: "People",
          columns: [{ key: "name", label: "Name" }],
          rows: [{ name: "Ada" }],
        }}
      />
    );
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Ada")).toBeInTheDocument();
  });

  it("renders chart data container", () => {
    render(
      <ChartRenderer
        block={{
          type: "chart",
          chartType: "bar",
          title: "Sales",
          data: [{ quarter: "Q1", revenue: 10 }],
          xKey: "quarter",
          series: [{ key: "revenue", name: "Revenue" }],
        }}
      />
    );
    expect(screen.getByLabelText("Sales")).toBeInTheDocument();
    expect(screen.getAllByTestId("chart-mock").length).toBeGreaterThan(0);
  });

  it("renders multiple blocks in order", async () => {
    render(
      <AIResponseRenderer
        blocks={[
          { type: "text", content: "First" },
          {
            type: "table",
            columns: [{ key: "a", label: "A" }],
            rows: [{ a: "1" }],
          },
          { type: "text", content: "Last" },
        ]}
      />
    );
    expect(await screen.findByText("First")).toBeInTheDocument();
    expect(await screen.findByText("Last")).toBeInTheDocument();
    const body = document.body.textContent ?? "";
    expect(body.indexOf("First")).toBeLessThan(body.indexOf("Last"));
    expect(screen.getAllByRole("table").length).toBe(1);
  });

  it("renders mixed RTL text, large tables and charts, and long code without dropping blocks", async () => {
    const mixedText = "گزارش فارسی با English";
    const rows = Array.from({ length: 500 }, (_, index) => ({
      name: `row-${index}`,
    }));
    const data = Array.from({ length: 500 }, (_, index) => ({
      month: `month-${index}`,
      value: index,
    }));
    const longCode = "x".repeat(10_000);

    render(
      <AIResponseRenderer
        blocks={[
          { type: "text", content: mixedText },
          {
            type: "table",
            columns: [{ key: "name", label: "Name" }],
            rows,
          },
          {
            type: "chart",
            chartType: "line",
            title: "Large chart",
            data,
            xKey: "month",
            series: [{ key: "value" }],
          },
          { type: "code", code: longCode, language: "text" },
        ]}
      />
    );

    expect(await screen.findByText(mixedText)).toHaveAttribute("dir", "auto");
    expect(screen.getAllByRole("row")).toHaveLength(501);
    expect(screen.getByRole("table").parentElement).toHaveClass("gui-table-wrap");
    expect(await screen.findByLabelText("Large chart")).toBeInTheDocument();
    const code = await screen.findByText(longCode);
    expect(code.closest("pre")).toHaveClass("gui-pre");
  });

  it("renders generic nested objects and arrays with bounded text and secret masking", () => {
    const largeArray = Array.from({ length: 300 }, (_, index) => ({
      label: `item-${index}`,
    }));
    render(
      <AIResponseRenderer
        blocks={[
          {
            type: "generic",
            title: "Unknown report",
            sourceType: "future_report",
            status: "unsupported",
            data: {
              nested: { values: [true, null, { name: "child" }] },
              rows: largeArray,
              password: "do-not-show",
              html: "<script>window.__rawExecuted = true</script>",
              longText: "long ".repeat(500),
            },
          },
        ]}
      />
    );

    expect(screen.getByText("Unknown report")).toBeInTheDocument();
    expect(screen.getByText("Unknown report").closest(".gui-card")).toHaveAttribute(
      "dir",
      "rtl"
    );
    expect(screen.getByText("item-19")).toBeInTheDocument();
    expect(screen.queryByText("item-299")).not.toBeInTheDocument();
    expect(screen.getByLabelText("مقدار حساس پنهان شد")).toBeInTheDocument();
    expect(screen.getByText(/<script>window\.__rawExecuted/)).toBeInTheDocument();
    expect(screen.getByText(/متن کامل/)).toBeInTheDocument();
    expect(window).not.toHaveProperty("__rawExecuted");
    expect(
      screen.getByText(/ردیف دیگر برای محدودیت نمایش پنهان شد/)
    ).toBeInTheDocument();
  });

  it("renders unknown block data as inert text", () => {
    render(
      <AIResponseRenderer
        blocks={[
          {
            type: "unknown_type",
            content: "<script>window.__rawExecuted = true</script>",
          } as unknown as never,
        ]}
      />
    );
    expect(screen.getByText("جزئیات بلوک unknown_type")).toBeInTheDocument();
    expect(screen.getByText(/<script>window\.__rawExecuted/)).toBeInTheDocument();
    expect(window).not.toHaveProperty("__rawExecuted");
  });

  it("integrates known renderers with generic unknown and invalid-block fallbacks", async () => {
    const adapted = adaptChatApiResponse({
      schemaVersion: "1.1",
      messageId: "mixed-response",
      requestId: "mixed-request",
      status: "complete",
      blocks: [
        {
          id: "text",
          type: "text",
          status: "complete",
          content: "Integrated text",
          metadata: {},
        },
        {
          id: "form",
          type: "form",
          status: "complete",
          content: {
            title: "Integrated form",
            fields: [{ fieldType: "text", name: "name", label: "Name" }],
          },
          metadata: {},
        },
        {
          id: "table",
          type: "table",
          status: "complete",
          content: {
            columns: [{ key: "name", label: "Name" }],
            rows: [{ name: "Table value" }],
          },
          metadata: {},
        },
        {
          id: "chart",
          type: "chart",
          status: "complete",
          content: {
            chartType: "bar",
            title: "Integrated chart",
            data: [{ month: "May", value: 3 }],
            xKey: "month",
            series: [{ key: "value" }],
          },
          metadata: {},
        },
        {
          id: "custom",
          type: "custom",
          status: "complete",
          content: {
            component: "InfoCard",
            props: { title: "Integrated custom", body: "Custom value" },
          },
          metadata: {},
        },
        {
          id: "unknown",
          type: "future_object",
          status: "complete",
          content: { nested: { values: ["Generic value"] } },
          metadata: {},
        },
        {
          id: "broken",
          type: "image",
          status: "error",
          content: { url: "javascript:alert(1)", alt: "broken block data" },
          metadata: { diagnostics: { code: "UNSAFE_URL" } },
          error: {
            code: "INVALID_BLOCK_CONTENT",
            message: "Invalid image block.",
            retryable: false,
          },
        },
      ],
      metadata: { createdAt: "2026-12-08T10:00:00Z" },
    });

    expect(adapted.success).toBe(true);
    if (!adapted.success) return;
    render(<AIResponseRenderer response={adapted.data.response} />);

    expect(await screen.findByText("Integrated text")).toBeInTheDocument();
    expect(await screen.findByText("Integrated form")).toBeInTheDocument();
    expect(screen.getByText("Table value")).toBeInTheDocument();
    expect(await screen.findByLabelText("Integrated chart")).toBeInTheDocument();
    expect(screen.getByText("Integrated custom")).toBeInTheDocument();
    expect(screen.getByText("Generic value")).toBeInTheDocument();
    expect(screen.getByText("broken block data")).toBeInTheDocument();
  });

  it("renders a four-StatCard sales dashboard and isolates an invalid card", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const response = adaptChatApiResponse({
      schemaVersion: "1.1",
      messageId: "sales-dashboard-message",
      requestId: "sales-dashboard-request",
      status: "complete",
      blocks: [
        {
          id: "sales-dashboard-grid",
          type: "grid",
          status: "complete",
          content: {
            columns: 2,
            gap: "md",
            title: "داشبورد فروش",
            children: [
              {
                id: "daily-revenue-card",
                type: "card",
                status: "complete",
                content: {
                  title: "درآمد روزانه",
                  description: "مجموع فروش ثبت‌شده امروز",
                  children: [
                    {
                      id: "daily-revenue-stat",
                      type: "custom",
                      status: "complete",
                      content: {
                        component: "StatCard",
                        props: {
                          label: "فروش امروز",
                          value: 125000000,
                          trend: "+12%",
                          hint: "نسبت به دیروز",
                        },
                      },
                      metadata: {},
                    },
                  ],
                },
                metadata: {},
              },
              {
                id: "orders-card",
                type: "card",
                status: "complete",
                content: {
                  title: "سفارش‌ها",
                  description: "سفارش‌های ثبت‌شده امروز",
                  children: [
                    {
                      id: "orders-stat",
                      type: "custom",
                      status: "complete",
                      content: {
                        component: "StatCard",
                        props: { label: "تعداد سفارش‌ها", value: 48 },
                      },
                      metadata: {},
                    },
                  ],
                },
                metadata: {},
              },
              {
                id: "basket-card",
                type: "card",
                status: "complete",
                content: {
                  title: "سبد خرید",
                  description: "میانگین ارزش هر سفارش",
                  children: [
                    {
                      id: "basket-stat",
                      type: "custom",
                      status: "complete",
                      content: {
                        component: "StatCard",
                        props: {
                          label: "میانگین سبد خرید",
                          value: 2604166,
                        },
                      },
                      metadata: {},
                    },
                  ],
                },
                metadata: {},
              },
              {
                id: "new-customers-card",
                type: "card",
                status: "complete",
                content: {
                  title: "مشتریان جدید",
                  description: "مشتریان اضافه‌شده امروز",
                  children: [
                    {
                      id: "new-customers-stat",
                      type: "custom",
                      status: "complete",
                      content: {
                        component: "StatCard",
                        props: { label: "مشتری جدید", value: 12 },
                      },
                      metadata: {},
                    },
                  ],
                },
                metadata: {},
              },
              {
                id: "invalid-card",
                type: "card",
                status: "error",
                content: { title: "بلوک آزمایشی" },
                metadata: {
                  diagnostics: {
                    code: "INVALID_BLOCK_CONTENT",
                    validationCode: "INVALID_CHILDREN",
                    path: ["children"],
                  },
                },
                error: {
                  code: "INVALID_BLOCK_CONTENT",
                  message: "محتوای این بلوک معتبر یا مجاز نیست.",
                  retryable: false,
                  details: {
                    path: ["children"],
                    validationCode: "INVALID_CHILDREN",
                  },
                },
              },
            ],
          },
          metadata: {},
        },
      ],
      metadata: { createdAt: "2026-12-09T12:00:00.000Z" },
    });

    try {
      expect(response.success).toBe(true);
      if (!response.success) return;

      render(<AIResponseRenderer response={response.data.response} />);

      const dashboard = screen.getByRole("region", {
        name: "داشبورد فروش",
      });
      expect(dashboard.querySelector(".gui-grid-2")).toBeInTheDocument();
      expect(screen.getByText("فروش امروز")).toBeInTheDocument();
      expect(screen.getByText("125000000")).toBeInTheDocument();
      expect(screen.getByText("تعداد سفارش‌ها")).toBeInTheDocument();
      expect(screen.getByText("48")).toBeInTheDocument();
      expect(screen.getByText("میانگین سبد خرید")).toBeInTheDocument();
      expect(screen.getByText("2604166")).toBeInTheDocument();
      expect(screen.getByText("مشتری جدید")).toBeInTheDocument();
      expect(screen.getByText("12")).toBeInTheDocument();
      expect(
        screen.getByText(
          "بلوک آزمایشی: پاسخ بلوک از اعتبارسنجی عبور نکرد.",
        ),
      ).toBeInTheDocument();
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });

  it("isolates a faulty block and keeps valid siblings visible", async () => {
    const logError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    const registry = createBlockRendererRegistry({
      text: defineBlockRenderer("text", (block) => {
        if (block.content === "broken") throw new Error("Renderer failed");
        return <p>{block.content}</p>;
      }),
    });

    try {
      render(
        <AIResponseRenderer
          blockRenderers={registry}
          blocks={[
            { type: "text", content: "broken" },
            { type: "text", content: "Healthy sibling" },
          ]}
        />
      );

      expect(
        await screen.findByText(/نمایش بلوک text ممکن نشد/)
      ).toBeInTheDocument();
      expect(await screen.findByText("Healthy sibling")).toBeInTheDocument();
    } finally {
      logError.mockRestore();
    }
  });

  it("handles malformed data via schema validation", () => {
    const result = contentBlockSchema.safeParse({
      type: "image",
      url: "javascript:alert(1)",
      alt: "x",
    });
    expect(result.success).toBe(false);
  });

  it("rejects unsafe URL protocols", () => {
    expect(isSafeHttpUrl("https://example.com")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("http://localhost/image.png")).toBe(false);
    expect(isSafeHttpUrl("http://127.0.0.1/image.png")).toBe(false);
    expect(isSafeHttpUrl("http://192.168.1.10/image.png")).toBe(false);
    expect(isSafeHttpUrl("http://[::1]/image.png")).toBe(false);
    expect(isSafeHttpUrl("http://[::ffff:7f00:1]/image.png")).toBe(false);
    expect(isSafeHttpUrl("https://user:pass@example.com/image.png")).toBe(false);
  });

  it("renders registered custom components only with valid props", () => {
    render(
      <CustomComponentRenderer
        block={{
          type: "custom",
          component: "StatCard",
          props: { label: "Users", value: 42 },
        }}
      />
    );
    expect(screen.getByText("Users")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
  });

  it("shows fallback for invalid custom props", () => {
    render(
      <CustomComponentRenderer
        block={{
          type: "custom",
          component: "StatCard",
          props: { label: 123 },
        }}
      />
    );
    expect(screen.getByText(/Invalid props for StatCard/i)).toBeInTheDocument();
  });
});

const defaultFormSubmitLabel = "ارسال پاسخ‌ها";

describe("form schema validation", () => {
  it("validates required fields and displays localized field errors", async () => {
    const user = userEvent.setup();
    const { FormRenderer } = await import("./FormRenderer");
    render(
      <FormRenderer
        block={{
          type: "form",
          title: "Demo",
          fields: [
            {
              fieldType: "email",
              name: "email",
              label: "Email",
              required: true,
            },
          ],
        }}
      />
    );
    await user.click(
      await screen.findByRole("button", { name: defaultFormSubmitLabel }),
    );
    expect(
      await screen.findByText("نشانی ایمیل معتبر نیست.")
    ).toBeInTheDocument();
  });

  it("applies defaults, toggles conditional fields and submits visible answers to the host", async () => {
    const user = userEvent.setup();
    const onFormSubmit = vi.fn(async () => true);
    render(
      <AIResponseRenderer
        formContext={{ onFormSubmit }}
        blocks={[
          {
            type: "form",
            title: "Profile",
            submitLabel: "ارسال",
            action: "legacy-submit",
            fields: [
              {
                fieldType: "select",
                name: "role",
                label: "Role",
                defaultValue: "member",
                options: [
                  { value: "member", label: "Member" },
                  { value: "admin", label: "Admin" },
                ],
              },
              {
                fieldType: "textarea",
                name: "details",
                label: "Details",
                defaultValue: "Member details",
                visibleWhen: { field: "role", equals: "member" },
              },
            ],
          },
        ]}
      />
    );

    expect(document.querySelector('input[type="file"]')).toBeNull();
    const roleField = await screen.findByLabelText("Role");
    expect(roleField).toHaveValue("member");
    expect(await screen.findByLabelText("Details")).toHaveValue("Member details");
    await user.selectOptions(roleField, "admin");
    expect(screen.queryByLabelText("Details")).not.toBeInTheDocument();

    await user.click(await screen.findByRole("button", { name: "ارسال" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "پاسخ‌ها برای ادامهٔ گفت‌وگو به دستیار ارسال شد."
    );
    expect(onFormSubmit).toHaveBeenCalledWith({
      title: "Profile",
      answers: [{ name: "role", label: "Role", value: "admin" }],
    });
  });

  it("shows loading state during submit and remains retryable after a failed send", async () => {
    const user = userEvent.setup();
    let resolveSubmit: (success: boolean) => void = () => {
      throw new Error("Submit resolver was not initialized.");
    };
    const onFormSubmit = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          resolveSubmit = resolve;
        })
    );
    render(
      <AIResponseRenderer
        formContext={{ onFormSubmit }}
        blocks={[
          {
            type: "form",
            title: "Feedback",
            fields: [
              { fieldType: "text", name: "comment", label: "Comment" },
            ],
          },
        ]}
      />
    );

    await user.type(await screen.findByLabelText("Comment"), "Hello");
    await user.click(
      await screen.findByRole("button", { name: defaultFormSubmitLabel }),
    );
    expect(
      screen.getByRole("button", { name: "در حال ارسال…" })
    ).toBeDisabled();
    await act(async () => resolveSubmit(false));
    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("ارسال پاسخ‌ها به دستیار انجام نشد.");
    expect(
      screen.getByRole("button", { name: defaultFormSubmitLabel })
    ).toBeEnabled();
  });

  it("prevents form submission while the chat is processing another request", async () => {
    render(
      <AIResponseRenderer
        formContext={{ isChatBusy: true }}
        blocks={[
          {
            type: "form",
            title: "Busy chat",
            fields: [{ fieldType: "text", name: "name", label: "Name" }],
          },
        ]}
      />
    );

    expect(
      screen.getByRole("button", { name: defaultFormSubmitLabel }),
    ).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(
      "پس از پایان پاسخ فعلی می‌توانید فرم را ارسال کنید."
    );
  });
});
