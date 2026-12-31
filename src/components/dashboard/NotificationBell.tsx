import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../../auth/auth-context";
import { NotificationListItem } from "../notifications/NotificationListItem";
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from "../../notifications/api";
import { formatNotificationUnreadBadge } from "../../notifications/notificationBadge";
import {
  notificationInboxRootKey,
  notificationPreviewListKey,
  notificationUnreadCountKey,
} from "../../notifications/notificationQueryKeys";
import { Button } from "../ui/Button";

export function NotificationBell() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [markingReadId, setMarkingReadId] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const unreadQuery = useQuery({
    queryKey: notificationUnreadCountKey,
    queryFn: fetchUnreadNotificationCount,
    enabled: isAuthenticated,
    refetchInterval: 60_000,
  });

  const listQuery = useQuery({
    queryKey: notificationPreviewListKey,
    queryFn: () => fetchNotifications({ limit: 8 }),
    enabled: isAuthenticated && open,
    staleTime: 20_000,
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSettled: () => {
      setMarkingReadId(null);
      void queryClient.invalidateQueries({ queryKey: notificationUnreadCountKey });
      void queryClient.invalidateQueries({ queryKey: notificationPreviewListKey });
      void queryClient.invalidateQueries({ queryKey: notificationInboxRootKey });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationUnreadCountKey });
      void queryClient.invalidateQueries({ queryKey: notificationPreviewListKey });
      void queryClient.invalidateQueries({ queryKey: notificationInboxRootKey });
    },
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: MouseEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const unreadCount = unreadQuery.data ?? 0;
  const badgeLabel = formatNotificationUnreadBadge(unreadCount);

  const handleOpenItem = async (item: AppNotification) => {
    setOpen(false);
    if (!item.isRead && !markingReadId) {
      setMarkingReadId(item.id);
      try {
        await markReadMutation.mutateAsync(item.id);
      } catch {
        setMarkingReadId(null);
      }
    }
  };

  const isHighCountBadge = unreadCount > 99;

  return (
    <div ref={panelRef} className="relative">
      <Button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={`group relative flex size-10 cursor-pointer items-center justify-center rounded-xl border transition-all duration-200 ${
          open
            ? "border-primary bg-transparent text-primary"
            : "border-transparent text-text-secondary hover:border-transparent hover:bg-primary-light/55 hover:text-primary dark:hover:bg-primary-light/35"
        }`}
        aria-label="اعلان‌ها"
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <span className="relative flex size-6 items-center justify-center" aria-hidden="true">
          {!open ? (
            <>
              <Bell
                strokeWidth={1.75}
                className="size-[1.35rem] transition-opacity duration-200 group-hover:opacity-0"
              />
              <Bell
                strokeWidth={1.75}
                className="absolute size-[1.35rem] fill-primary stroke-primary opacity-0 transition-opacity duration-200 group-hover:opacity-100"
              />
              <span className="pointer-events-none absolute -left-0.5 -top-1 flex gap-0.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                <span className="h-1.5 w-0.5 -rotate-45 rounded-full bg-primary" />
                <span className="h-2 w-0.5 -rotate-[18deg] rounded-full bg-primary" />
                <span className="h-1.5 w-0.5 rotate-12 rounded-full bg-primary" />
              </span>
            </>
          ) : (
            <Bell strokeWidth={1.75} className="size-[1.35rem]" />
          )}
        </span>
        {badgeLabel ? (
          <span
            dir="ltr"
            className={`absolute z-10 flex h-[1.125rem] min-w-[1.125rem] items-center justify-center rounded-full bg-danger px-1 text-[11px] font-extrabold leading-none text-on-status shadow-[0_0_0_2px_var(--app-surface)] ${
              isHighCountBadge ? "-right-0.5 top-0 min-w-[1.75rem]" : "right-0 top-0.5"
            }`}
            aria-hidden="true"
          >
            {badgeLabel}
          </span>
        ) : null}
      </Button>

      {open ? (
        <div
          role="dialog"
          aria-label="پیش‌نمایش اعلان‌ها"
          className="absolute left-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface shadow-xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h2 className="text-sm font-bold text-text-primary">اعلان‌ها</h2>
            {unreadCount > 0 ? (
              <button
                type="button"
                disabled={markAllMutation.isPending}
                onClick={() => markAllMutation.mutate()}
                className="cursor-pointer text-xs font-semibold text-primary hover:underline disabled:opacity-50"
              >
                همه خوانده شد
              </button>
            ) : null}
          </div>

          <div className="max-h-[min(24rem,60vh)] overflow-y-auto p-3">
            {listQuery.isLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-text-secondary">
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                در حال بارگذاری…
              </div>
            ) : listQuery.isError ? (
              <p className="py-8 text-center text-xs text-danger">
                دریافت اعلان‌ها انجام نشد.
              </p>
            ) : (listQuery.data?.items.length ?? 0) === 0 ? (
              <p className="py-8 text-center text-xs text-text-secondary">
                اعلان جدیدی ندارید.
              </p>
            ) : (
              <ul className="space-y-2">
                {listQuery.data?.items.map((item) => (
                  <li key={item.id}>
                    <NotificationListItem
                      item={item}
                      compact
                      onOpen={handleOpenItem}
                      markingReadId={markingReadId}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-border px-3 py-2">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="block rounded-lg px-2 py-2 text-center text-xs font-semibold text-primary hover:bg-primary-light"
            >
              مشاهدهٔ همهٔ اعلان‌ها
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}