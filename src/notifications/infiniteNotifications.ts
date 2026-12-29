import type { AppNotification, NotificationListResponse } from "./api";

export function mergeNotificationPages(
  pages: NotificationListResponse["data"][] | undefined,
): AppNotification[] {
  if (!pages?.length) {
    return [];
  }
  const seen = new Set<string>();
  const merged: AppNotification[] = [];
  for (const page of pages) {
    for (const item of page.items) {
      if (seen.has(item.id)) {
        continue;
      }
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}