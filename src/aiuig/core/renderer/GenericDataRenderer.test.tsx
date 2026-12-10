import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { GenericDataRenderer } from "./GenericDataRenderer";
import type { GenericDataBlock } from "../types/content";

describe("GenericDataRenderer", () => {
  it("renders compact invalid blocks with a short Persian summary and dev validation code", () => {
    const block: GenericDataBlock = {
      type: "generic",
      title: "Broken KPI",
      sourceType: "card",
      status: "invalid",
      diagnostics: [
        {
          code: "INVALID_CHILDREN",
          message: "پاسخ بلوک از اعتبارسنجی عبور نکرد.",
        },
      ],
      data: {
        compact: true,
        title: "Broken KPI",
        summary: "Broken KPI: پاسخ بلوک از اعتبارسنجی عبور نکرد.",
        validationCode: "INVALID_CHILDREN",
        raw: { type: "card", title: "Broken KPI" },
      },
    };

    render(<GenericDataRenderer block={block} />);

    expect(screen.getByText("Broken KPI")).toBeInTheDocument();
    expect(
      screen.getByText("Broken KPI: پاسخ بلوک از اعتبارسنجی عبور نکرد."),
    ).toBeInTheDocument();
    expect(screen.getByText("INVALID_CHILDREN")).toBeInTheDocument();
    expect(screen.getByText("جزئیات فنی")).toBeInTheDocument();
  });

  it("keeps the full renderer for root-level invalid blocks", () => {
    const block: GenericDataBlock = {
      type: "generic",
      title: "جزئیات بلوک card",
      sourceType: "card",
      status: "invalid",
      data: {
        compact: false,
        blockType: "card",
        raw: { type: "card", title: "Root invalid" },
      },
    };

    render(<GenericDataRenderer block={block} />);

    expect(screen.getByText("نامعتبر؛ نمایش امن")).toBeInTheDocument();
    expect(screen.getByText("جزئیات بلوک card")).toBeInTheDocument();
  });
});