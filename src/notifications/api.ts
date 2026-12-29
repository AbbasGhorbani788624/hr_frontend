import { api } from "../lib/api";

export type NotificationListFilter = "all" | "unread" | "action_required";

export type AppNotification = {
  id: string;
  companyId: string;
  title: string;
  body: string | null;
  notificationType: string | null;
  referenceType: string | null;
  referenceId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  actionRequired: boolean;
  aggregated?: boolean;
};

export type NotificationListResponse = {
  success: true;
  data: {
    items: AppNotification[];
    nextCursor: string | null;
    unreadCount: number;
  };
};

export type UnreadCountResponse = {
  success: true;
  data: { count: number };
};

export async function fetchNotifications(params?: {
  limit?: number;
  cursor?: string;
  filter?: NotificationListFilter;
}) {
  const { data } = await api.get<NotificationListResponse>("/me/notifications", {
    params,
  });
  return data.data;
}

export async function fetchUnreadNotificationCount() {
  const { data } = await api.get<UnreadCountResponse>(
    "/me/notifications/unread-count",
  );
  return data.data.count;
}

export async function markNotificationRead(notificationId: string) {
  await api.patch(`/me/notifications/${notificationId}/read`);
}

export async function markAllNotificationsRead() {
  await api.patch("/me/notifications/read-all");
}