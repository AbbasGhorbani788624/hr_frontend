import { Calendar } from "lucide-react";
import { formatPersianDate } from "../../utils/persianDate";
import type { TenantHomeOverview } from "../../tenant-home/types";

type HomeExecutiveHeaderProps = {
  welcome: TenantHomeOverview["welcome"];
};

export function HomeExecutiveHeader({ welcome }: HomeExecutiveHeaderProps) {
  const dateLabel = formatPersianDate(welcome.dateIso);

  return (
    <header className="pb-1">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h1 className="min-w-0 text-lg font-bold text-text-primary sm:text-xl">
          سلام، {welcome.managerDisplayName} — خوش آمدید
        </h1>
        <time
          dateTime={welcome.dateIso}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-surface/80 px-3 py-1.5 text-xs font-medium text-text-secondary ring-1 ring-border/50 sm:text-sm"
        >
          <Calendar className="size-4 shrink-0 text-primary" aria-hidden />
          {dateLabel}
        </time>
      </div>
      <p className="mt-1.5 text-sm font-medium text-text-secondary sm:text-base">
        داشبورد مدیریت{" "}
        <span className="text-primary">{welcome.companyName}</span>
      </p>
    </header>
  );
}