import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

export function CollapsibleHelpText({
  summary,
  children,
  defaultOpen = false,
}: {
  summary: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className="text-sm text-text-secondary">
      <p>{summary}</p>
      <button
        type="button"
        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "بستن توضیحات" : "توضیح بیشتر"}
        <ChevronDown
          className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      {open ? (
        <p id={panelId} className="mt-2 text-xs leading-6 text-text-secondary">
          {children}
        </p>
      ) : null}
    </div>
  );
}