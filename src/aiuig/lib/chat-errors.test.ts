import { describe, expect, it } from "vitest";
import { getChatErrorMessage } from "@/lib/chat-errors";

describe("getChatErrorMessage", () => {
  it("prefers stable error codes over English wire messages", () => {
    expect(
      getChatErrorMessage({
        code: "RATE_LIMITED",
        message: "AI service is temporarily busy. Please retry shortly.",
      })
    ).toBe(
      "سرویس هوش مصنوعی موقتاً مشغول است. کمی بعد دوباره تلاش کنید."
    );
  });

  it("translates English API messages when no code mapping exists", () => {
    expect(
      getChatErrorMessage({
        message: "Could not reach AI service.",
      })
    ).toBe("ارتباط با سرویس هوش مصنوعی برقرار نشد.");
  });

  it("falls back to HTTP status messaging", () => {
    expect(
      getChatErrorMessage({
        httpStatus: 409,
      })
    ).toBe("در دریافت پاسخ از سرویس گفت‌وگو خطایی رخ داد.");
  });

  it("maps Backend Conversation, capacity, and Company Context codes", () => {
    expect(
      getChatErrorMessage({ code: "CONVERSATION_STREAM_LOCKED" })
    ).toContain("در حال اجرا");
    expect(
      getChatErrorMessage({ code: "STREAM_CAPACITY_LIMIT_REACHED" })
    ).toContain("ظرفیت پاسخ‌گویی");
    expect(getChatErrorMessage({ code: "CONVERSATION_NOT_FOUND" })).toContain(
      "در دسترس نیست"
    );
    expect(getChatErrorMessage({ code: "COMPANY_CONTEXT_REQUIRED" })).toContain(
      "شرکت فعال"
    );
    expect(
      getChatErrorMessage({ code: "COMPANY_CONTEXT_AMBIGUOUS" })
    ).toContain("مشخص نیست");
  });
});