import { Link } from "react-router";
import { formatEvaluationAiMessageTime } from "../../evaluation/evaluationAiChatFormat";
import type { AppNotification } from "../../notifications/api";
import { resolveNotificationPath } from "../../notifications/notificationNavigation";

type NotificationListItemProps = {
  item: AppNotification;
  onOpen?: (item: AppNotification) => void;
  markingReadId?: string | null;
  compact?: boolean;
};

export function NotificationListItem({
  item,
  onOpen,
  markingReadId,
  compact = false,
}: NotificationListItemProps) {
  const path = resolveNotificationPath(item);
  const showActionBadge = item.actionRequired;
  const showAggregatedBadge = item.aggregated === true;

  const content = (
    <div
      className={`rounded-xl border px-3 text-right transition-colors ${
        compact ? "py-2" : "py-2.5"
      } ${
        item.isRead
          ? "border-border bg-background/40"
          : "border-primary/30 bg-primary/5"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm font-semibold text-text-primary">{item.title}</p>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {showAggregatedBadge ? (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
              خلاصهٔ کارتابل
            </span>
          ) : null}
          {showActionBadge ? (
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200">
              نیازمند اقدام
            </span>
          ) : null}
          {!item.isRead ? (
            <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
          ) : null}
        </div>
      </div>
      {item.body ? (
        <p
          className={`mt-1 leading-5 text-text-secondary ${
            compact ? "line-clamp-2 text-xs" : "text-xs"
          }`}
        >
          {item.body}
        </p>
      ) : null}
      <p className="mt-2 text-[11px] text-text-secondary/80">
        {formatEvaluationAiMessageTime(item.createdAt)}
        {item.isRead ? " · خوانده‌شده" : null}
      </p>
    </div>
  );

  const disabled = markingReadId === item.id;

  if (path) {
    return (
      <Link
        to={path}
        onClick={() => onOpen?.(item)}
        aria-disabled={disabled}
        className={`block focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
          disabled ? "pointer-events-none opacity-60" : ""
        }`}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onOpen?.(item)}
      className="block w-full cursor-pointer text-right focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-wait disabled:opacity-60"
    >
      {content}
    </button>
  );
}