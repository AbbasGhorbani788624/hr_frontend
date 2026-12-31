import { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { describe, expect, it } from "vitest";
import { getApiErrorMessage } from "./api";

describe("getApiErrorMessage", () => {
  it("returns Persian message from axios 409 body", () => {
    const err = new AxiosError("Request failed with status code 409");
    err.response = {
      status: 409,
      statusText: "Conflict",
      headers: {},
      config: {} as InternalAxiosRequestConfig,
      data: {
        code: "DRAFT_POSITION_CAPACITY_EXCEEDED",
        message: "پست «مدیر فناوری» در Snapshot پر است (ظرفیت ۱)",
      },
    };
    expect(getApiErrorMessage(err, "ذخیره جایگاه ناموفق بود.")).toBe(
      "پست «مدیر فناوری» در Snapshot پر است (ظرفیت ۱)",
    );
  });

  it("uses fallback for axios HTTP errors without message body", () => {
    const err = new AxiosError("Request failed with status code 409");
    err.response = {
      status: 409,
      statusText: "Conflict",
      headers: {},
      config: {} as InternalAxiosRequestConfig,
      data: {},
    };
    expect(getApiErrorMessage(err, "ذخیره جایگاه ناموفق بود.")).toBe(
      "ذخیره جایگاه ناموفق بود.",
    );
  });
});