import { describe, expect, it } from "vitest";
import axios from "axios";
import { getOrgStructureVersionCreateErrorMessage } from "./orgStructureVersionCreateErrors";

describe("getOrgStructureVersionCreateErrorMessage", () => {
  it("appends migration hint when message references BLANK enum", () => {
    const error = new axios.AxiosError(
      "Request failed",
      "ERR",
      undefined,
      undefined,
      {
        status: 500,
        statusText: "Error",
        headers: {},
        config: { headers: new axios.AxiosHeaders() },
        data: { message: "Invalid value for enum OrgStructureVersionSource: BLANK" },
      },
    );
    const message = getOrgStructureVersionCreateErrorMessage(error, "fallback");
    expect(message).toContain("BLANK");
    expect(message).toContain("مهاجرت");
  });

  it("returns base message for unrelated errors", () => {
    const error = new axios.AxiosError(
      "Request failed",
      "ERR",
      undefined,
      undefined,
      {
        status: 400,
        statusText: "Bad Request",
        headers: {},
        config: { headers: new axios.AxiosHeaders() },
        data: { message: "عنوان الزامی است" },
      },
    );
    expect(getOrgStructureVersionCreateErrorMessage(error, "fallback")).toContain("عنوان");
  });
});