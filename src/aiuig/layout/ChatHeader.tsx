"use client";

import { Sparkles } from "lucide-react";

type Props = {
  title: string;
  subtitle?: string;
  mockMode?: boolean;
  conversationOnly?: boolean;
};

export function ChatHeader({
  title,
  subtitle,
  mockMode = false,
  conversationOnly = false,
}: Props) {
  return (
    <header className="z-10 flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-border/60 bg-background/85 px-4 pb-2.5 pt-1 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/15">
          <Sparkles className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold leading-6 tracking-tight">
            {title}
          </h1>
          <p className="text-xs text-muted-foreground">
            {subtitle ??
              (mockMode
                ? "حالت آزمایشی"
                : conversationOnly
                  ? "محیط گفتگوی تمام‌عرض"
                  : "دستیار هوشمند")}
          </p>
        </div>
      </div>
    </header>
  );
}