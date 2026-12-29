import { describe, expect, it } from "vitest";
import { mergeNotificationPages } from "./infiniteNotifications";

describe("mergeNotificationPages", () => {
  it("deduplicates by id across pages", () => {
    const item = {
      id: "a",
      companyId: "c",
      title: "t",
      body: null,
      notificationType: null,
      referenceType: null,
      referenceId: null,
      isRead: false,
      readAt: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      actionRequired: false,
    };
    const merged = mergeNotificationPages([
      { items: [item], nextCursor: "x", unreadCount: 1 },
      { items: [item, { ...item, id: "b" }], nextCursor: null, unreadCount: 1 },
    ]);
    expect(merged.map((row) => row.id)).toEqual(["a", "b"]);
  });
});