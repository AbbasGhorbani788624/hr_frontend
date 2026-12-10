import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AIResponseRenderer } from "@/core";
import type { ContentBlock } from "@/core/schema";

vi.mock("./PdfRenderer", () => ({
  PdfRenderer: ({ block }: { block: { title?: string } }) => (
    <p>{block.title ?? "PDF document"}</p>
  ),
}));

vi.mock("./MapRendererInner", () => ({
  default: () => <p>Map renderer</p>,
}));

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

const allBlockTypes: ContentBlock[] = [
  { type: "text", content: "Block text" },
  {
    type: "table",
    title: "Block table",
    columns: [{ key: "name", label: "Name" }],
    rows: [{ name: "Ada" }],
  },
  {
    type: "chart",
    chartType: "bar",
    title: "Block chart",
    data: [{ x: "Q1", value: 10 }],
    xKey: "x",
    series: [{ key: "value", name: "Value" }],
  },
  {
    type: "image",
    url: "https://example.com/photo.png",
    alt: "Block image",
  },
  {
    type: "video",
    url: "https://example.com/clip.mp4",
    title: "Block video",
  },
  {
    type: "code",
    code: "const n = 1;",
    language: "javascript",
    filename: "n.js",
  },
  { type: "math", expression: "x^2", displayMode: true },
  { type: "json", title: "Block json", data: { ok: true } },
  {
    type: "form",
    title: "Block form",
    fields: [{ fieldType: "text", name: "n", label: "Name" }],
  },
  { type: "action_button", action: "refresh", label: "Refresh data" },
  { type: "pdf", url: "https://example.com/doc.pdf", title: "Block pdf" },
  {
    type: "map",
    center: { lat: 1, lng: 2 },
    markers: [{ lat: 1, lng: 2, label: "Here" }],
  },
  {
    type: "tool_result",
    toolName: "lookup",
    status: "success",
    summary: "Block tool",
  },
  {
    type: "custom",
    component: "InfoCard",
    props: { title: "Block custom", body: "Custom body" },
  },
  {
    type: "layout",
    direction: "column",
    title: "Block layout",
    children: [{ type: "text", content: "Inside layout" }],
  },
  {
    type: "grid",
    columns: 2,
    title: "Block grid",
    children: [{ type: "text", content: "Inside grid" }],
  },
  {
    type: "card",
    title: "Block card",
    children: [{ type: "text", content: "Inside card" }],
  },
];

vi.mock("shiki", () => ({
  createHighlighter: async () => ({
    getLoadedLanguages: () => ["typescript"],
    codeToHtml: () => "<pre></pre>",
  }),
}));

describe("all core content types", () => {
  afterEach(() => cleanup());

  it("renders every supported block type without falling back", async () => {
    render(<AIResponseRenderer blocks={allBlockTypes} />);

    expect(await screen.findByText("Block text", {}, { timeout: 10000 })).toBeInTheDocument();
    expect(screen.getByText("Block table")).toBeInTheDocument();
    expect(screen.getByText("Ada")).toBeInTheDocument();
    expect(screen.getByLabelText("Block chart")).toBeInTheDocument();
    expect(screen.getByAltText("Block image")).toBeInTheDocument();
    expect(screen.getByText("Block video")).toBeInTheDocument();
    expect(await screen.findByText("n.js", {}, { timeout: 10000 })).toBeInTheDocument();
    expect(await screen.findByLabelText("فرمول ریاضی")).toBeInTheDocument();
    expect(screen.getByText("Block json")).toBeInTheDocument();
    expect(await screen.findByText("Block form")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refresh data" })).toBeInTheDocument();
    expect(
      screen.getByText(/Block pdf|Loading PDF viewer/i)
    ).toBeInTheDocument();
    expect(await screen.findByText("Map renderer")).toBeInTheDocument();
    expect(screen.getByText("Block tool")).toBeInTheDocument();
    expect(screen.getByText("Block custom")).toBeInTheDocument();
    expect(screen.getByText("Block layout")).toBeInTheDocument();
    expect(screen.getByText("Inside layout")).toBeInTheDocument();
    expect(screen.getByText("Block grid")).toBeInTheDocument();
    expect(screen.getByText("Inside grid")).toBeInTheDocument();
    expect(screen.getByText("Block card")).toBeInTheDocument();
    expect(screen.getByText("Inside card")).toBeInTheDocument();
    expect(
      screen.queryByText(/Could not render content block/i)
    ).not.toBeInTheDocument();
  }, 20000);
});
