import type { VersionTimelineEvent } from "../../../lib/buildOrgStructureVersionTimeline";
import { formatPersianDate } from "../../../utils/persianDate";
import { LoaderCircle } from "lucide-react";

export function VersionHistoryTimeline({
  events,
  loading,
  errorMessage,
}: {
  events: VersionTimelineEvent[];
  loading?: boolean;
  errorMessage?: string | null;
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-text-secondary">
        <LoaderCircle className="size-4 animate-spin" />
        در حال بارگذاری خط زمانی…
      </div>
    );
  }

  if (errorMessage) {
    return <p className="text-sm text-danger">{errorMessage}</p>;
  }

  if (events.length === 0) {
    return (
      <p className="text-sm text-text-secondary">
        هنوز رویدادی برای این نسخه ثبت نشده است.
      </p>
    );
  }

  return (
    <ol className="relative border-r-2 border-border pr-4">
      {events.map((event, index) => (
        <li key={event.id} className="relative pb-6 last:pb-0">
          <span
            className="absolute -right-[9px] top-1 size-4 rounded-full border-2 border-background bg-primary"
            aria-hidden
          />
          <div className="mr-2 space-y-1 rounded-xl border border-border/80 bg-background/50 p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h5 className="text-sm font-bold text-text-primary">{event.title}</h5>
              <time className="text-xs text-text-secondary" dateTime={event.at}>
                {formatTimelineWhen(event.at)}
              </time>
            </div>
            <p className="text-xs text-text-secondary">
              <span className="text-text-primary">نتیجه: </span>
              {event.outcome}
            </p>
            {event.actorName ? (
              <p className="text-xs text-text-secondary">
                <span className="text-text-primary">انجام‌دهنده: </span>
                {event.actorName}
              </p>
            ) : null}
            {event.details.length > 0 ? (
              <ul className="mt-1 list-disc pr-4 text-xs text-text-secondary">
                {event.details.map((line, i) => (
                  <li key={i}>{formatDetailLine(line)}</li>
                ))}
              </ul>
            ) : null}
          </div>
          {index < events.length - 1 ? null : null}
        </li>
      ))}
    </ol>
  );
}

function formatTimelineWhen(iso: string): string {
  return formatPersianDate(iso);
}

function formatDetailLine(line: string): string {
  const datePrefix = /^(تاریخ مصوبه|تاریخ اثر مصوبه|تاریخ اجرای ساختاری|پایان اعتبار رسمی): (\d{4}-\d{2}-\d{2})/;
  const match = line.match(datePrefix);
  if (match) {
    return `${match[1]}: ${formatPersianDate(match[2])}`;
  }
  return line;
}