import type { NotificationListFilter } from "./api";

export const notificationUnreadCountKey = ["me", "notifications", "unread-count"] as const;

export const notificationPreviewListKey = ["me", "notifications", "preview-list"] as const;

export function notificationInboxListKey(filter: NotificationListFilter) {
  return ["me", "notifications", "inbox", filter] as const;
}

export const notificationInboxRootKey = ["me", "notifications", "inbox"] as const;