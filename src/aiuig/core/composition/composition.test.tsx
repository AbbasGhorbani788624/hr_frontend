import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AIResponseRenderer } from "@/core";
import { TextRenderer } from "../renderer/TextRenderer";

vi.mock("recharts", () => {
  const Passthrough = ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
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

describe("composable renderers", () => {
  afterEach(() => cleanup());

  it("renders nested layout content in order", async () => {
    render(
      <AIResponseRenderer
        blocks={[
          {
            type: "layout",
            direction: "column",
            title: "Section A",
            children: [
              { type: "text", content: "Inside layout" },
              {
                type: "card",
                title: "Card title",
                children: [{ type: "text", content: "Inside card" }],
              },
            ],
          },
        ]}
      />
    );

    expect(await screen.findByText("Inside layout")).toBeInTheDocument();
    expect(screen.getByText("Section A")).toBeInTheDocument();
    const body = document.body.textContent ?? "";
    expect(body.indexOf("Inside layout")).toBeLessThan(
      body.indexOf("Inside card")
    );
  });

  it("shows fallback for invalid nested raw blocks", () => {
    render(
      <AIResponseRenderer
        blocks={[
          {
            type: "card",
            children: [
              { type: "image", url: "javascript:alert(1)", alt: "x" },
              { type: "text", content: "Healthy nested sibling" },
            ],
          },
        ]}
      />
    );
    expect(screen.getByText("بلوک image قابل نمایش نیست.")).toBeInTheDocument();
    expect(screen.getByText("Healthy nested sibling")).toBeInTheDocument();
  });

  it("existing text renderer still works", () => {
    render(<TextRenderer block={{ type: "text", content: "Legacy **ok**" }} />);
    expect(screen.getByText("ok")).toBeInTheDocument();
  });
});
