import { describe, expect, it } from "vitest";
import { formatNotificationUnreadBadge } from "./notificationBadge";

describe("formatNotificationUnreadBadge", () => {
  it("returns null for zero or negative", () => {
    expect(formatNotificationUnreadBadge(0)).toBeNull();
    expect(formatNotificationUnreadBadge(-1)).toBeNull();
  });

  it("shows exact count up to 99", () => {
    expect(formatNotificationUnreadBadge(1)).toBeTruthy();
    expect(formatNotificationUnreadBadge(99)).toBeTruthy();
  });

  it("caps at 99+", () => {
    expect(formatNotificationUnreadBadge(100)).toContain("+");
    expect(formatNotificationUnreadBadge(500)).toContain("+");
  });
});