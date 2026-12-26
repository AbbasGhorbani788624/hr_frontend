import { Bot } from "lucide-react";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  title?: string;
};

/** معیارهای خودارزیابی داخل جریان پیام‌های چت (نه پنل جدا). */
export function EvaluationSelfAssessmentGoalsChatMessage({
  children,
  title = "خودارزیابی",
}: Props) {
  return (
    <article
      id="self-assessment-goals-in-chat"
      className="rounded-2xl border border-slate-200 bg-slate-50/90 p-3.5 shadow-sm sm:p-4 dark:border-slate-700 dark:bg-slate-900/40"
    >
      <header className="flex flex-wrap items-center gap-2 gap-y-1">
        <span
          className="inline-flex size-8 items-center justify-center rounded-lg bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
          aria-hidden="true"
        >
          <Bot className="size-4" />
        </span>
        <p className="text-sm font-semibold text-text-primary">{title}</p>
      </header>
      <div className="mt-3 min-w-0">{children}</div>
    </article>
  );
}