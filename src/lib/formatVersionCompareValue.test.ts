import { describe, expect, it } from "vitest";
import { formatVersionCompareValue } from "./formatVersionCompareValue";

describe("formatVersionCompareValue", () => {
  it("localizes position enums by field key", () => {
    expect(
      formatVersionCompareValue("EXPERT", { field: "positionType", fieldLabel: "نوع پست" }),
    ).toBe("متخصص");
    expect(
      formatVersionCompareValue("FIRST_LINE", {
        field: "managementLevel",
        fieldLabel: "سطح مدیریت",
      }),
    ).toBe("اول");
  });

  it("shows dash for empty values", () => {
    expect(formatVersionCompareValue(null, { field: "positionType" })).toBe("—");
  });
});