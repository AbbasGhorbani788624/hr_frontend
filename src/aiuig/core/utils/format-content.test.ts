import { describe, expect, it } from "vitest";
import { blocksToPlainText } from "./format-content";

describe("blocksToPlainText", () => {
  it("copies table and chart data instead of only their titles", () => {
    expect(
      blocksToPlainText([
        {
          type: "table",
          title: "کاربران",
          columns: [
            { key: "name", label: "نام" },
            { key: "count", label: "تعداد" },
          ],
          rows: [{ name: "آرمان", count: 3 }],
        },
        {
          type: "chart",
          chartType: "bar",
          title: "فروش",
          data: [{ month: "خرداد", value: 12 }],
        },
      ])
    ).toBe("کاربران\nنام\tتعداد\nآرمان\t3\n\nفروش\nmonth\tvalue\nخرداد\t12");
  });

  it("preserves nested content and code when copying a composed response", () => {
    expect(
      blocksToPlainText([
        {
          type: "card",
          title: "نمونه",
          children: [{ type: "code", language: "text", code: "echo سلام" }],
        },
      ])
    ).toBe("نمونه\n\necho سلام");
  });
});
