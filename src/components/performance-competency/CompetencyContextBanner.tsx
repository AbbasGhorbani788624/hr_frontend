import { Bot, UserRound } from "lucide-react";
import type { OrgScope } from "./types";
import { scopeLabel } from "./labels";
import { competencyScopeHint } from "./expectationsPageCopy";

type CompetencyContextBannerProps = {
  scope: OrgScope;
  ownerTitle: string;
};

export function CompetencyContextBanner({
  scope,
  ownerTitle,
}: CompetencyContextBannerProps) {
  const hint = competencyScopeHint(scope);

  return (
    <div className="flex flex-wrap items-start gap-3 rounded-xl border border-border bg-background/50 px-4 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-text-secondary">
        <UserRound className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-text-primary">
          {scopeLabel[scope]}
          {ownerTitle ? (
            <>
              {" "}
              · <span className="font-bold">{ownerTitle}</span>
            </>
          ) : null}
        </p>
        <p className="mt-0.5 text-xs font-medium text-text-primary">
          شایستگی‌های مدیر (قابل ویرایش)
        </p>
        <p className="mt-1 text-xs leading-5 text-text-secondary">{hint}</p>
      </div>
      <span
        className="inline-flex items-center gap-1 rounded-full bg-background px-2 py-1 text-[10px] font-medium text-text-secondary ring-1 ring-border"
        title="خروجی AI فقط خواندنی است"
      >
        <Bot className="size-3" aria-hidden />
        AI جدا
      </span>
    </div>
  );
}