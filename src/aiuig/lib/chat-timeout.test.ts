import { describe, expect, it, vi } from "vitest";
import { ChatApiError } from "@/lib/services/ai-api.service";
import {
  CHAT_REQUEST_TIMEOUT_MS,
  getTimeoutAssistantFields,
  isUpstreamTimeoutError,
  scheduleChatRequestTimeout,
  UPSTREAM_TIMEOUT_CODE,
} from "@/lib/chat-timeout";

describe("chat timeout helpers", () => {
  it("exposes a provider-aligned default timeout", () => {
    expect(CHAT_REQUEST_TIMEOUT_MS).toBe(60_000);
  });

  it("detects upstream timeout API errors", () => {
    const error = new ChatApiError("timed out", 504, {
      code: UPSTREAM_TIMEOUT_CODE,
      retryable: true,
    });
    expect(isUpstreamTimeoutError(error)).toBe(true);
    expect(getTimeoutAssistantFields(error)).toMatchObject({
      status: "error",
      errorCode: UPSTREAM_TIMEOUT_CODE,
      retryable: true,
    });
  });

  it("invokes the timeout callback after the configured delay", () => {
    vi.useFakeTimers();
    const onTimeout = vi.fn();
    const clear = scheduleChatRequestTimeout(onTimeout, 1_000);
    vi.advanceTimersByTime(999);
    expect(onTimeout).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onTimeout).toHaveBeenCalledTimes(1);
    clear();
    vi.useRealTimers();
  });
});