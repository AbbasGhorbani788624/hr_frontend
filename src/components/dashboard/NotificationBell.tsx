import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../../auth/auth-context";
import { formatEvaluationAiMessageTime } from "../../evaluation/evaluationAiChatFormat";
import {
  fetchNotifications,
  fetchUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from "../../notifications/api";
import { resolveNotificationPath } from "../../notifications/notificationNavigation";
import { toFarsiNumber } from "../../utils/TofarsiNumber";
import { Button } from "../ui/Button";

const unreadCountKey = ["me", "notifications", "unread-count"] as const;
const listKey = ["me", "notifications", "list"] as const;

function NotificationRow({
  item,
  onOpen,
}: {
  item: AppNotification;
  onOpen: (item: AppNotification) => void;
}) {
  const path = resolveNotificationPath(item);
  const content = (
    <div
      className={`rounded-xl border px-3 py-2.5 text-right transition-colors ${
        item.isRead
          ? "border-border bg-background/40"
          : "border-primary/30 bg-primary/5"
      }`}
    >
      <p className="text-sm font-semibold text-text-primary">{item.title}</p>
      {item.body ? (
        <p className="mt-1 text-xs leading-5 text-text-secondary">{item.body}</p>
      ) : null}
      <p className="mt-2 text-[11px] text-text-secondary/80">
        {formatEvaluationAiMessageTime(item.createdAt)}
      </p>
    </div>
  );

  if (path) {
    return (
      <Link
        to={path}
        onClick={() => onOpen(item)}
        className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="block w-full cursor-pointer text-right focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      {content}
    </button>
  );
}

export function NotificationBell() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const unreadQuery = useQuery({
    queryKey: unreadCountKey,
    queryFn: fetchUnreadNotificationCount,
    enabled: isAuthenticated,
    refetchInterval: 60_000,
  });

  const listQuery = useQuery({
    queryKey: listKey,
    queryFn: () => fetchNotifications({ limit: 25 }),
    enabled: isAuthenticated && open,
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: unreadCountKey });
      void queryClient.invalidateQueries({ queryKey: listKey });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: unreadCountKey });
      void queryClient.invalidateQueries({ queryKey: listKey });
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

  const handleOpenItem = async (item: AppNotification) => {
    setOpen(false);
    if (!item.isRead) {
      try {
        await markReadMutation.mutateAsync(item.id);
      } catch {
        /* ignore — navigation still useful */
      }
    }
  };

  return (
    <div ref={panelRef} className="relative">
      <Button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="relative flex size-10 cursor-pointer items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-primary-light hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
        aria-label="اعلان‌ها"
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Bell className="size-5" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span
            dir="ltr"
            className="absolute right-1.5 top-1.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white"
            aria-hidden="true"
          >
            {unreadCount > 9
              ? toFarsiNumber("9+")
              : toFarsiNumber(String(unreadCount))}
          </span>
        ) : null}
      </Button>

      {open ? (
        <div
          role="dialog"
          aria-label="لیست اعلان‌ها"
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
                    <NotificationRow item={item} onOpen={handleOpenItem} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-border px-3 py-2">
            <Link
              to="/evaluation/participation"
              onClick={() => setOpen(false)}
              className="block rounded-lg px-2 py-2 text-center text-xs font-semibold text-primary hover:bg-primary-light"
            >
              کارتابل مشارکت ارزیابی
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}