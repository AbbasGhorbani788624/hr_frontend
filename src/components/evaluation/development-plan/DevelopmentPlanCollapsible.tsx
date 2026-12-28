import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

export function DevelopmentPlanCollapsible({
  title,
  children,
  defaultOpen = false,
  subdued = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  subdued?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div
      className={
        subdued
          ? "rounded-lg bg-background/30 px-1"
          : "rounded-lg border border-border/50 bg-background/20"
      }
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-start"
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span className="text-sm font-semibold text-text-primary">{title}</span>
        <ChevronDown
          className={`size-4 shrink-0 text-text-secondary transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <div id={panelId} className="px-3 pb-3 pt-0 text-sm leading-7 text-text-secondary">
          {children}
        </div>
      ) : null}
    </div>
  );
}