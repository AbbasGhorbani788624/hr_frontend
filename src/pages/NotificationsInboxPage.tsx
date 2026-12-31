import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { LoaderCircle, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { NotificationListItem } from "../components/notifications/NotificationListItem";
import { Button } from "../components/ui/Button";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
  type NotificationListFilter,
} from "../notifications/api";
import { mergeNotificationPages } from "../notifications/infiniteNotifications";
import {
  notificationInboxListKey,
  notificationInboxRootKey,
  notificationUnreadCountKey,
} from "../notifications/notificationQueryKeys";

const PAGE_SIZE = 20;

const FILTER_OPTIONS: { value: NotificationListFilter; label: string }[] = [
  { value: "all", label: "همه" },
  { value: "unread", label: "خوانده‌نشده" },
  { value: "action_required", label: "نیازمند اقدام" },
];

const FILTER_FROM_URL: Record<string, NotificationListFilter> = {
  all: "all",
  unread: "unread",
  action_required: "action_required",
};

export function NotificationsInboxPage() {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const initialFilter =
    FILTER_FROM_URL[searchParams.get("filter") ?? ""] ?? "all";
  const [filter, setFilter] = useState<NotificationListFilter>(initialFilter);
  const [markingReadId, setMarkingReadId] = useState<string | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const listQuery = useInfiniteQuery({
    queryKey: notificationInboxListKey(filter),
    queryFn: ({ pageParam }) =>
      fetchNotifications({
        limit: PAGE_SIZE,
        cursor: pageParam ?? undefined,
        filter: filter === "all" ? undefined : filter,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 30_000,
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSettled: () => {
      setMarkingReadId(null);
      void queryClient.invalidateQueries({ queryKey: notificationUnreadCountKey });
      void queryClient.invalidateQueries({ queryKey: notificationInboxRootKey });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: notificationUnreadCountKey });
      void queryClient.invalidateQueries({ queryKey: notificationInboxRootKey });
    },
  });

  const items = mergeNotificationPages(listQuery.data?.pages);

  const handleOpenItem = useCallback(
    async (item: AppNotification) => {
      if (item.isRead || markingReadId) {
        return;
      }
      setMarkingReadId(item.id);
      try {
        await markReadMutation.mutateAsync(item.id);
      } catch {
        setMarkingReadId(null);
      }
    },
    [markReadMutation, markingReadId],
  );

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !listQuery.hasNextPage || listQuery.isFetchingNextPage) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void listQuery.fetchNextPage();
        }
      },
      { rootMargin: "120px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [
    listQuery.fetchNextPage,
    listQuery.hasNextPage,
    listQuery.isFetchingNextPage,
    filter,
    items.length,
  ]);

  const unreadFromPages = listQuery.data?.pages[0]?.unreadCount ?? 0;

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-10" dir="rtl">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-bold text-text-primary">اعلان‌ها</h1>
          <p className="mt-1 text-sm text-text-secondary">
            همهٔ اعلان‌های شما در یک‌جا؛ برای اقدام، روی هر مورد کلیک کنید.
          </p>
        </div>
        {unreadFromPages > 0 ? (
          <Button
            type="button"
            variant="ghost"
            disabled={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
            className="px-3 py-1.5 text-xs font-semibold"
          >
            همه خوانده شد
          </Button>
        ) : null}
      </header>

      <div
        role="tablist"
        aria-label="فیلتر اعلان‌ها"
        className="flex flex-wrap gap-2"
      >
        {FILTER_OPTIONS.map((option) => {
          const active = filter === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(option.value)}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-surface text-text-secondary hover:border-primary/40 hover:text-text-primary"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {listQuery.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-text-secondary">
          <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
          در حال بارگذاری اعلان‌ها…
        </div>
      ) : listQuery.isError ? (
        <div className="rounded-2xl border border-danger/30 bg-danger/5 px-4 py-8 text-center">
          <p className="text-sm text-danger">دریافت اعلان‌ها انجام نشد.</p>
          <Button
            type="button"
            variant="secondary"
            className="mt-4 h-9 px-3 text-xs"
            onClick={() => void listQuery.refetch()}
          >
            <RefreshCw className="ms-1.5 size-4" aria-hidden="true" />
            تلاش مجدد
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-4 py-14 text-center">
          <p className="text-sm font-medium text-text-primary">اعلانی نیست</p>
          <p className="mt-1 text-xs text-text-secondary">
            {filter === "unread"
              ? "همهٔ اعلان‌ها را خوانده‌اید."
              : filter === "action_required"
                ? "موردی که منتظر اقدام شما باشد، اینجا نمایش داده می‌شود."
                : "وقتی رویداد جدیدی رخ دهد، اینجا می‌بینید."}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id}>
              <NotificationListItem
                item={item}
                onOpen={handleOpenItem}
                markingReadId={markingReadId}
              />
            </li>
          ))}
        </ul>
      )}

      <div ref={loadMoreRef} className="flex min-h-8 justify-center py-2">
        {listQuery.isFetchingNextPage ? (
          <LoaderCircle
            className="size-5 animate-spin text-text-secondary"
            aria-label="بارگذاری بیشتر"
          />
        ) : listQuery.hasNextPage ? (
          <Button
            type="button"
            variant="ghost"
            className="px-3 py-1.5 text-xs"
            onClick={() => void listQuery.fetchNextPage()}
          >
            بارگذاری بیشتر
          </Button>
        ) : null}
      </div>
    </div>
  );
}