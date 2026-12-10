import { describe, expect, it } from "vitest";
import { ChatApiError } from "@/lib/services/ai-api.service";
import {
  getServerCancelledAssistantFields,
  getUserCancelledAssistantFields,
  isAbortError,
  isServerCancellationError,
  USER_CANCELLED_CODE,
} from "@/lib/chat-cancellation";

describe("chat cancellation helpers", () => {
  it("detects abort errors", () => {
    expect(isAbortError(new DOMException("Aborted", "AbortError"))).toBe(true);
    expect(isAbortError(new Error("failed"))).toBe(false);
  });

  it("describes a user-initiated cancellation", () => {
    expect(getUserCancelledAssistantFields()).toMatchObject({
      status: "cancelled",
      errorCode: USER_CANCELLED_CODE,
      retryable: true,
    });
  });

  it("describes a server-side stream cancellation", () => {
    const error = new ChatApiError("پاسخ توسط سرویس لغو شد.", 499, {
      code: "CANCELLED",
      retryable: false,
    });
    expect(isServerCancellationError(error)).toBe(true);
    expect(getServerCancelledAssistantFields(error)).toMatchObject({
      status: "cancelled",
      retryable: false,
      errorCode: "CANCELLED",
    });
  });
});