import { describe, expect, it } from "vitest";
import {
  versionIsActivatable,
  versionOperationalTableLabel,
} from "./orgStructureVersionLabels";

describe("version operational list labels", () => {
  it("marks operational row", () => {
    expect(
      versionOperationalTableLabel(
        { id: "a", status: "SUPERSEDED" },
        "a",
      ),
    ).toBe("عملیاتی جاری");
  });

  it("marks superseded non-operational as inactive", () => {
    expect(
      versionOperationalTableLabel(
        { id: "b", status: "SUPERSEDED" },
        "a",
      ),
    ).toBe("غیرفعال");
  });

  it("activatable only for published/superseded not operational", () => {
    expect(
      versionIsActivatable({ status: "SUPERSEDED", isOperationalForCompany: false }),
    ).toBe(true);
    expect(
      versionIsActivatable({ status: "SUPERSEDED", isOperationalForCompany: true }),
    ).toBe(false);
    expect(versionIsActivatable({ status: "PROPOSED" })).toBe(false);
  });
});